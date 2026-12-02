// Session Mongoose model for hosting a quiz room and tracking joined players

const mongoose = require("mongoose");

// Schema for a student who has joined the session
const playerSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  score: {
    type: Number,
    default: 0,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
});

// Schema for an individual answer submitted by a student
const answerSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  questionIndex: {
    type: Number,
    required: true,
  },
  selectedIndex: {
    type: Number,
    required: true,
  },
  isCorrect: {
    type: Boolean,
    required: true,
  },
  points: {
    type: Number,
    required: true,
  },
  timeTaken: {
    type: Number,
    required: true,
  },
});

// Main schema for a quiz session
const sessionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["waiting", "live", "ended"],
      default: "waiting",
    },
    currentQuestionIndex: {
      type: Number,
      default: -1,
    },
    players: {
      type: [playerSchema],
      default: [],
    },
    answers: {
      type: [answerSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to speed up teacher session history queries
sessionSchema.index({ teacher: 1, status: 1 });

const Session = mongoose.model("Session", sessionSchema);

module.exports = Session;
