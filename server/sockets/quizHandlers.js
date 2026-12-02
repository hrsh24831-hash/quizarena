// Socket.io event handlers for running a live quiz (start, next question, answers, end)

const Session = require("../models/Session");
const {
  createGameState,
  getGameState,
  deleteGameState,
} = require("./gameState");

const GRACE_SECONDS = 1.5;

// Build a ranked leaderboard array ({ name, score }) sorted highest score first
const buildLeaderboard = (players, limit = null) => {
  const sorted = [...players]
    .sort((a, b) => b.score - a.score)
    .map((player) => ({
      name: player.name,
      score: player.score,
    }));

  if (limit !== null) {
    return sorted.slice(0, limit);
  }
  return sorted;
};

// End the active question (called by the timer or early when all players answer)
const endQuestion = async (io, roomCode) => {
  try {
    const state = getGameState(roomCode);
    if (!state || !state.questionActive) {
      return;
    }

    // Clear the automatic timer and mark the question inactive
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    state.questionActive = false;

    const session = await Session.findOne({ roomCode }).populate("quiz");
    if (!session || !session.quiz) {
      io.to(roomCode).emit("session-error", {
        message: "Could not load session results",
      });
      return;
    }

    const index = state.currentQuestionIndex;
    const question = session.quiz.questions[index];
    if (!question) {
      return;
    }

    // Count how many students picked each option (0..3) for this question
    const optionCounts = [0, 0, 0, 0];
    for (const ans of session.answers) {
      if (ans.questionIndex === index && ans.selectedIndex >= 0 && ans.selectedIndex <= 3) {
        optionCounts[ans.selectedIndex] += 1;
      }
    }

    const leaderboard = buildLeaderboard(session.players, 5);

    io.to(roomCode).emit("question-ended", {
      index,
      correctIndex: question.correctIndex,
      optionCounts,
      leaderboard,
    });
  } catch (error) {
    io.to(roomCode).emit("session-error", {
      message: "Error ending the current question",
    });
  }
};

// End the entire quiz after the last question and broadcast the final leaderboard
const finishQuiz = async (io, roomCode, session) => {
  session.status = "ended";
  await session.save();

  deleteGameState(roomCode);

  const leaderboard = buildLeaderboard(session.players);

  io.to(roomCode).emit("quiz-ended", {
    leaderboard,
  });
};

