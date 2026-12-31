import { requireAuth } from '../../../server/auth.js';
import {
  getQuery,
  handleUnexpectedError,
  methodNotAllowed,
  readJsonBody,
  sendError,
  sendJson,
} from '../../../server/http.js';
import { deleteTask, getTaskById, updateTask } from '../../../server/sheets.js';
import { validateId, validateTaskInput } from '../../../server/validation.js';

function resolveTaskId(req) {
  const query = getQuery(req);
  if (query.id) return String(query.id);
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  const match = pathname.match(/\/api\/planner\/tasks\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : '';
}

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const rawId = resolveTaskId(req);
    const idRes = validateId(rawId, 'Task ID');

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const found = await getTaskById(idRes.value);
      if (!found) return sendError(res, 404, 'Task not found.', 'NOT_FOUND');

      return sendJson(res, 200, { task: found.task });
    }

    if (method === 'PUT' || method === 'PATCH') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const body = await readJsonBody(req);
      let validated;

      if (body.action === 'complete') {
        validated = { value: { Status: 'Completed', Progress: 100 } };
      } else {
        validated = validateTaskInput(body, { isUpdate: true });
      }

      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR', validated.details);
      }

      if (Object.keys(validated.value).length === 0) {
        return sendError(res, 400, 'No valid fields provided to update.', 'EMPTY_UPDATE');
      }

      const updated = await updateTask(idRes.value, validated.value);
      if (!updated) return sendError(res, 404, 'Task not found.', 'NOT_FOUND');

      return sendJson(res, 200, {
        task: updated,
        message: 'Task updated and synchronized with Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    if (method === 'DELETE') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const deleted = await deleteTask(idRes.value);
      if (!deleted) return sendError(res, 404, 'Task not found.', 'NOT_FOUND');

      return sendJson(res, 200, {
        ok: true,
        deletedId: idRes.value,
        message: 'Task deleted from Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
