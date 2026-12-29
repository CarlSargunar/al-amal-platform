import prisma from '../config/db.js';
import { keyedHash } from '../utils/keyed-hash.js';

// Counts one attempt and says whether it is allowed. A single statement, so
// parallel requests on different servers can't slip past the limit.
export const hitRateLimit = async (name, subject, { limit, windowSeconds }) => {
  const key = `${name}:${keyedHash('rate-limit', subject)}`;
  const now = new Date();
  const resetsAt = new Date(now.getTime() + windowSeconds * 1000);

  const [row] = await prisma.$queryRaw`
    INSERT INTO "RateLimit" ("key", "count", "resets_at")
    VALUES (${key}, 1, ${resetsAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resets_at" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resets_at" = CASE WHEN "RateLimit"."resets_at" <= ${now} THEN ${resetsAt} ELSE "RateLimit"."resets_at" END
    RETURNING "count", "resets_at"`;

  return {
    allowed: row.count <= limit,
    retryAfter: Math.max(1, Math.ceil((row.resets_at.getTime() - now.getTime()) / 1000)),
  };
};

export const deleteExpiredRateLimits = () =>
  prisma.rateLimit.deleteMany({ where: { resets_at: { lt: new Date() } } });
