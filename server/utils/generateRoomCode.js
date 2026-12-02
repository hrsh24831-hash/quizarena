// Helper to generate a 6-character uppercase room code using Node's crypto module

const crypto = require("crypto");

// Ambiguous characters (0, O, 1, I) are excluded for readability
const ALLOWED_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

const generateRoomCode = () => {
  let code = "";

  for (let i = 0; i < CODE_LENGTH; i++) {
    const randomIndex = crypto.randomInt(0, ALLOWED_CHARS.length);
    code += ALLOWED_CHARS[randomIndex];
  }

  return code;
};

module.exports = generateRoomCode;