const registerQuizHandlers = (io, socket) => {
  // Teacher starts the quiz from the waiting lobby
  socket.on("start-quiz", async ({ roomCode } = {}) => {
    try {
      if (socket.user.role !== "teacher") {
        socket.emit("session-error", {
          message: "Only teachers can start a quiz",
        });
        return;
      }

      const code = (roomCode || "").toUpperCase().trim();
      if (!code) {
        socket.emit("session-error", { message: "Room code is required" });
        return;
      }

      const session = await Session.findOne({ roomCode: code });
      if (!session) {
        socket.emit("session-error", { message: "Session not found" });
        return;
      }

      // Verify the teacher owns this session
      if (session.teacher.toString() !== socket.user._id.toString()) {
        socket.emit("session-error", {
          message: "You do not have permission to start this session",
        });
        return;
      }

      // Session must be in waiting state and have at least 1 student
      if (session.status !== "waiting") {
        socket.emit("session-error", {
          message: "Quiz has already started or ended",
        });
        return;
      }

      if (session.players.length < 1) {
        socket.emit("session-error", {
          message: "At least 1 student must join before starting",
        });
        return;
      }

      session.status = "live";
      await session.save();

      createGameState(code);

      io.to(code).emit("quiz-started");
    } catch (error) {
      socket.emit("session-error", {
        message: "Could not start the quiz",
      });
    }
  });

  // Teacher advances to the next question (or finishes the quiz after the last one)
  socket.on("next-question", async ({ roomCode } = {}) => {
    try {
      if (socket.user.role !== "teacher") {
        socket.emit("session-error", {
          message: "Only teachers can advance questions",
        });
        return;
      }

      const code = (roomCode || "").toUpperCase().trim();
      if (!code) {
        socket.emit("session-error", { message: "Room code is required" });
        return;
      }

      const session = await Session.findOne({ roomCode: code }).populate("quiz");
      if (!session || !session.quiz) {
        socket.emit("session-error", { message: "Session not found" });
        return;
      }

      if (session.teacher.toString() !== socket.user._id.toString()) {
        socket.emit("session-error", {
          message: "You do not have permission to control this session",
        });
        return;
      }

      if (session.status !== "live") {
        socket.emit("session-error", {
          message: "Session is not currently live",
        });
        return;
      }

      // Ensure game state exists (recover index from DB if needed)
      let state = getGameState(code);
      if (!state) {
        state = createGameState(code);
        state.currentQuestionIndex = session.currentQuestionIndex;
      }

      // Do not allow advancing while a question is still active
      if (state.questionActive) {
        socket.emit("session-error", {
          message: "Wait for the current question to finish first",
        });
        return;
      }

      const nextIndex = state.currentQuestionIndex + 1;
      const questions = session.quiz.questions;

      // If there are no more questions, end the quiz
      if (nextIndex >= questions.length) {
        await finishQuiz(io, code, session);
        return;
      }

      const question = questions[nextIndex];

      // Save current question index in the database
      session.currentQuestionIndex = nextIndex;
      await session.save();

      // Update in-memory game state for the active question
      state.currentQuestionIndex = nextIndex;
      state.questionActive = true;
      state.questionStartedAt = Date.now();
      state.timeLimit = question.timeLimit;
      state.answeredStudentIds = new Set();

      // Automatically end the question when timeLimit expires
      state.timerId = setTimeout(() => {
        endQuestion(io, code);
      }, question.timeLimit * 1000);

      // Broadcast the question without correctIndex
      io.to(code).emit("question", {
        index: nextIndex,
        total: questions.length,
        questionText: question.questionText,
        options: question.options,
        timeLimit: question.timeLimit,
      });
    } catch (error) {
      socket.emit("session-error", {
        message: "Could not load the next question",
      });
    }
  });

  // Student submits an answer for the active question
  socket.on(
    "submit-answer",
    async ({ roomCode, questionIndex, selectedIndex } = {}) => {
      try {
        if (socket.user.role !== "student") {
          socket.emit("session-error", {
            message: "Only students can submit answers",
          });
          return;
        }

        const code = (roomCode || "").toUpperCase().trim();
        if (!code) {
          socket.emit("session-error", { message: "Room code is required" });
          return;
        }

        // Validate selectedIndex is an integer from 0 to 3
        if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3) {
          socket.emit("session-error", {
            message: "Selected option must be between 0 and 3",
          });
          return;
        }

        const session = await Session.findOne({ roomCode: code }).populate("quiz");
        if (!session || !session.quiz) {
          socket.emit("session-error", { message: "Session not found" });
          return;
        }

        if (session.status !== "live") {
          socket.emit("session-error", {
            message: "This quiz is not currently live",
          });
          return;
        }

        // Verify the student is a player in this session
        const studentId = socket.user._id.toString();
        const isPlayer = session.players.some(
          (player) => player.student.toString() === studentId
        );
        if (!isPlayer) {
          socket.emit("session-error", {
            message: "You are not a player in this session",
          });
          return;
        }

        // Verify a question is active and matches questionIndex
        const state = getGameState(code);
        if (!state || !state.questionActive) {
          socket.emit("session-error", {
            message: "No question is currently active",
          });
          return;
        }

        if (questionIndex !== state.currentQuestionIndex) {
          socket.emit("session-error", {
            message: "This question is no longer active",
          });
          return;
        }

        // Prevent duplicate submissions from the same student
        if (state.answeredStudentIds.has(studentId)) {
          socket.emit("session-error", {
            message: "You have already answered this question",
          });
          return;
        }

        // Calculate elapsed time on the server and enforce timeLimit + 1.5s grace
        const elapsedSeconds = (Date.now() - state.questionStartedAt) / 1000;
        if (elapsedSeconds > state.timeLimit + GRACE_SECONDS) {
          socket.emit("session-error", {
            message: "Time is up for this question",
          });
          return;
        }

        // Record student as having answered before database write to prevent races
        state.answeredStudentIds.add(studentId);

        const timeTaken = Number(
          Math.min(state.timeLimit, Math.max(0, elapsedSeconds)).toFixed(2)
        );
        const remainingTime = Math.max(0, state.timeLimit - elapsedSeconds);

        const currentQuestion = session.quiz.questions[questionIndex];
        const isCorrect = selectedIndex === currentQuestion.correctIndex;
        const points = isCorrect
          ? 100 + Math.round((100 * remainingTime) / state.timeLimit)
          : 0;

        // Atomically increment the student's score and record their answer
        await Session.findOneAndUpdate(
          {
            roomCode: code,
            "players.student": socket.user._id,
          },
          {
            $inc: { "players.$.score": points },
            $push: {
              answers: {
                student: socket.user._id,
                questionIndex,
                selectedIndex,
                isCorrect,
                points,
                timeTaken,
              },
            },
          }
        );

        // Confirm receipt to this student only (without revealing correctness)
        socket.emit("answer-received", { questionIndex });

        // Broadcast answer progress to everyone in the room
        io.to(code).emit("answers-update", {
          answered: state.answeredStudentIds.size,
          totalPlayers: session.players.length,
        });

        // End the question early if every player has answered
        if (state.answeredStudentIds.size >= session.players.length) {
          await endQuestion(io, code);
        }
      } catch (error) {
        socket.emit("session-error", {
          message: "Could not submit your answer",
        });
      }
    }
  );
};

module.exports = registerQuizHandlers;
