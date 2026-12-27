import { authenticateToken } from './authToken.js';

const forbidden = (res) => res.status(403).json({ error: 'Forbidden' });

const hasRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : forbidden(res);

// Role only. Use while the user has no profile yet (the onboarding forms).
export const requireRole = (role) => [authenticateToken, hasRole(role)];

// Role plus a completed organization profile: req.user.organization is set.
export const requireOrganization = [
  ...requireRole('ORGANIZATION'),
  (req, res, next) => (req.user.organization ? next() : forbidden(res)),
];

// Role plus a completed donor profile: req.user.donor is set.
export const requireDonor = [
  ...requireRole('DONOR'),
  (req, res, next) => (req.user.donor ? next() : forbidden(res)),
];

// The organization id in the URL must be the caller's own.
export const requireOwnOrganization = (param) => [
  ...requireOrganization,
  (req, res, next) =>
    Number(req.params[param]) === req.user.organization.id
      ? next()
      : forbidden(res),
];

// The user id in the URL must be the caller's own.
export const requireSelf = (param) => [
  authenticateToken,
  (req, res, next) =>
    Number(req.params[param]) === req.user.id ? next() : forbidden(res),
];
