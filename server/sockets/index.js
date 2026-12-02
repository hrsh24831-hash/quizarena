// Socket.io setup: applies auth middleware and registers event handlers per connection

const socketAuth = require("./socketAuth");
const registerSessionHandlers = require("./sessionHandlers");
const registerQuizHandlers = require("./quizHandlers");

const setupSockets = (io) => {
  // Require valid JWT authentication before allowing any socket connection
  io.use(socketAuth);

  io.on("connection", (socket) => {
    console.log(`socket connected: ${socket.user.name}`);

    // Register lobby and live quiz event handlers
    registerSessionHandlers(io, socket);
    registerQuizHandlers(io, socket);

    // Do not end the quiz or remove players on disconnect so users can reconnect
    socket.on("disconnect", () => {
      console.log("socket disconnected");
    });
  });
};

module.exports = setupSockets;
