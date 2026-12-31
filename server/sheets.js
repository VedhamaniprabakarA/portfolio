import { JWT } from 'google-auth-library';
import {
  DEFAULT_CATEGORIES,
  SHEET_HEADERS,
  SHEETS,
  SPREADSHEET_NAME,
} from './constants.js';
import { generateId } from './crypto.js';
import { getServiceAccountConfig } from './env.js';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

let jwtClientCache = null;
let cachedCredentialsKey = '';
let schemaVerifiedForId = '';
let schemaVerifiedAt = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAuthClient() {
  const cfg = getServiceAccountConfig();
  if (!cfg.configured) {
    const err = new Error(
      'Google Sheets integration is not configured. Set GOOGLE_SHEETS_ID and service account credentials in Vercel environment variables.'
    );
    err.statusCode = 503;
    err.code = 'SHEETS_NOT_CONFIGURED';
    throw err;
  }

  const keyFingerprint = `${cfg.clientEmail}:${cfg.privateKey.slice(-24)}`;
  if (!jwtClientCache || cachedCredentialsKey !== keyFingerprint) {
    jwtClientCache = new JWT({
      email: cfg.clientEmail,
      key: cfg.privateKey,
      scopes: [SHEETS_SCOPE],
    });
    cachedCredentialsKey = keyFingerprint;
  }

  return { client: jwtClientCache, spreadsheetId: cfg.spreadsheetId };
}

async function sheetsRequest(path, { method = 'GET', body, retries = 3 } = {}) {
  const { client, spreadsheetId } = getAuthClient();
  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}${path}`;

  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const tokenResp = await client.getAccessToken();
      const token = typeof tokenResp === 'string' ? tokenResp : tokenResp?.token;
      if (!token) {
        const err = new Error('Unable to obtain Google Sheets access token.');
        err.statusCode = 502;
        err.code = 'SHEETS_AUTH_FAILED';
        throw err;
      }

      const resp = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (resp.ok) {
        if (resp.status === 204) return {};
        return resp.json();
      }

      const text = await resp.text();
      if ([429, 500, 502, 503, 504].includes(resp.status) && attempt < retries) {
        const delay = 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
        await sleep(delay);
        continue;
      }

      let apiMsg = 'Google Sheets API request failed.';
      try {
        const parsed = JSON.parse(text);
        if (parsed?.error?.message) {
          apiMsg = parsed.error.message;
        }
      } catch {
        // Keep safe generic message
      }

      const err = new Error(apiMsg);
      err.statusCode = resp.status === 429 ? 429 : 502;
      err.code = resp.status === 429 ? 'SHEETS_RATE_LIMITED' : 'SHEETS_API_ERROR';
      err.publicMessage =
        resp.status === 429
          ? 'Google Sheets API rate limit reached. Please retry in a few seconds.'
          : resp.status === 403
          ? 'Google Sheets permission denied. Share the spreadsheet with the service account email as Editor.'
          : resp.status === 404
          ? 'Configured Google Spreadsheet was not found. Check GOOGLE_SHEETS_ID.'
          : 'Failed to synchronize with Google Sheets. Please try again.';
      throw err;
    } catch (err) {
      lastErr = err;
      if (err.code === 'SHEETS_API_ERROR' || err.code === 'SHEETS_RATE_LIMITED' || err.code === 'SHEETS_NOT_CONFIGURED') {
        throw err;
      }
      if (attempt < retries) {
        await sleep(350 * Math.pow(2, attempt));
        continue;
      }
    }
  }
  throw lastErr;
}

function rowToObject(headers, row, numericKeys = []) {
  const obj = {};
  headers.forEach((h, idx) => {
    const raw = row?.[idx];
    if (numericKeys.includes(h)) {
      const n = Number(raw);
      obj[h] = Number.isFinite(n) ? n : 0;
    } else {
      obj[h] = raw === undefined || raw === null ? '' : String(raw);
    }
  });
  return obj;
}

function colLetter(colCount) {
  let n = colCount;
  let letter = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

export async function getSpreadsheetMeta() {
  return sheetsRequest('?fields=properties.title,sheets(properties(sheetId,title))');
}

export async function ensureSpreadsheetSchema({ force = false } = {}) {
  const { spreadsheetId } = getAuthClient();
  const now = Date.now();
  if (
    !force &&
    schemaVerifiedForId === spreadsheetId &&
    now - schemaVerifiedAt < 5 * 60 * 1000
  ) {
    return;
  }

  const meta = await getSpreadsheetMeta();
  const existingTitles = new Set(
    (meta.sheets || []).map((s) => s.properties?.title).filter(Boolean)
  );

  const missingTabs = Object.keys(SHEET_HEADERS).filter(
    (title) => !existingTitles.has(title)
  );

  if (missingTabs.length > 0) {
    await sheetsRequest(':batchUpdate', {
      method: 'POST',
      body: {
        requests: missingTabs.map((title) => ({
          addSheet: { properties: { title } },
        })),
      },
    });
  }

  // Ensure headers exist in row 1 (never overwrite existing data rows)
  const ranges = Object.entries(SHEET_HEADERS).map(
    ([sheet, headers]) => `${sheet}!A1:${colLetter(headers.length)}1`
  );
  const query = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
  const headerData = await sheetsRequest(`/values:batchGet?${query}`);

  const updates = [];
  Object.entries(SHEET_HEADERS).forEach(([sheet, headers], idx) => {
    const currentRow = headerData.valueRanges?.[idx]?.values?.[0] || [];
    const matches =
      currentRow.length >= headers.length &&
      headers.every((h, i) => currentRow[i] === h);
    if (!matches && currentRow.length === 0) {
      updates.push({
        range: `${sheet}!A1:${colLetter(headers.length)}1`,
        values: [headers],
      });
    }
  });

  if (updates.length > 0) {
    await sheetsRequest('/values:batchUpdate', {
      method: 'POST',
      body: {
        valueInputOption: 'RAW',
        data: updates,
      },
    });
  }

  schemaVerifiedForId = spreadsheetId;
  schemaVerifiedAt = now;
}

async function getSheetIdByTitle(title) {
  const meta = await getSpreadsheetMeta();
  const match = (meta.sheets || []).find((s) => s.properties?.title === title);
  return match?.properties?.sheetId ?? null;
}

async function readSheetRows(sheetName) {
  await ensureSpreadsheetSchema();
  const headers = SHEET_HEADERS[sheetName];
  const endCol = colLetter(headers.length);
  const data = await sheetsRequest(
    `/values/${encodeURIComponent(`${sheetName}!A2:${endCol}`)}?valueRenderOption=UNFORMATTED_VALUE`
  );
  return data.values || [];
}

async function appendSheetRow(sheetName, values) {
  await ensureSpreadsheetSchema();
  const headers = SHEET_HEADERS[sheetName];
  const endCol = colLetter(headers.length);
  await sheetsRequest(
    `/values/${encodeURIComponent(`${sheetName}!A:${endCol}`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: { values: [values] },
    }
  );
}

