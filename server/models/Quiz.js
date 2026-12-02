// Quiz Mongoose model with embedded questions and teacher reference

const mongoose = require("mongoose");

// Schema for an individual question inside a quiz
const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, "Question text is required"],
    trim: true,
  },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: function (arr) {
        return Array.isArray(arr) && arr.length === 4;
      },
      message: "Each question must have exactly 4 options",
    },
  },
  correctIndex: {
    type: Number,
    required: [true, "Correct option index is required"],
    min: [0, "Correct index must be between 0 and 3"],
    max: [3, "Correct index must be between 0 and 3"],
  },
  timeLimit: {
    type: Number,
    default: 20,
    min: [5, "Time limit must be at least 5 seconds"],
    max: [120, "Time limit cannot exceed 120 seconds"],
  },
});

// Main schema for a quiz created by a teacher
const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Teacher reference is required"],
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
  },
  {
    // Automatically add createdAt and updatedAt fields
    timestamps: true,
  }
);

// Index on teacher for fast lookup of a teacher's quizzes
quizSchema.index({ teacher: 1 });

const Quiz = mongoose.model("Quiz", quizSchema);

module.exports = Quiz;
