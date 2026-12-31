import { OAuth2Client } from 'google-auth-library';
import {
  COOKIE_NAMES,
  OAUTH_STATE_TTL_SECONDS,
  SESSION_TTL_SECONDS,
} from './constants.js';
import {
  appendSetCookie,
  isSecureRequest,
  parseCookies,
  serializeCookie,
} from './cookies.js';
import {
  decryptPayload,
  deriveCsrfToken,
  encryptPayload,
  generatePkcePair,
  generateRandomToken,
  safeEqual,
} from './crypto.js';
import { getAllowedEmails, getGoogleOAuthConfig } from './env.js';
import { sendError } from './http.js';
import { checkRateLimit } from './rateLimit.js';

// Best-effort in-memory revocation list for immediate logout invalidation
const revokedSessions = new Map();

function pruneRevokedSessions(now) {
  if (revokedSessions.size < 200) return;
  for (const [jti, exp] of revokedSessions.entries()) {
    if (exp <= now) revokedSessions.delete(jti);
  }
}

export function revokeSessionJti(jti, expMs) {
  if (!jti) return;
  const now = Date.now();
  pruneRevokedSessions(now);
  revokedSessions.set(jti, expMs || now + SESSION_TTL_SECONDS * 1000);
}

export function isSessionRevoked(jti) {
  if (!jti) return true;
  const exp = revokedSessions.get(jti);
  if (!exp) return false;
  if (exp <= Date.now()) {
    revokedSessions.delete(jti);
    return false;
  }
  return true;
}

export function sanitizeReturnTo(value) {
  if (typeof value !== 'string') return '/admin/planner';
  const trimmed = value.trim();
  if (!trimmed.startsWith('/admin/')) return '/admin/planner';
  if (trimmed.startsWith('//') || trimmed.includes('\\') || trimmed.includes('\r') || trimmed.includes('\n')) {
    return '/admin/planner';
  }
  return trimmed;
}

export function createOAuthAuthorizationUrl(req, returnTo = '/admin/planner') {
  const oauth = getGoogleOAuthConfig(req);
  if (!oauth.configured) {
    const err = new Error(
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
    );
    err.statusCode = 503;
    err.code = 'OAUTH_NOT_CONFIGURED';
    throw err;
  }

  const state = generateRandomToken(24);
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const safeReturn = sanitizeReturnTo(returnTo);

  const statePayload = {
    state,
    codeVerifier,
    returnTo: safeReturn,
    exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000,
  };

  const encryptedState = encryptPayload(statePayload, 'oauth-state');
  const secure = isSecureRequest(req);

  const cookie = serializeCookie(COOKIE_NAMES.OAUTH_STATE, encryptedState, {
    maxAge: OAUTH_STATE_TTL_SECONDS,
    httpOnly: true,
    secure,
    sameSite: 'Lax', // Required so Google's top-level GET redirect includes the cookie
    path: '/',
  });

  const params = new URLSearchParams({
    client_id: oauth.clientId,
    redirect_uri: oauth.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
    access_type: 'online',
  });

  return {
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    cookie,
  };
}

export function clearOAuthStateCookie(req, res) {
  const cookie = serializeCookie(COOKIE_NAMES.OAUTH_STATE, '', {
    maxAge: 0,
    expires: new Date(0),
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'Lax',
    path: '/',
  });
  appendSetCookie(res, cookie);
}

export function readAndVerifyOAuthState(req, incomingState) {
  const cookies = parseCookies(req);
  const raw = cookies[COOKIE_NAMES.OAUTH_STATE];
  if (!raw || !incomingState) return null;

  const payload = decryptPayload(raw, 'oauth-state');
  if (!payload) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) return null;
  if (!safeEqual(String(payload.state), String(incomingState))) return null;
  if (typeof payload.codeVerifier !== 'string' || !payload.codeVerifier) return null;

  return payload;
}

