import {
  DEFAULT_CATEGORIES,
  GOAL_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from './constants.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID_RE = /^[A-Z0-9_-]{3,40}$/i;

function cleanText(value, maxLen = 2000) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanDate(value, fieldName, required = false) {
  const str = cleanText(value, 32);
  if (!str) {
    if (required) {
      return { error: `${fieldName} is required (YYYY-MM-DD).` };
    }
    return { value: '' };
  }
  if (!DATE_RE.test(str)) {
    return { error: `${fieldName} must be in YYYY-MM-DD format.` };
  }
  const parsed = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== str) {
    return { error: `${fieldName} is not a valid calendar date.` };
  }
  return { value: str };
}

function cleanNumber(value, fieldName, { min = 0, max = 10000, integer = false, fallback = 0 } = {}) {
  if (value === undefined || value === null || value === '') {
    return { value: fallback };
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return { error: `${fieldName} must be a valid number.` };
  }
  if (num < min || num > max) {
    return { error: `${fieldName} must be between ${min} and ${max}.` };
  }
  return { value: integer ? Math.round(num) : Math.round(num * 100) / 100 };
}

export function validateId(id, label = 'ID') {
  const clean = cleanText(id, 60);
  if (!clean || !SAFE_ID_RE.test(clean)) {
    return { error: `Invalid ${label}.` };
  }
  return { value: clean };
}

