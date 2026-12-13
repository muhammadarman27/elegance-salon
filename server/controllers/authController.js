const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, sendTokenCookie, clearTokenCookie } = require('../utils/generateToken');

/** POST /api/auth/login (public)
 *  Sets an httpOnly cookie AND returns the token so the SPA can also send it as a Bearer header. */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  // Same message for both failures -> prevents user enumeration
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }
  if (!user.isActive) {
    res.status(403);
    throw new Error('Your account has been deactivated. Contact the administrator.');
  }

  user.lastLogin = new Date();
  await user.save({ validateModifiedOnly: true });

  const token = signToken(user._id);
  sendTokenCookie(res, token);
  res.json({ success: true, user, token });
});

/** POST /api/auth/logout (public, idempotent) */
const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

/** GET /api/auth/me (protected) - restores the session on page refresh */
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

/** POST /api/auth/register (ADMIN only) - creates staff accounts. There is no public sign-up. */
const registerStaff = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, commissionRate, workingHours, hireDate } = req.body;
  if (await User.exists({ email: email?.toLowerCase() })) {
    res.status(409);
    throw new Error('A user with this email already exists');
  }
  const user = await User.create({ name, email, password, role, phone, commissionRate, workingHours, hireDate });
  res.status(201).json({ success: true, user });
});

module.exports = { login, logout, getMe, registerStaff };
