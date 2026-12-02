// Controller for AI-powered quiz question generation

const { generateQuestions } = require("../services/aiService");

const ALLOWED_DIFFICULTIES = ["easy", "medium", "hard"];

// @desc    Generate multiple-choice questions with AI (not saved to DB)
// @route   POST /api/ai/generate-questions
const generateQuizQuestions = async (req, res, next) => {
  try {
    const { topic, count, difficulty } = req.body;

    // Validate topic
    if (!topic || typeof topic !== "string" || topic.trim() === "") {
      return res.status(400).json({ message: "Topic is required" });
    }

    const trimmedTopic = topic.trim();
    if (trimmedTopic.length > 200) {
      return res.status(400).json({
        message: "Topic must be 200 characters or fewer",
      });
    }

    // Validate question count (1 to 10)
    const parsedCount = Number(count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 10) {
      return res.status(400).json({
        message: "Count must be a whole number between 1 and 10",
      });
    }

    // Validate difficulty
    if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        message: 'Difficulty must be one of "easy", "medium", or "hard"',
      });
    }

    const questions = await generateQuestions({
      topic: trimmedTopic,
      count: parsedCount,
      difficulty,
    });

    return res.status(200).json({ questions });
  } catch (error) {
    next(error);
  }
};

module.exports = { generateQuizQuestions };
