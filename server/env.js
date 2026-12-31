export function getEnv(name, fallback = '') {
  const val = process.env[name];
  return typeof val === 'string' ? val.trim() : fallback;
}

export function isProduction() {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL === '1'
  );
}

export function getAllowedEmails() {
  const raw = getEnv('ALLOWED_ADMIN_EMAILS');
  if (!raw) return [];
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 3 && e.includes('@'));
}

export function getSessionSecret() {
  const secret = getEnv('SESSION_SECRET');
  if (!secret || secret.length < 32) {
    throw new Error(
      'Server configuration error: SESSION_SECRET must be set to a random string of at least 32 characters.'
    );
  }
  return secret;
}

export function getGoogleOAuthConfig(req) {
  const clientId = getEnv('GOOGLE_CLIENT_ID');
  const clientSecret = getEnv('GOOGLE_CLIENT_SECRET');
  let redirectUri = getEnv('GOOGLE_REDIRECT_URI');

  if (!redirectUri && req) {
    const proto =
      req.headers?.['x-forwarded-proto']?.split(',')[0]?.trim() ||
      (isProduction() ? 'https' : 'http');
    const host =
      req.headers?.['x-forwarded-host']?.split(',')[0]?.trim() ||
      req.headers?.host ||
      'localhost:5173';
    redirectUri = `${proto}://${host}/api/auth/callback`;
  }

  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(clientId && clientSecret && redirectUri),
  };
}

export function getServiceAccountConfig() {
  const spreadsheetId = getEnv('GOOGLE_SHEETS_ID');
  const base64Json = getEnv('GOOGLE_SERVICE_ACCOUNT_JSON_BASE64');

  if (base64Json) {
    try {
      const decoded = Buffer.from(base64Json, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded);
      if (parsed.client_email && parsed.private_key) {
        return {
          spreadsheetId,
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
          configured: Boolean(spreadsheetId),
        };
      }
    } catch {
      throw new Error(
        'Server configuration error: GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 is invalid.'
      );
    }
  }

  const clientEmail = getEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  const rawKey = getEnv('GOOGLE_PRIVATE_KEY');
  const privateKey = rawKey
    .replace(/^"|"$/g, '')
    .replace(/^'|'$/g, '')
    .replace(/\\n/g, '\n');

  return {
    spreadsheetId,
    clientEmail,
    privateKey,
    configured: Boolean(spreadsheetId && clientEmail && privateKey),
  };
}

export function getConfigStatus(req) {
  const oauth = getGoogleOAuthConfig(req);
  let sheets = { configured: false };
  try {
    sheets = getServiceAccountConfig();
  } catch {
    sheets = { configured: false };
  }
  const hasSessionSecret = getEnv('SESSION_SECRET').length >= 32;
  const hasAllowlist = getAllowedEmails().length > 0;

  return {
    oauthConfigured: Boolean(oauth.clientId && oauth.clientSecret),
    sheetsConfigured: sheets.configured,
    sessionConfigured: hasSessionSecret,
    allowlistConfigured: hasAllowlist,
    ready:
      Boolean(oauth.clientId && oauth.clientSecret) &&
      sheets.configured &&
      hasSessionSecret &&
      hasAllowlist,
  };
}
