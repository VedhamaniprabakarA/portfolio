import { requireAuth } from '../../server/auth.js';
import {
  getQuery,
  handleUnexpectedError,
  methodNotAllowed,
  readJsonBody,
  sendError,
  sendJson,
} from '../../server/http.js';
import {
  createActivity,
  deleteActivity,
  listActivities,
} from '../../server/sheets.js';
import { validateActivityInput, validateId } from '../../server/validation.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;

      const query = getQuery(req);
      let activities = await listActivities();
      if (query.date) {
        activities = activities.filter((a) => a.Date === query.date);
      }
      if (query.taskId) {
        activities = activities.filter((a) => a.Task_ID === query.taskId);
      }
      return sendJson(res, 200, {
        activities,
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
      const validated = validateActivityInput(body);
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR', validated.details);
      }

      const activity = await createActivity(validated.value);
      return sendJson(res, 201, {
        activity,
        message: 'Daily activity logged to Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    if (method === 'DELETE') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      const query = getQuery(req);
      const idRes = validateId(query.id, 'Activity ID');
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const deleted = await deleteActivity(idRes.value);
      if (!deleted) return sendError(res, 404, 'Activity not found.', 'NOT_FOUND');

      return sendJson(res, 200, {
        ok: true,
        deletedId: idRes.value,
        message: 'Activity deleted from Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
