import { clearAuthCookie } from '../utils/auth/cookie.js';

export const logoutController = (req, res) => {
  clearAuthCookie(res);
  res.status(200).json({ message: 'Logged out' });
};