export async function exchangeCodeAndVerifyUser(req, code, codeVerifier) {
  const oauth = getGoogleOAuthConfig(req);
  if (!oauth.configured) {
    throw new Error('Google OAuth is not configured.');
  }

  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: oauth.clientId,
      client_secret: oauth.clientSecret,
      redirect_uri: oauth.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenResp.ok) {
    const err = new Error('Google OAuth token exchange failed.');
    err.statusCode = 401;
    err.code = 'OAUTH_EXCHANGE_FAILED';
    throw err;
  }

  const tokenData = await tokenResp.json();
  const idToken = tokenData.id_token;
  if (!idToken) {
    const err = new Error('Missing ID token from Google.');
    err.statusCode = 401;
    err.code = 'MISSING_ID_TOKEN';
    throw err;
  }

  const client = new OAuth2Client(oauth.clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: oauth.clientId,
  });

  const payload = ticket.getPayload();
  if (!payload) {
    const err = new Error('Invalid Google ID token payload.');
    err.statusCode = 401;
    err.code = 'INVALID_ID_TOKEN';
    throw err;
  }

  if (payload.email_verified !== true) {
    const err = new Error('Google account email is not verified.');
    err.statusCode = 403;
    err.code = 'EMAIL_NOT_VERIFIED';
    throw err;
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const allowed = getAllowedEmails();
  if (allowed.length === 0) {
    const err = new Error('Authorized admin email allowlist is not configured.');
    err.statusCode = 503;
    err.code = 'ALLOWLIST_NOT_CONFIGURED';
    throw err;
  }

  if (!allowed.includes(email)) {
    const err = new Error('This Google account is not authorized to access the private planner.');
    err.statusCode = 403;
    err.code = 'UNAUTHORIZED_ACCOUNT';
    throw err;
  }

  return {
    sub: String(payload.sub || ''),
    email,
    name: String(payload.name || email.split('@')[0]),
    picture: typeof payload.picture === 'string' ? payload.picture : '',
    amr: Array.isArray(payload.amr) ? payload.amr : [],
  };
}

export function setSessionCookie(req, res, user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const jti = generateRandomToken(24);

  const session = {
    jti,
    sub: user.sub,
    email: user.email,
    name: user.name,
    picture: user.picture,
    iat: nowSec,
    exp: expSec,
  };

  const encrypted = encryptPayload(session, 'session');
  const cookie = serializeCookie(COOKIE_NAMES.SESSION, encrypted, {
    maxAge: SESSION_TTL_SECONDS,
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'Strict',
    path: '/',
  });

  appendSetCookie(res, cookie);
  return session;
}

export function clearSessionCookie(req, res) {
  const cookie = serializeCookie(COOKIE_NAMES.SESSION, '', {
    maxAge: 0,
    expires: new Date(0),
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'Strict',
    path: '/',
  });
  appendSetCookie(res, cookie);
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  const raw = cookies[COOKIE_NAMES.SESSION];
  if (!raw) return null;

  let session;
  try {
    session = decryptPayload(raw, 'session');
  } catch {
    return null;
  }
  if (!session) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof session.exp !== 'number' || session.exp <= nowSec) return null;
  if (!session.jti || isSessionRevoked(session.jti)) return null;

  const allowed = getAllowedEmails();
  if (allowed.length === 0 || !allowed.includes(String(session.email || '').toLowerCase())) {
    return null;
  }

  return session;
}

export function getPublicSessionInfo(session) {
  return {
    authenticated: true,
    user: {
      email: session.email,
      name: session.name,
      picture: session.picture,
    },
    expiresAt: new Date(session.exp * 1000).toISOString(),
    csrfToken: deriveCsrfToken(session.jti),
  };
}

function isSameOrigin(req) {
  const host = (
    req.headers?.['x-forwarded-host']?.split(',')[0]?.trim() ||
    req.headers?.host ||
    ''
  ).toLowerCase();
  if (!host) return true;

  const origin = req.headers?.origin;
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers?.referer;
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === host;
    } catch {
      return false;
    }
  }

  return true;
}

export function requireAuth(req, res, { requireCsrf = false, rateBucket = 'api-read' } = {}) {
  const isWrite = rateBucket === 'api-write';
  const rl = checkRateLimit(req, rateBucket, isWrite ? 60 : 120, 60 * 1000);
  res.setHeader('X-RateLimit-Limit', String(rl.limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));

  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSeconds));
    sendError(res, 429, 'Too many requests. Please slow down.', 'RATE_LIMITED');
    return null;
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    sendError(res, 401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
    return null;
  }

  if (requireCsrf) {
    if (!isSameOrigin(req)) {
      sendError(res, 403, 'Invalid request origin.', 'CSRF_ORIGIN_MISMATCH');
      return null;
    }
    const headerToken = req.headers?.['x-csrf-token'];
    const expectedToken = deriveCsrfToken(session.jti);
    if (!headerToken || !safeEqual(String(headerToken), expectedToken)) {
      sendError(res, 403, 'Invalid or missing CSRF token.', 'CSRF_INVALID');
      return null;
    }
  }

  return session;
}
