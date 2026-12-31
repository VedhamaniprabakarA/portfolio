const buckets = new Map();

const MAX_BUCKETS = 5000;

function cleanup(now) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

export function getClientIp(req) {
  const xff = req.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(req, bucketName, maxRequests, windowMs) {
  const now = Date.now();
  cleanup(now);

  const ip = getClientIp(req);
  const key = `${bucketName}:${ip}`;
  let entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    buckets.set(key, entry);
  }

  entry.count += 1;
  const remaining = Math.max(0, maxRequests - entry.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  return {
    allowed: entry.count <= maxRequests,
    remaining,
    retryAfterSeconds,
    limit: maxRequests,
  };
}