export function validateTaskInput(raw, { isUpdate = false } = {}) {
  const errors = [];
  const data = {};

  if (!isUpdate || raw.Title !== undefined || raw.title !== undefined) {
    const title = cleanText(raw.Title ?? raw.title, 200);
    if (!title) {
      errors.push('Task title is required.');
    } else {
      data.Title = title;
    }
  }

  if (!isUpdate || raw.Description !== undefined || raw.description !== undefined) {
    data.Description = cleanText(raw.Description ?? raw.description, 2500);
  }

  if (!isUpdate || raw.Category !== undefined || raw.category !== undefined) {
    const category = cleanText(raw.Category ?? raw.category, 80) || DEFAULT_CATEGORIES[8];
    data.Category = category;
  }

  if (!isUpdate || raw.Priority !== undefined || raw.priority !== undefined) {
    const priority = cleanText(raw.Priority ?? raw.priority, 30) || 'Medium';
    if (!TASK_PRIORITIES.includes(priority)) {
      errors.push(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}.`);
    } else {
      data.Priority = priority;
    }
  }

  if (!isUpdate || raw.Status !== undefined || raw.status !== undefined) {
    const status = cleanText(raw.Status ?? raw.status, 30) || 'Not Started';
    if (!TASK_STATUSES.includes(status)) {
      errors.push(`Status must be one of: ${TASK_STATUSES.join(', ')}.`);
    } else {
      data.Status = status;
    }
  }

  if (!isUpdate || raw.Start_Date !== undefined || raw.startDate !== undefined) {
    const res = cleanDate(raw.Start_Date ?? raw.startDate, 'Start Date');
    if (res.error) errors.push(res.error);
    else data.Start_Date = res.value;
  }

  if (!isUpdate || raw.Due_Date !== undefined || raw.dueDate !== undefined) {
    const res = cleanDate(raw.Due_Date ?? raw.dueDate, 'Due Date');
    if (res.error) errors.push(res.error);
    else data.Due_Date = res.value;
  }

  if (data.Start_Date && data.Due_Date && data.Due_Date < data.Start_Date) {
    errors.push('Due Date cannot be earlier than Start Date.');
  }

  if (!isUpdate || raw.Estimated_Hours !== undefined || raw.estimatedHours !== undefined) {
    const res = cleanNumber(raw.Estimated_Hours ?? raw.estimatedHours, 'Estimated Hours', {
      min: 0,
      max: 5000,
      fallback: 0,
    });
    if (res.error) errors.push(res.error);
    else data.Estimated_Hours = res.value;
  }

  if (!isUpdate || raw.Actual_Hours !== undefined || raw.actualHours !== undefined) {
    const res = cleanNumber(raw.Actual_Hours ?? raw.actualHours, 'Actual Hours', {
      min: 0,
      max: 5000,
      fallback: 0,
    });
    if (res.error) errors.push(res.error);
    else data.Actual_Hours = res.value;
  }

  if (!isUpdate || raw.Progress !== undefined || raw.progress !== undefined) {
    const res = cleanNumber(raw.Progress ?? raw.progress, 'Progress', {
      min: 0,
      max: 100,
      integer: true,
      fallback: 0,
    });
    if (res.error) errors.push(res.error);
    else data.Progress = res.value;
  }

  if (data.Status === 'Completed') {
    data.Progress = 100;
  }

  if (!isUpdate || raw.Notes !== undefined || raw.notes !== undefined) {
    data.Notes = cleanText(raw.Notes ?? raw.notes, 3000);
  }

  if (errors.length > 0) {
    return { error: errors.join(' '), details: errors };
  }
  return { value: data };
}

export function validateGoalInput(raw, { isUpdate = false } = {}) {
  const errors = [];
  const data = {};

  if (!isUpdate || raw.Goal_Title !== undefined || raw.title !== undefined) {
    const title = cleanText(raw.Goal_Title ?? raw.title, 200);
    if (!title) {
      errors.push('Goal title is required.');
    } else {
      data.Goal_Title = title;
    }
  }

  if (!isUpdate || raw.Description !== undefined || raw.description !== undefined) {
    data.Description = cleanText(raw.Description ?? raw.description, 2500);
  }

  if (!isUpdate || raw.Category !== undefined || raw.category !== undefined) {
    data.Category = cleanText(raw.Category ?? raw.category, 80) || DEFAULT_CATEGORIES[9];
  }

  if (!isUpdate || raw.Target_Date !== undefined || raw.targetDate !== undefined) {
    const res = cleanDate(raw.Target_Date ?? raw.targetDate, 'Target Date');
    if (res.error) errors.push(res.error);
    else data.Target_Date = res.value;
  }

  if (!isUpdate || raw.Status !== undefined || raw.status !== undefined) {
    const status = cleanText(raw.Status ?? raw.status, 30) || 'Not Started';
    if (!GOAL_STATUSES.includes(status)) {
      errors.push(`Goal status must be one of: ${GOAL_STATUSES.join(', ')}.`);
    } else {
      data.Status = status;
    }
  }

  if (!isUpdate || raw.Progress !== undefined || raw.progress !== undefined) {
    const res = cleanNumber(raw.Progress ?? raw.progress, 'Progress', {
      min: 0,
      max: 100,
      integer: true,
      fallback: 0,
    });
    if (res.error) errors.push(res.error);
    else data.Progress = res.value;
  }

  if (data.Status === 'Completed') {
    data.Progress = 100;
  }

  if (!isUpdate || raw.Notes !== undefined || raw.notes !== undefined) {
    data.Notes = cleanText(raw.Notes ?? raw.notes, 3000);
  }

  if (errors.length > 0) {
    return { error: errors.join(' '), details: errors };
  }
  return { value: data };
}

export function validateActivityInput(raw) {
  const errors = [];
  const data = {};

  const dateRes = cleanDate(raw.Date ?? raw.date ?? new Date().toISOString().slice(0, 10), 'Date', true);
  if (dateRes.error) errors.push(dateRes.error);
  else data.Date = dateRes.value;

  const taskId = cleanText(raw.Task_ID ?? raw.taskId, 60);
  if (taskId && !SAFE_ID_RE.test(taskId)) {
    errors.push('Invalid Task ID reference.');
  } else {
    data.Task_ID = taskId;
  }

  const activity = cleanText(raw.Activity ?? raw.activity, 500);
  if (!activity) {
    errors.push('Activity description is required.');
  } else {
    data.Activity = activity;
  }

  const timeRes = cleanNumber(raw.Time_Spent ?? raw.timeSpent, 'Time Spent', {
    min: 0,
    max: 24,
    fallback: 0,
  });
  if (timeRes.error) errors.push(timeRes.error);
  else data.Time_Spent = timeRes.value;

  data.Notes = cleanText(raw.Notes ?? raw.notes, 2000);

  if (errors.length > 0) {
    return { error: errors.join(' '), details: errors };
  }
  return { value: data };
}

export function validateCategoryName(raw) {
  const name = cleanText(raw, 60);
  if (!name || name.length < 2) {
    return { error: 'Category name must be between 2 and 60 characters.' };
  }
  if (/^[=+\-@\t\r]/.test(name)) {
    return { error: 'Category name cannot start with special formula characters.' };
  }
  return { value: name };
}

export function escapeCsvCell(value) {
  let str = value === undefined || value === null ? '' : String(value);
  // Neutralize spreadsheet formula injection when opened in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function filterAndSortTasks(tasks, query = {}) {
  const search = cleanText(query.search, 120).toLowerCase();
  const category = cleanText(query.category, 80);
  const priority = cleanText(query.priority, 30);
  const status = cleanText(query.status, 30);
  const fromDate = cleanText(query.from, 20);
  const toDate = cleanText(query.to, 20);
  const sort = cleanText(query.sort, 40) || 'due_asc';

  let list = tasks.filter((t) => {
    if (category && category !== 'All' && t.Category !== category) return false;
    if (priority && priority !== 'All' && t.Priority !== priority) return false;
    if (status && status !== 'All' && t.Status !== status) return false;
    if (fromDate && DATE_RE.test(fromDate)) {
      if (!t.Due_Date || t.Due_Date < fromDate) return false;
    }
    if (toDate && DATE_RE.test(toDate)) {
      if (!t.Due_Date || t.Due_Date > toDate) return false;
    }
    if (search) {
      const hay = `${t.Task_ID} ${t.Title} ${t.Description} ${t.Category} ${t.Notes}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const priorityRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };

  list.sort((a, b) => {
    switch (sort) {
      case 'due_desc':
        return (b.Due_Date || '').localeCompare(a.Due_Date || '');
      case 'priority_asc':
        return (priorityRank[a.Priority] ?? 9) - (priorityRank[b.Priority] ?? 9);
      case 'priority_desc':
        return (priorityRank[b.Priority] ?? 9) - (priorityRank[a.Priority] ?? 9);
      case 'progress_desc':
        return Number(b.Progress || 0) - Number(a.Progress || 0);
      case 'updated_desc':
        return (b.Updated_At || '').localeCompare(a.Updated_At || '');
      case 'due_asc':
      default: {
        const ad = a.Due_Date || '9999-12-31';
        const bd = b.Due_Date || '9999-12-31';
        if (ad !== bd) return ad.localeCompare(bd);
        return (priorityRank[a.Priority] ?? 9) - (priorityRank[b.Priority] ?? 9);
      }
    }
  });

  return list;
}
