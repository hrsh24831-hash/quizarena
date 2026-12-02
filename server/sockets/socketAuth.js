// Socket.io authentication middleware that verifies the JWT from handshake.auth.token

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication token is missing"));
    }

    // Verify the token using the same JWT_SECRET as REST routes
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Load the user from MongoDB and attach it to the socket
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new Error("User not found"));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error("Invalid authentication token"));
  }
};

module.exports = socketAuth;
