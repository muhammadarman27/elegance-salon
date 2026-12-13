const express = require("express");
const rateLimit = require("express-rate-limit");
const { login, logout, getMe, registerStaff } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { ROLES } = require("../constants");

const router = express.Router();

// Brute-force protection: 10 login attempts / 15 min / IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: "Too many login attempts, try again later" },
});

router.post("/login", loginLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.post("/register", protect, authorize(ROLES.ADMIN), registerStaff);

module.exports = router;
