const MAX_BODY_BYTES = 64 * 1024; // 64 KB

export function applySecurityHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
}

export function sendJson(res, statusCode, payload) {
  applySecurityHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function sendError(res, statusCode, message, code = 'ERROR', details) {
  const body = { error: message, code };
  if (details !== undefined) {
    body.details = details;
  }
  sendJson(res, statusCode, body);
}

export function sendRedirect(res, location) {
  applySecurityHeaders(res);
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

export function getQuery(req) {
  if (req.query && typeof req.query === 'object') {
    return req.query;
  }
  const url = new URL(req.url || '/', 'http://localhost');
  const out = Object.create(null);
  for (const [k, v] of url.searchParams.entries()) {
    out[k] = v;
  }
  return out;
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    if (req.body.length > MAX_BODY_BYTES) {
      const err = new Error('Request payload too large.');
      err.statusCode = 413;
      throw err;
    }
    try {
      return req.body.trim() ? JSON.parse(req.body) : {};
    } catch {
      const err = new Error('Invalid JSON request body.');
      err.statusCode = 400;
      throw err;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        const err = new Error('Request payload too large.');
        err.statusCode = 413;
        reject(err);
        req.destroy?.();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON request body.');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', () => {
      const err = new Error('Failed to read request body.');
      err.statusCode = 400;
      reject(err);
    });
  });
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  sendError(res, 405, `Method not allowed. Use: ${allowed.join(', ')}`, 'METHOD_NOT_ALLOWED');
}

export function handleUnexpectedError(res, err) {
  const status =
    typeof err?.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;
  const message =
    status < 500
      ? err.message
      : err?.publicMessage || 'An unexpected server error occurred. Please try again.';

  // Never log secrets, tokens, or private keys
  console.error('[planner-api-error]', status, err?.code || 'ERR', err?.message || '');
  sendError(res, status, message, err?.code || 'SERVER_ERROR');
}
