/**
 * authorize(...roles) - RBAC guard. Always use AFTER `protect`.
 *
 * Usage:
 *   router.delete("/:id", protect, authorize(ROLES.ADMIN), deleteClient);
 *   router.get("/", protect, authorize(ROLES.ADMIN, ROLES.RECEPTIONIST), listClients);
 */
const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error("Not authenticated"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(new Error(`Role "${req.user.role}" is not permitted to perform this action`));
    }
    next();
  };

/**
 * ownerOrRoles - lets a user access their own resource, or any of the given roles.
 * `getOwnerId(req)` returns the id of the resource owner (e.g. req.params.id).
 */
const ownerOrRoles =
  (getOwnerId, ...roles) =>
  (req, res, next) => {
    const isOwner = String(getOwnerId(req)) === String(req.user._id);
    if (isOwner || roles.includes(req.user.role)) return next();
    res.status(403);
    next(new Error("Forbidden: you can only access your own data"));
  };

module.exports = { authorize, ownerOrRoles };
