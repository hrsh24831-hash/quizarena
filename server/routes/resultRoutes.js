// Express routes for teacher session reports/history and student past results

const express = require("express");
const {
  getTeacherHistory,
  getTeacherReport,
  getStudentResults,
} = require("../controllers/resultController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Teacher-only history and session report routes
router.get(
  "/teacher/history",
  protect,
  authorizeRoles("teacher"),
  getTeacherHistory
);
router.get(
  "/teacher/:sessionId",
  protect,
  authorizeRoles("teacher"),
  getTeacherReport
);

// Student-only personal results route
router.get(
  "/student/my-results",
  protect,
  authorizeRoles("student"),
  getStudentResults
);

module.exports = router;
