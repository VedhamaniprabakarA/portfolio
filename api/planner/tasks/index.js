import { requireAuth } from '../../../server/auth.js';
import {
  getQuery,
  handleUnexpectedError,
  methodNotAllowed,
  readJsonBody,
  sendError,
  sendJson,
} from '../../../server/http.js';
import { createTask, listTasks } from '../../../server/sheets.js';
import { filterAndSortTasks, validateTaskInput } from '../../../server/validation.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;

      const tasks = await listTasks();
      const query = getQuery(req);
      const filtered = filterAndSortTasks(tasks, query);
      return sendJson(res, 200, {
        tasks: filtered,
        totalCount: tasks.length,
        filteredCount: filtered.length,
        syncedAt: new Date().toISOString(),
      });
    }

    if (method === 'POST') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      const body = await readJsonBody(req);
      const validated = validateTaskInput(body, { isUpdate: false });
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR', validated.details);
      }

      const task = await createTask(validated.value);
      return sendJson(res, 201, {
        task,
        message: 'Task created and synchronized with Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
