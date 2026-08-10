/**
 * Production auth chain for protected API routes.
 * Order is intentional (#596): authenticate must populate req.user
 * before user-registration can provision or update lastLogin.
 */
const authenticate = require('./authenticate');
const enrichRoles = require('./enrich-roles');
const userRegistration = require('./user-registration');

module.exports = [authenticate, enrichRoles, userRegistration];
