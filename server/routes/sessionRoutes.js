// Express routes for quiz sessions and room joining

const express = require("express");
const {
  createSession,
  getSessionByCode,
  joinSession,
  getLobby,
} = require("../controllers/sessionController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Teacher creates a new session for a quiz
router.post("/", protect, authorizeRoles("teacher"), createSession);

// Any logged-in user can check basic session status by room code
router.get("/code/:roomCode", protect, getSessionByCode);

// Student joins a waiting session with a room code
router.post("/join", protect, authorizeRoles("student"), joinSession);

// Teacher views the lobby and joined players for their session
router.get("/:id/lobby", protect, authorizeRoles("teacher"), getLobby);

module.exports = router;
