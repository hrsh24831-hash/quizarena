// In-memory store for active live quiz state, keyed by roomCode.
// Note: Because this state lives in memory, it is lost if the server restarts.

const gameStates = new Map();

// Create and store a fresh game state entry for a room
const createGameState = (roomCode) => {
  const state = {
    currentQuestionIndex: -1,
    questionActive: false,
    questionStartedAt: null,
    timeLimit: 0,
    answeredStudentIds: new Set(),
    timerId: null,
  };

  gameStates.set(roomCode, state);
  return state;
};

// Get the game state for a room (returns undefined if not found)
const getGameState = (roomCode) => {
  return gameStates.get(roomCode);
};

// Clear any active timer and remove the room's game state
const deleteGameState = (roomCode) => {
  const state = gameStates.get(roomCode);
  if (state && state.timerId) {
    clearTimeout(state.timerId);
    state.timerId = null;
  }
  gameStates.delete(roomCode);
};

module.exports = {
  createGameState,
  getGameState,
  deleteGameState,
};
