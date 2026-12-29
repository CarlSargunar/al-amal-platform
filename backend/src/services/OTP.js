import crypto from 'crypto';
import prisma from '../config/db.js';
import { sendOTP } from './sendotp.js';
import { deleteExpiredRateLimits } from './rate-limit.js';
import { keyedHash } from '../utils/keyed-hash.js';
import { CustomError } from '../middlewares/error.js';

export const MAX_ATTEMPTS = 5;
const CODE_LIFETIME = 3 * 60 * 1000;
const LINK_LIFETIME = 15 * 60 * 1000;

// Six digits are quickly guessed from a plain hash, so the hash needs the server's key.
const hashCode = (userId, code) => keyedHash('otp', `${userId}:${code}`);
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const requestOTP = async (user) => {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  const magicToken = crypto.randomBytes(32).toString('hex');

  await prisma.$transaction(async (tx) => {
    // Locks the user, so two requests at once can't leave two working codes.
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
    // Only the newest code and link work. Older rows have no further use.
    await tx.emailVerifications.deleteMany({ where: { user_id: user.id } });
    await tx.emailVerifications.create({
      data: {
        user_id: user.id,
        code_hash: hashCode(user.id, code),
        expires_at: new Date(Date.now() + CODE_LIFETIME),
        magic_token_hash: hashToken(magicToken),
        magic_token_expires_at: new Date(Date.now() + LINK_LIFETIME),
      },
    });
  });
  await deleteExpiredRateLimits();

  const magicLink = `${process.env.FRONTEND_BASE_URL}/pages/auth/magic-link?token=${magicToken}`;
  await sendOTP(user.username, code, magicLink);
  return { username: user.username };
};

// The same answer for a wrong code, an expired code and an unknown email.
const invalidCode = () =>
  new CustomError({ message: 'الرمز غير صحيح أو منتهي الصلاحية', status: 400 });

export const verifyOTP = async (username, code) => {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw invalidCode();

  const active = { user_id: user.id, is_used: false, expires_at: { gt: new Date() } };

  // Use up one try before looking at the code. Guesses sent in parallel can't get
  // more than MAX_ATTEMPTS comparisons this way.
  const attempt = await prisma.emailVerifications.updateMany({
    where: { ...active, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (attempt.count === 0) throw invalidCode();

  // Checking and using the code is one UPDATE, so it works once.
  const used = await prisma.emailVerifications.updateMany({
    where: { ...active, code_hash: hashCode(user.id, code) },
    data: { is_used: true },
  });
  if (used.count === 0) throw invalidCode();
  return user;
};

export const verifyMagicLink = async (token) => {
  const magic_token_hash = hashToken(token);
  const used = await prisma.emailVerifications.updateMany({
    where: { magic_token_hash, is_used: false, magic_token_expires_at: { gt: new Date() } },
    data: { is_used: true },
  });
  if (used.count === 0) {
    throw new CustomError({ message: 'الرابط غير صالح أو منتهي الصلاحية', status: 400 });
  }
  const { user } = await prisma.emailVerifications.findUnique({
    where: { magic_token_hash },
    select: { user: true },
  });
  return user;
};
