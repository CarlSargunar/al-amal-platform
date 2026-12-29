import { createHmac } from 'crypto';

// `purpose` keeps hashes made for one use from being valid for another.
export const keyedHash = (purpose, value) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return createHmac('sha256', process.env.JWT_SECRET)
    .update(`${purpose}:${value}`)
    .digest('hex');
};