async function updateSheetRow(sheetName, rowNumber1Based, values) {
  const headers = SHEET_HEADERS[sheetName];
  const endCol = colLetter(headers.length);
  const range = `${sheetName}!A${rowNumber1Based}:${endCol}${rowNumber1Based}`;
  await sheetsRequest(`/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: { values: [values] },
  });
}

async function deleteSheetRow(sheetName, rowNumber1Based) {
  const sheetId = await getSheetIdByTitle(sheetName);
  if (sheetId === null) {
    const err = new Error(`Worksheet "${sheetName}" not found.`);
    err.statusCode = 502;
    err.code = 'SHEET_MISSING';
    throw err;
  }

  await sheetsRequest(':batchUpdate', {
    method: 'POST',
    body: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: 'ROWS',
              startIndex: rowNumber1Based - 1,
              endIndex: rowNumber1Based,
            },
          },
        },
      ],
    },
  });
}

// ==========================================
// Tasks CRUD
// ==========================================
const TASK_NUMERIC = ['Estimated_Hours', 'Actual_Hours', 'Progress'];

export async function listTasks() {
  const rows = await readSheetRows(SHEETS.TASKS);
  const headers = SHEET_HEADERS[SHEETS.TASKS];
  return rows
    .filter((r) => r && String(r[0] || '').trim() !== '')
    .map((r) => rowToObject(headers, r, TASK_NUMERIC));
}

export async function getTaskById(taskId) {
  const rows = await readSheetRows(SHEETS.TASKS);
  const headers = SHEET_HEADERS[SHEETS.TASKS];
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim() === taskId) {
      return {
        rowNumber: i + 2,
        task: rowToObject(headers, rows[i], TASK_NUMERIC),
      };
    }
  }
  return null;
}

function taskToRow(task) {
  return SHEET_HEADERS[SHEETS.TASKS].map((key) =>
    task[key] === undefined || task[key] === null ? '' : task[key]
  );
}

export async function createTask(input) {
  const nowIso = new Date().toISOString();
  const taskId = generateId('TASK');
  const task = {
    Task_ID: taskId,
    Title: input.Title,
    Description: input.Description || '',
    Category: input.Category,
    Priority: input.Priority,
    Status: input.Status,
    Start_Date: input.Start_Date || '',
    Due_Date: input.Due_Date || '',
    Estimated_Hours: Number(input.Estimated_Hours || 0),
    Actual_Hours: Number(input.Actual_Hours || 0),
    Progress: input.Status === 'Completed' ? 100 : Number(input.Progress || 0),
    Notes: input.Notes || '',
    Created_At: nowIso,
    Updated_At: nowIso,
  };

  await appendSheetRow(SHEETS.TASKS, taskToRow(task));
  await syncMonthlySummaryQuietly();
  return task;
}

export async function updateTask(taskId, updates) {
  const found = await getTaskById(taskId);
  if (!found) return null;

  const updated = {
    ...found.task,
    ...updates,
    Task_ID: found.task.Task_ID,
    Created_At: found.task.Created_At,
    Updated_At: new Date().toISOString(),
  };

  if (updated.Status === 'Completed') {
    updated.Progress = 100;
  }

  await updateSheetRow(SHEETS.TASKS, found.rowNumber, taskToRow(updated));
  await syncMonthlySummaryQuietly();
  return updated;
}

export async function deleteTask(taskId) {
  const found = await getTaskById(taskId);
  if (!found) return false;

  await deleteSheetRow(SHEETS.TASKS, found.rowNumber);
  await syncMonthlySummaryQuietly();
  return true;
}

// ==========================================
// Goals CRUD
// ==========================================
const GOAL_NUMERIC = ['Progress'];

function goalToRow(goal) {
  return SHEET_HEADERS[SHEETS.GOALS].map((key) =>
    goal[key] === undefined || goal[key] === null ? '' : goal[key]
  );
}

export async function listGoals() {
  const rows = await readSheetRows(SHEETS.GOALS);
  const headers = SHEET_HEADERS[SHEETS.GOALS];
  return rows
    .filter((r) => r && String(r[0] || '').trim() !== '')
    .map((r) => rowToObject(headers, r, GOAL_NUMERIC));
}

export async function createGoal(input) {
  const nowIso = new Date().toISOString();
  const goal = {
    Goal_ID: generateId('GOAL'),
    Goal_Title: input.Goal_Title,
    Description: input.Description || '',
    Category: input.Category,
    Target_Date: input.Target_Date || '',
    Status: input.Status,
    Progress: input.Status === 'Completed' ? 100 : Number(input.Progress || 0),
    Notes: input.Notes || '',
    Created_At: nowIso,
    Updated_At: nowIso,
  };

  await appendSheetRow(SHEETS.GOALS, goalToRow(goal));
  return goal;
}

export async function updateGoal(goalId, updates) {
  const rows = await readSheetRows(SHEETS.GOALS);
  const headers = SHEET_HEADERS[SHEETS.GOALS];
  let idx = -1;
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim() === goalId) {
      idx = i;
      break;
    }
  }
  if (idx === -1) return null;

  const existing = rowToObject(headers, rows[idx], GOAL_NUMERIC);
  const updated = {
    ...existing,
    ...updates,
    Goal_ID: existing.Goal_ID,
    Created_At: existing.Created_At,
    Updated_At: new Date().toISOString(),
  };
  if (updated.Status === 'Completed') updated.Progress = 100;

  await updateSheetRow(SHEETS.GOALS, idx + 2, goalToRow(updated));
  return updated;
}

export async function deleteGoal(goalId) {
  const rows = await readSheetRows(SHEETS.GOALS);
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim() === goalId) {
      await deleteSheetRow(SHEETS.GOALS, i + 2);
      return true;
    }
  }
  return false;
}

// ==========================================
// Daily Activity CRUD
// ==========================================
const ACTIVITY_NUMERIC = ['Time_Spent'];

function activityToRow(act) {
  return SHEET_HEADERS[SHEETS.ACTIVITY].map((key) =>
    act[key] === undefined || act[key] === null ? '' : act[key]
  );
}

export async function listActivities() {
  const rows = await readSheetRows(SHEETS.ACTIVITY);
  const headers = SHEET_HEADERS[SHEETS.ACTIVITY];
  return rows
    .filter((r) => r && String(r[0] || '').trim() !== '')
    .map((r) => rowToObject(headers, r, ACTIVITY_NUMERIC))
    .sort((a, b) => (b.Date || '').localeCompare(a.Date || '') || (b.Created_At || '').localeCompare(a.Created_At || ''));
}

export async function createActivity(input) {
  const act = {
    Activity_ID: generateId('ACT'),
    Date: input.Date,
    Task_ID: input.Task_ID || '',
    Activity: input.Activity,
    Time_Spent: Number(input.Time_Spent || 0),
    Notes: input.Notes || '',
    Created_At: new Date().toISOString(),
  };

  await appendSheetRow(SHEETS.ACTIVITY, activityToRow(act));
  return act;
}

export async function deleteActivity(activityId) {
  const rows = await readSheetRows(SHEETS.ACTIVITY);
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim() === activityId) {
      await deleteSheetRow(SHEETS.ACTIVITY, i + 2);
      return true;
    }
  }
  return false;
}

// ==========================================
// Categories (persisted in Google Sheets)
// ==========================================
export async function listCategories() {
  const rows = await readSheetRows(SHEETS.CATEGORIES);
  const custom = rows
    .filter((r) => r && String(r[0] || '').trim() !== '')
    .map((r) => ({
      name: String(r[0]).trim(),
      isDefault: String(r[1] || '').toLowerCase() === 'true',
      createdAt: String(r[2] || ''),
    }));

  const seen = new Set(DEFAULT_CATEGORIES);
  const merged = DEFAULT_CATEGORIES.map((name) => ({
    name,
    isDefault: true,
    createdAt: '',
  }));

  for (const cat of custom) {
    if (!seen.has(cat.name)) {
      seen.add(cat.name);
      merged.push({ ...cat, isDefault: false });
    }
  }
  return merged;
}

export async function addCategory(name) {
  const existing = await listCategories();
  if (existing.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    const err = new Error('Category already exists.');
    err.statusCode = 409;
    err.code = 'CATEGORY_EXISTS';
    throw err;
  }
  const nowIso = new Date().toISOString();
  await appendSheetRow(SHEETS.CATEGORIES, [name, 'false', nowIso]);
  return { name, isDefault: false, createdAt: nowIso };
}

export async function deleteCategory(name) {
  if (DEFAULT_CATEGORIES.some((d) => d.toLowerCase() === name.toLowerCase())) {
    const err = new Error('Default categories cannot be deleted.');
    err.statusCode = 400;
    err.code = 'CANNOT_DELETE_DEFAULT';
    throw err;
  }
  const rows = await readSheetRows(SHEETS.CATEGORIES);
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim().toLowerCase() === name.toLowerCase()) {
      await deleteSheetRow(SHEETS.CATEGORIES, i + 2);
      return true;
    }
  }
  return false;
}

// ==========================================
// Analytics & Monthly Summary Sync
// ==========================================
export function computeSummaryFromTasks(tasks, todayStr = new Date().toISOString().slice(0, 10)) {
  const currentMonth = todayStr.slice(0, 7);
  const monthlyMap = new Map();
  const categoryMap = new Map();
  const priorityMap = { Critical: 0, High: 0, Medium: 0, Low: 0 };

  let totalTasks = 0;
  let completedTasks = 0;
  let inProgressTasks = 0;
  let pendingTasks = 0;
  let onHoldTasks = 0;
  let overdueTasks = 0;
  let dueTodayTasks = 0;
  let totalEstimatedHours = 0;
  let totalActualHours = 0;

  const todaysTasks = [];
  const upcomingDeadlines = [];

  const in14Days = new Date(`${todayStr}T00:00:00Z`);
  in14Days.setUTCDate(in14Days.getUTCDate() + 14);
  const upcomingCutoff = in14Days.toISOString().slice(0, 10);

  for (const t of tasks) {
    totalTasks += 1;
    const isCompleted = t.Status === 'Completed';
    const isInProgress = t.Status === 'In Progress';
    const isOnHold = t.Status === 'On Hold';
    const isOverdue = !isCompleted && Boolean(t.Due_Date) && t.Due_Date < todayStr;
    const isDueToday = !isCompleted && t.Due_Date === todayStr;

    if (isCompleted) completedTasks += 1;
    else if (isInProgress) inProgressTasks += 1;
    else if (isOnHold) {
      pendingTasks += 1;
      onHoldTasks += 1;
    } else {
      pendingTasks += 1;
    }

    if (isOverdue) overdueTasks += 1;
    if (isDueToday) {
      dueTodayTasks += 1;
      todaysTasks.push(t);
    }

    if (
      !isCompleted &&
      t.Due_Date &&
      t.Due_Date > todayStr &&
      t.Due_Date <= upcomingCutoff
    ) {
      upcomingDeadlines.push(t);
    }

    totalEstimatedHours += Number(t.Estimated_Hours || 0);
    totalActualHours += Number(t.Actual_Hours || 0);

    const cat = t.Category || 'Uncategorized';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { category: cat, total: 0, completed: 0, inProgress: 0, pending: 0 });
    }
    const cEntry = categoryMap.get(cat);
    cEntry.total += 1;
    if (isCompleted) cEntry.completed += 1;
    else if (isInProgress) cEntry.inProgress += 1;
    else cEntry.pending += 1;

    if (priorityMap[t.Priority] !== undefined) {
      priorityMap[t.Priority] += 1;
    }

    const monthKey = (
      (t.Due_Date && t.Due_Date.slice(0, 7)) ||
      (t.Start_Date && t.Start_Date.slice(0, 7)) ||
      (t.Created_At && String(t.Created_At).slice(0, 7)) ||
      currentMonth
    );

    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, {
        Month: monthKey,
        Total_Tasks: 0,
        Completed: 0,
        Pending: 0,
        In_Progress: 0,
        Overdue: 0,
        Completion_Percentage: 0,
      });
    }
    const mEntry = monthlyMap.get(monthKey);
    mEntry.Total_Tasks += 1;
    if (isCompleted) mEntry.Completed += 1;
    else if (isInProgress) mEntry.In_Progress += 1;
    else mEntry.Pending += 1;
    if (isOverdue) mEntry.Overdue += 1;
  }

  const monthlySummary = Array.from(monthlyMap.values())
    .sort((a, b) => a.Month.localeCompare(b.Month))
    .map((m) => ({
      ...m,
      Completion_Percentage:
        m.Total_Tasks > 0
          ? Math.round((m.Completed / m.Total_Tasks) * 1000) / 10
          : 0,
    }));

  const currentMonthEntry = monthlySummary.find((m) => m.Month === currentMonth);
  const monthlyCompletionPercentage = currentMonthEntry
    ? currentMonthEntry.Completion_Percentage
    : totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 1000) / 10
    : 0;

  upcomingDeadlines.sort((a, b) => a.Due_Date.localeCompare(b.Due_Date));

  return {
    overview: {
      totalTasks,
      pendingTasks,
      inProgressTasks,
      onHoldTasks,
      completedTasks,
      overdueTasks,
      dueTodayTasks,
      monthlyCompletionPercentage,
      currentMonth,
      totalEstimatedHours: Math.round(totalEstimatedHours * 10) / 10,
      totalActualHours: Math.round(totalActualHours * 10) / 10,
    },
    monthlySummary,
    byCategory: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
    byPriority: Object.entries(priorityMap).map(([priority, count]) => ({
      priority,
      count,
    })),
    todaysTasks,
    upcomingDeadlines: upcomingDeadlines.slice(0, 10),
  };
}

export async function syncMonthlySummary(tasksInput) {
  await ensureSpreadsheetSchema();
  const tasks = tasksInput || (await listTasks());
  const computed = computeSummaryFromTasks(tasks);
  const headers = SHEET_HEADERS[SHEETS.SUMMARY];
  const endCol = colLetter(headers.length);

  // Clear old data rows before writing updated summary
  await sheetsRequest(`/values/${encodeURIComponent(`${SHEETS.SUMMARY}!A2:${endCol}`)}:clear`, {
    method: 'POST',
  });

  if (computed.monthlySummary.length > 0) {
    const values = computed.monthlySummary.map((m) =>
      headers.map((h) => m[h] ?? 0)
    );
    await sheetsRequest(
      `/values/${encodeURIComponent(`${SHEETS.SUMMARY}!A2:${endCol}${values.length + 1}`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        body: { values },
      }
    );
  }

  return computed;
}

async function syncMonthlySummaryQuietly() {
  try {
    await syncMonthlySummary();
  } catch (err) {
    // Task write already succeeded in Google Sheets; log summary refresh error cleanly
    console.error('[planner-summary-sync-warning]', err?.code || 'ERR', err?.message || '');
  }
}

export async function getSyncStatus() {
  const cfg = getServiceAccountConfig();
  if (!cfg.configured) {
    return {
      connected: false,
      spreadsheetName: SPREADSHEET_NAME,
      message: 'Google Sheets credentials are not configured.',
    };
  }
  const meta = await getSpreadsheetMeta();
  return {
    connected: true,
    spreadsheetName: meta.properties?.title || SPREADSHEET_NAME,
    sheets: (meta.sheets || []).map((s) => s.properties?.title).filter(Boolean),
    checkedAt: new Date().toISOString(),
  };
}
