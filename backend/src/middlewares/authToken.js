import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

// The JWT only proves who the caller is. Role, status and profile are read from
// the database: the token is issued before a new user picks a role, and stays
// valid for 7 days, so the copies inside it can be out of date.
export const authenticateToken = async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ error: 'Access denied, token missing!' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: {
      id: true,
      username: true,
      role: true,
      status: true,
      organization: { select: { id: true, approval: true } },
      donor: { select: { id: true } },
    },
  });

  if (!user) return res.status(401).json({ error: 'Invalid token' });
  if (user.status === 'SUSPENDED') {
    return res.status(403).json({ error: 'Account suspended' });
  }

  req.user = user;
  next();
};
