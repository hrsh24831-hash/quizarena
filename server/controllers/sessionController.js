// Controller functions for creating, inspecting, and joining quiz sessions

const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Session = require("../models/Session");
const generateRoomCode = require("../utils/generateRoomCode");

const MAX_CODE_ATTEMPTS = 5;

// @desc    Create a new waiting session for a teacher's quiz
// @route   POST /api/sessions
const createSession = async (req, res, next) => {
  try {
    const { quizId } = req.body;

    if (!quizId || !mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({ message: "Valid quizId is required" });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    if (quiz.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You do not have permission to start a session for this quiz",
      });
    }

    // Generate a unique 6-character room code (retry up to 5 times on collision)
    let roomCode = "";
    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt++) {
      const candidate = generateRoomCode();
      const existing = await Session.findOne({ roomCode: candidate });
      if (!existing) {
        roomCode = candidate;
        break;
      }
    }

    if (!roomCode) {
      return res.status(500).json({
        message: "Could not generate a unique room code. Please try again.",
      });
    }

    const session = await Session.create({
      quiz: quiz._id,
      teacher: req.user._id,
      roomCode,
    });

    return res.status(201).json({ session });
  } catch (error) {
    next(error);
  }
};

// @desc    Get basic session info by room code (never returns questions/answers)
// @route   GET /api/sessions/code/:roomCode
const getSessionByCode = async (req, res, next) => {
  try {
    const code = (req.params.roomCode || "").toUpperCase().trim();

    if (!code) {
      return res.status(400).json({ message: "Room code is required" });
    }

    const session = await Session.findOne({ roomCode: code }).populate(
      "quiz",
      "title"
    );

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    return res.status(200).json({
      roomCode: session.roomCode,
      status: session.status,
      quizTitle: session.quiz ? session.quiz.title : "",
      playerCount: session.players.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Join a waiting session as a student (atomic, idempotent)
// @route   POST /api/sessions/join
const joinSession = async (req, res, next) => {
  try {
    const { roomCode } = req.body;

    if (!roomCode || typeof roomCode !== "string" || roomCode.trim() === "") {
      return res.status(400).json({ message: "Room code is required" });
    }

    const code = roomCode.toUpperCase().trim();

    // Atomically add the student only if the session is waiting and they are not already in players
    const updatedSession = await Session.findOneAndUpdate(
      {
        roomCode: code,
        status: "waiting",
        "players.student": { $ne: req.user._id },
      },
      {
        $push: {
          players: {
            student: req.user._id,
            name: req.user.name,
            score: 0,
            joinedAt: new Date(),
          },
        },
      },
      { new: true }
    );

    if (updatedSession) {
      return res.status(200).json({
        message: "Joined session",
        roomCode: updatedSession.roomCode,
      });
    }

    // Check why the atomic update did not match: missing, not waiting, or already joined
    const existingSession = await Session.findOne({ roomCode: code });
    if (!existingSession) {
      return res.status(404).json({
        message: "Session not found. Please check the room code.",
      });
    }

    if (existingSession.status !== "waiting") {
      return res.status(400).json({
        message: "This session is no longer accepting new players",
      });
    }

    // Student is already in the players array, so return success
    return res.status(200).json({
      message: "Joined session",
      roomCode: existingSession.roomCode,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get lobby details and player list for a teacher's session
// @route   GET /api/sessions/:id/lobby
const getLobby = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(id).populate("quiz", "title");
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You do not have permission to view this lobby",
      });
    }

    return res.status(200).json({
      roomCode: session.roomCode,
      status: session.status,
      quizTitle: session.quiz ? session.quiz.title : "",
      players: session.players.map((player) => ({
        _id: player._id,
        name: player.name,
        joinedAt: player.joinedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSession,
  getSessionByCode,
  joinSession,
  getLobby,
};
