import { timingSafeEqual } from 'crypto';
import { hitRateLimit } from '../services/rate-limit.js';

const same = (a, b) => {
  const [x, y] = [Buffer.from(String(a)), Buffer.from(String(b))];
  return x.length === y.length && timingSafeEqual(x, y);
};

// Users reach the API through the frontend, so the connection's address is the
// frontend's. The frontend passes the visitor's address along, and it is believed
// only with the shared secret: anyone can send a header.
export const clientIp = (req) => {
  const secret = process.env.PROXY_SECRET;
  const forwarded = req.get('x-client-ip');
  if (secret && forwarded && same(req.get('x-proxy-secret') ?? '', secret)) return forwarded;
  // Set by Vercel, which overwrites whatever the caller sent.
  if (process.env.VERCEL) return req.get('x-real-ip') ?? req.socket.remoteAddress;
  return req.socket.remoteAddress;
};

const MINUTES = 60;
// Many people in Gaza share one public address, so the limits per address are high.
// The limits per email are the strict ones.
export const limits = {
  requestCode: { email: 5, ip: 60 },
  verifyCode: { email: 20, ip: 200 },
  magicLink: { ip: 200 },
};

export const rateLimit = (name) => async (req, res, next) => {
  const { email: perEmail, ip: perIp } = limits[name];
  const email = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : null;

  const checks = [hitRateLimit(`${name}:ip`, clientIp(req), { limit: perIp, windowSeconds: 15 * MINUTES })];
  if (perEmail && email) {
    checks.push(hitRateLimit(`${name}:email`, email, { limit: perEmail, windowSeconds: 15 * MINUTES }));
  }

  const blocked = (await Promise.all(checks)).filter((c) => !c.allowed);
  if (blocked.length === 0) return next();

  const retryAfter = Math.max(...blocked.map((b) => b.retryAfter));
  res.set('Retry-After', String(retryAfter));
  const message = `محاولات كثيرة. حاول مرة أخرى بعد ${Math.ceil(retryAfter / 60)} دقيقة.`;
  res.status(429).json({ error: message, message, retryAfter });
};
