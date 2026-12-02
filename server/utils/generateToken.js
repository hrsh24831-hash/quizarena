// Helper to sign a JSON Web Token for an authenticated user

const jwt = require("jsonwebtoken");

// Creates a JWT containing the user's id and role
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

module.exports = generateToken;
