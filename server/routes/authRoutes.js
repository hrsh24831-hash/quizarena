// Express routes for user authentication with rate limiting on login and register

const express = require("express");
const rateLimit = require("express-rate-limit");
const { register, login, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Limit login and registration attempts to 20 requests per 15 minutes per IP
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    message: "Too many authentication attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public authentication routes
router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);

// Protected route to get the current user's profile
router.get("/me", protect, getMe);

module.exports = router;
