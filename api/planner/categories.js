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
  addCategory,
  deleteCategory,
  listCategories,
} from '../../server/sheets.js';
import { validateCategoryName } from '../../server/validation.js';

export default async function handler(req, res) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const session = requireAuth(req, res, { rateBucket: 'api-read' });
      if (!session) return;

      const categories = await listCategories();
      return sendJson(res, 200, { categories });
    }

    if (method === 'POST') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      const body = await readJsonBody(req);
      const validated = validateCategoryName(body.name);
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR');
      }

      const category = await addCategory(validated.value);
      return sendJson(res, 201, {
        category,
        message: 'Custom category saved to Google Sheets.',
      });
    }

    if (method === 'DELETE') {
      const session = requireAuth(req, res, {
        requireCsrf: true,
        rateBucket: 'api-write',
      });
      if (!session) return;

      const query = getQuery(req);
      const validated = validateCategoryName(query.name);
      if (validated.error) {
        return sendError(res, 400, validated.error, 'VALIDATION_ERROR');
      }

      const deleted = await deleteCategory(validated.value);
      if (!deleted) {
        return sendError(res, 404, 'Custom category not found.', 'NOT_FOUND');
      }
      return sendJson(res, 200, { ok: true, deletedName: validated.value });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
