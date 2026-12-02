// Socket.io event handlers for joining and leaving quiz lobby rooms

const Session = require("../models/Session");
const { getGameState } = require("./gameState");

const registerSessionHandlers = (io, socket) => {
  // Join a Socket.io room named after the session's roomCode
  socket.on("join-room", async ({ roomCode } = {}) => {
    try {
      const code = (roomCode || "").toUpperCase().trim();
      if (!code) {
        socket.emit("session-error", { message: "Room code is required" });
        return;
      }

      const session = await Session.findOne({ roomCode: code }).populate("quiz");
      if (!session) {
        socket.emit("session-error", { message: "Session not found" });
        return;
      }

      // Teachers must own the session; students must already be in session.players
      if (socket.user.role === "teacher") {
        if (session.teacher.toString() !== socket.user._id.toString()) {
          socket.emit("session-error", {
            message: "You do not have permission to host this session",
          });
          return;
        }
      } else if (socket.user.role === "student") {
        const isJoined = session.players.some(
          (player) => player.student.toString() === socket.user._id.toString()
        );
        if (!isJoined) {
          socket.emit("session-error", {
            message: "Please join the session using the room code first",
          });
          return;
        }
      }

      // Join the Socket.io room for this roomCode
      await socket.join(session.roomCode);

      // Broadcast updated lobby info to everyone in the room
      io.to(session.roomCode).emit("lobby-update", {
        status: session.status,
        players: session.players.map((player) => ({
          name: player.name,
        })),
      });

      // If the quiz is currently live, sync the reconnecting/joining user's state
      if (session.status === "live") {
        const state = getGameState(session.roomCode);
        const syncPayload = {
          status: session.status,
        };

        if (state && state.questionActive && session.quiz) {
          const question = session.quiz.questions[state.currentQuestionIndex];
          if (question) {
            const elapsedSeconds = (Date.now() - state.questionStartedAt) / 1000;
            const remainingSeconds = Math.max(
              0,
              Math.ceil(state.timeLimit - elapsedSeconds)
            );

            syncPayload.question = {
              index: state.currentQuestionIndex,
              total: session.quiz.questions.length,
              questionText: question.questionText,
              options: question.options,
              timeLimit: question.timeLimit,
            };
            syncPayload.remainingSeconds = remainingSeconds;
            syncPayload.alreadyAnswered = state.answeredStudentIds.has(
              socket.user._id.toString()
            );
          }
        }

        socket.emit("sync-state", syncPayload);
      }
    } catch (error) {
      socket.emit("session-error", {
        message: "Could not join the session room",
      });
    }
  });

  // Leave a Socket.io room without removing the player from the database
  socket.on("leave-room", ({ roomCode } = {}) => {
    const code = (roomCode || "").toUpperCase().trim();
    if (code) {
      socket.leave(code);
    }
  });
};

module.exports = registerSessionHandlers;
