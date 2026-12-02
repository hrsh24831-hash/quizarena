// Controller functions for teacher quiz CRUD operations

const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");

// Validate and clean quiz payload shared by createQuiz and updateQuiz
const validateQuizInput = (body) => {
  const { title, description, questions } = body;

  if (!title || typeof title !== "string" || title.trim() === "") {
    return { error: "Quiz title is required" };
  }

  if (!Array.isArray(questions) || questions.length < 1) {
    return { error: "A quiz must have at least 1 question" };
  }

  const cleanedQuestions = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const questionNumber = i + 1;

    if (!q.questionText || typeof q.questionText !== "string" || q.questionText.trim() === "") {
      return { error: `Question ${questionNumber} must have question text` };
    }

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      return { error: `Question ${questionNumber} must have exactly 4 options` };
    }

    const trimmedOptions = q.options.map((opt) =>
      typeof opt === "string" ? opt.trim() : ""
    );

    if (trimmedOptions.some((opt) => opt === "")) {
      return { error: `Question ${questionNumber} must have 4 non-empty options` };
    }

    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      return { error: `Question ${questionNumber} must have a valid correct option (0 to 3)` };
    }

    const timeLimit = q.timeLimit !== undefined ? Number(q.timeLimit) : 20;
    if (Number.isNaN(timeLimit) || timeLimit < 5 || timeLimit > 120) {
      return { error: `Question ${questionNumber} time limit must be between 5 and 120 seconds` };
    }

    cleanedQuestions.push({
      questionText: q.questionText.trim(),
      options: trimmedOptions,
      correctIndex,
      timeLimit,
    });
  }

  return {
    data: {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      questions: cleanedQuestions,
    },
  };
};

// Find a quiz by ID and verify it exists and belongs to the logged-in teacher
const findOwnedQuiz = async (quizId, teacherId, res) => {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    res.status(400).json({ message: "Invalid quiz ID" });
    return null;
  }

  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    res.status(404).json({ message: "Quiz not found" });
    return null;
  }

  if (quiz.teacher.toString() !== teacherId.toString()) {
    res.status(403).json({
      message: "You do not have permission to access this quiz",
    });
    return null;
  }

  return quiz;
};

// @desc    Create a new quiz
// @route   POST /api/quizzes
const createQuiz = async (req, res, next) => {
  try {
    const { error, data } = validateQuizInput(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const quiz = await Quiz.create({
      ...data,
      teacher: req.user._id,
    });

    return res.status(201).json({ quiz });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all quizzes created by the logged-in teacher (newest first)
// @route   GET /api/quizzes
const getMyQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ teacher: req.user._id }).sort({
      createdAt: -1,
    });

    // Return summary fields only (not the full questions array)
    const quizList = quizzes.map((quiz) => ({
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      questionCount: quiz.questions.length,
      createdAt: quiz.createdAt,
    }));

    return res.status(200).json({ quizzes: quizList });
  } catch (err) {
    next(err);
  }
};

// @desc    Get a single quiz by ID (owner only)
// @route   GET /api/quizzes/:id
const getQuizById = async (req, res, next) => {
  try {
    const quiz = await findOwnedQuiz(req.params.id, req.user._id, res);
    if (!quiz) {
      return;
    }

    return res.status(200).json({ quiz });
  } catch (err) {
    next(err);
  }
};

// @desc    Update an existing quiz (owner only)
// @route   PUT /api/quizzes/:id
const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await findOwnedQuiz(req.params.id, req.user._id, res);
    if (!quiz) {
      return;
    }

    const { error, data } = validateQuizInput(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    quiz.title = data.title;
    quiz.description = data.description;
    quiz.questions = data.questions;

    const updatedQuiz = await quiz.save();

    return res.status(200).json({ quiz: updatedQuiz });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a quiz (owner only)
// @route   DELETE /api/quizzes/:id
const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await findOwnedQuiz(req.params.id, req.user._id, res);
    if (!quiz) {
      return;
    }

    await quiz.deleteOne();

    return res.status(200).json({ message: "Quiz deleted successfully" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createQuiz,
  getMyQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
};
