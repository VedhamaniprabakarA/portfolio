import { requireAuth } from '../../server/auth.js';
import { SHEET_HEADERS, SHEETS } from '../../server/constants.js';
import {
  applySecurityHeaders,
  getQuery,
  handleUnexpectedError,
  methodNotAllowed,
} from '../../server/http.js';
import { listTasks } from '../../server/sheets.js';
import { escapeCsvCell, filterAndSortTasks } from '../../server/validation.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET') return methodNotAllowed(res, ['GET']);

    const session = requireAuth(req, res, { rateBucket: 'api-read' });
    if (!session) return;

    const query = getQuery(req);
    const allTasks = await listTasks();
    const tasks = filterAndSortTasks(allTasks, query);
    const headers = SHEET_HEADERS[SHEETS.TASKS];

    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...tasks.map((task) => headers.map((h) => escapeCsvCell(task[h])).join(',')),
    ];
    const csv = `\uFEFF${lines.join('\r\n')}`;
    const stamp = new Date().toISOString().slice(0, 10);

    applySecurityHeaders(res);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="vedhamani-planner-tasks-${stamp}.csv"`
    );
    res.end(csv);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
