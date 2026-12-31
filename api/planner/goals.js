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
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from '../../server/sheets.js';
import { validateGoalInput, validateId } from '../../server/validation.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;

      const goals = await listGoals();
      return sendJson(res, 200, {
        goals,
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
      const validated = validateGoalInput(body, { isUpdate: false });
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR', validated.details);
      }

      const goal = await createGoal(validated.value);
      return sendJson(res, 201, {
        goal,
        message: 'Goal saved to Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    if (method === 'PUT' || method === 'PATCH') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      const query = getQuery(req);
      const body = await readJsonBody(req);
      const idRes = validateId(query.id || body.Goal_ID || body.goalId, 'Goal ID');
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const validated = validateGoalInput(body, { isUpdate: true });
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR', validated.details);
      }

      const updated = await updateGoal(idRes.value, validated.value);
      if (!updated) return sendError(res, 404, 'Goal not found.', 'NOT_FOUND');

      return sendJson(res, 200, {
        goal: updated,
        message: 'Goal updated in Google Sheets.',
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
      const idRes = validateId(query.id, 'Goal ID');
      if (idRes.error) return sendError(res, 400, idRes.error, 'INVALID_ID');

      const deleted = await deleteGoal(idRes.value);
      if (!deleted) return sendError(res, 404, 'Goal not found.', 'NOT_FOUND');

      return sendJson(res, 200, {
        ok: true,
        deletedId: idRes.value,
        message: 'Goal deleted from Google Sheets.',
        syncedAt: new Date().toISOString(),
      });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
