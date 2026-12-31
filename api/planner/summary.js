import { requireAuth } from '../../server/auth.js';
import {
  handleUnexpectedError,
  methodNotAllowed,
  sendJson,
} from '../../server/http.js';
import {
  computeSummaryFromTasks,
  ensureSpreadsheetSchema,
  getSyncStatus,
  listTasks,
  syncMonthlySummary,
} from '../../server/sheets.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;

      const tasks = await listTasks();
      const summary = computeSummaryFromTasks(tasks);
      const syncStatus = await getSyncStatus();

      return sendJson(res, 200, {
        ...summary,
        syncStatus,
        syncedAt: new Date().toISOString(),
      });
    }

    if (method === 'POST') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      await ensureSpreadsheetSchema({ force: true });
      const tasks = await listTasks();
      const summary = await syncMonthlySummary(tasks);
      const syncStatus = await getSyncStatus();

      return sendJson(res, 200, {
        ...summary,
        syncStatus,
        message: 'Google Sheets synchronized and monthly summary updated.',
        syncedAt: new Date().toISOString(),
      });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
