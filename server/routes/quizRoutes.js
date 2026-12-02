// Express routes for teacher quiz CRUD operations

const express = require("express");
const {
  createQuiz,
  getMyQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
} = require("../controllers/quizController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// All quiz routes require an authenticated teacher
router.use(protect, authorizeRoles("teacher"));

router.route("/").post(createQuiz).get(getMyQuizzes);
router.route("/:id").get(getQuizById).put(updateQuiz).delete(deleteQuiz);

module.exports = router;
