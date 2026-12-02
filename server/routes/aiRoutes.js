// Express routes for AI question generation with teacher-only auth and rate limiting

const express = require("express");
const rateLimit = require("express-rate-limit");
const { generateQuizQuestions } = require("../controllers/aiController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Limit each teacher to 10 AI generation requests per 10 minutes
const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user._id.toString(),
  message: {
    message: "Too many AI generation requests. Please wait a few minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  "/generate-questions",
  protect,
  authorizeRoles("teacher"),
  aiRateLimiter,
  generateQuizQuestions
);

module.exports = router;
