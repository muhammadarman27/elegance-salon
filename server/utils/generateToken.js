const jwt = require("jsonwebtoken");

const COOKIE_NAME = "token";

/** Signs a JWT containing only the user id (role is re-read from DB on each request). */
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });

/**
 * Stores the JWT in an httpOnly cookie, so JavaScript (and therefore XSS)
 * can never read it. Frontend must use axios `withCredentials: true`.
 */
const sendTokenCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000, // 1 day - keep in sync with JWT_EXPIRES_IN
  });
};

const clearTokenCookie = (res) =>
  res.cookie(COOKIE_NAME, "", { httpOnly: true, expires: new Date(0) });

module.exports = { COOKIE_NAME, signToken, sendTokenCookie, clearTokenCookie };
