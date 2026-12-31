import {
  clearOAuthStateCookie,
  clearSessionCookie,
  createOAuthAuthorizationUrl,
  exchangeCodeAndVerifyUser,
  getPublicSessionInfo,
  getSessionFromRequest,
  readAndVerifyOAuthState,
  requireAuth,
  revokeSessionJti,
  setSessionCookie,
} from '../../server/auth.js';
import { appendSetCookie } from '../../server/cookies.js';
import { getConfigStatus } from '../../server/env.js';
import {
  getQuery,
  handleUnexpectedError,
  methodNotAllowed,
  sendError,
  sendJson,
  sendRedirect,
} from '../../server/http.js';
import { checkRateLimit } from '../../server/rateLimit.js';

function resolveAction(req) {
  const query = getQuery(req);
  if (query.action) return String(query.action).toLowerCase();
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  const match = pathname.match(/\/api\/auth\/([^/?#]+)/i);
  return match ? match[1].toLowerCase() : '';
}

export default async function handler(req, res) {
  try {
    const action = resolveAction(req);
    const method = (req.method || 'GET').toUpperCase();

    if (action === 'login') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);

      const rl = checkRateLimit(req, 'auth-login', 20, 15 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSeconds));
        return sendRedirect(res, '/admin/login?error=rate_limited');
      }

      const query = getQuery(req);
      const returnTo = typeof query.returnTo === 'string' ? query.returnTo : '/admin/planner';

      try {
        const { url, cookie } = createOAuthAuthorizationUrl(req, returnTo);
        appendSetCookie(res, cookie);
        return sendRedirect(res, url);
      } catch (err) {
        console.error('[auth-login-error]', err?.code || 'ERR', err?.message || '');
        return sendRedirect(res, '/admin/login?error=config_error');
      }
    }

    if (action === 'callback') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);

      const rl = checkRateLimit(req, 'auth-callback', 25, 15 * 60 * 1000);
      if (!rl.allowed) {
        clearOAuthStateCookie(req, res);
        return sendRedirect(res, '/admin/login?error=rate_limited');
      }

      const query = getQuery(req);
      if (query.error) {
        clearOAuthStateCookie(req, res);
        return sendRedirect(res, '/admin/login?error=oauth_cancelled');
      }

      const code = typeof query.code === 'string' ? query.code : '';
      const state = typeof query.state === 'string' ? query.state : '';

      const statePayload = readAndVerifyOAuthState(req, state);
      clearOAuthStateCookie(req, res);

      if (!code || !statePayload) {
        return sendRedirect(res, '/admin/login?error=invalid_state');
      }

      try {
        const user = await exchangeCodeAndVerifyUser(req, code, statePayload.codeVerifier);
        setSessionCookie(req, res, user);
        return sendRedirect(res, statePayload.returnTo || '/admin/planner');
      } catch (err) {
        console.error('[auth-callback-denied]', err?.code || 'ERR', err?.message || '');
        if (err.code === 'UNAUTHORIZED_ACCOUNT' || err.code === 'EMAIL_NOT_VERIFIED') {
          return sendRedirect(res, '/admin/login?error=unauthorized');
        }
        if (err.code === 'ALLOWLIST_NOT_CONFIGURED') {
          return sendRedirect(res, '/admin/login?error=config_error');
        }
        return sendRedirect(res, '/admin/login?error=oauth_failed');
      }
    }

    if (action === 'session') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);

      const rl = checkRateLimit(req, 'auth-session', 90, 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSeconds));
        return sendError(res, 429, 'Too many requests.', 'RATE_LIMITED');
      }

      const session = getSessionFromRequest(req);
      if (!session) {
        const status = getConfigStatus(req);
        return sendJson(res, 401, {
          authenticated: false,
          configured: status.oauthConfigured && status.sessionConfigured && status.allowlistConfigured,
        });
      }

      return sendJson(res, 200, getPublicSessionInfo(session));
    }

    if (action === 'logout') {
      if (method !== 'POST') return methodNotAllowed(res, ['POST']);

      // Require CSRF if a valid session exists; still clear cookie cleanly
      const session = getSessionFromRequest(req);
      if (session) {
        const authSession = requireAuth(req, res, {
          requireCsrf: true,
          rateBucket: 'api-write',
        });
        if (!authSession) return;
        revokeSessionJti(authSession.jti, authSession.exp * 1000);
      }

      clearSessionCookie(req, res);
      return sendJson(res, 200, { ok: true, message: 'Signed out securely.' });
    }

    return sendError(res, 404, 'Auth endpoint not found.', 'NOT_FOUND');
  } catch (err) {
    return handleUnexpectedError(res, err);
  }
}
