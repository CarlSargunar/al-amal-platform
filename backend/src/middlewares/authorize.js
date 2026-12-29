import { authenticateToken } from './authToken.js';

const forbidden = (res) => res.status(403).json({ error: 'Forbidden' });

const hasRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : forbidden(res);

// Role only. Use while the user has no profile yet (the onboarding forms).
export const requireRole = (role) => [authenticateToken, hasRole(role)];

// Role plus a completed organization profile: req.user.organization is set.
// Pending and rejected organizations pass, so use this only for their own profile.
const requireOrganizationProfile = [
  ...requireRole('ORGANIZATION'),
  (req, res, next) => (req.user.organization ? next() : forbidden(res)),
];

const approved = (req, res, next) =>
  req.user.organization.approval === 'APPROVED'
    ? next()
    : res.status(403).json({ error: 'Forbidden', code: 'ORGANIZATION_NOT_APPROVED' });

// An organization that an admin has approved. Required for anything involving
// patients, stock or campaigns.
export const requireOrganization = [...requireOrganizationProfile, approved];

// Role plus a completed donor profile: req.user.donor is set.
export const requireDonor = [
  ...requireRole('DONOR'),
  (req, res, next) => (req.user.donor ? next() : forbidden(res)),
];

const ownOrganization = (param) => (req, res, next) =>
  Number(req.params[param]) === req.user.organization.id
    ? next()
    : forbidden(res);

// The organization id in the URL must be the caller's own, and approved.
export const requireOwnOrganization = (param) => [
  ...requireOrganizationProfile,
  ownOrganization(param),
  approved,
];

// The caller's own organization profile, also while it waits for approval.
export const requireOwnOrganizationProfile = (param) => [
  ...requireOrganizationProfile,
  ownOrganization(param),
];

// The user id in the URL must be the caller's own.
export const requireSelf = (param) => [
  authenticateToken,
  (req, res, next) =>
    Number(req.params[param]) === req.user.id ? next() : forbidden(res),
];
