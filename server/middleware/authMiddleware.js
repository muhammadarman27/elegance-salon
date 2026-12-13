const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { COOKIE_NAME } = require("../utils/generateToken");

/**
 * protect - Authentication guard.
 * 1. Reads JWT from the httpOnly cookie (or `Authorization: Bearer <token>` for Postman/mobile).
 * 2. Verifies it and loads the user fresh from the DB, so deactivated users
 *    or role changes take effect immediately.
 * 3. Attaches the user to `req.user`.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.[COOKIE_NAME]) {
    token = req.cookies[COOKIE_NAME];
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("Not authorized, token invalid or expired");
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    res.status(401);
    throw new Error("Not authorized, account not found or deactivated");
  }

  req.user = user;
  next();
});

module.exports = { protect };
