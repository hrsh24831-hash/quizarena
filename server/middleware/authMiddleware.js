// Authentication and role-based authorization middleware

const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Protect routes by verifying the Bearer JWT in the Authorization header
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check that the Authorization header exists and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, no token provided" });
    }

    // Extract the token after "Bearer "
    const token = authHeader.split(" ")[1];

    // Verify the token and decode the payload (id and role)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Load the user from the database and attach it to the request
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Not authorized, user not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

// Restrict access to users whose role is in the allowed list
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied: you do not have permission for this action",
      });
    }

    next();
  };
};

module.exports = { protect, authorizeRoles };
