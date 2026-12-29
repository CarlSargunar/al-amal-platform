// The browser reaches the API through the frontend's own domain, so the cookie is
// first-party. Lax means other websites can't send requests with it.
const options = () => ({
  httpOnly: true,
  path: '/',
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
});

export const setAuthCookie = (res, token) =>
  res.cookie('token', token, { ...options(), maxAge: 7 * 24 * 60 * 60 * 1000 });

export const clearAuthCookie = (res) => res.clearCookie('token', options());
