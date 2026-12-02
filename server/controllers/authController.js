// Controller functions for user registration, login, and profile retrieval

const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// Format user data returned to the client (never include password)
const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// @desc    Register a new user
// @route   POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Please provide name, email, password, and role",
      });
    }

    // Validate minimum password length
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    // Validate allowed roles
    if (role !== "teacher" && role !== "student") {
      return res.status(400).json({
        message: "Role must be either teacher or student",
      });
    }

    // Normalize email to match schema lowercase setting
    const normalizedEmail = email.toLowerCase().trim();

    // Check if a user with this email already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        message: "An account with this email already exists",
      });
    }

    // Create the new user (password is hashed automatically by the pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
    });

    // Generate a JWT for the newly registered user
    const token = generateToken(user._id, user.role);

    return res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Log in an existing user
// @route   POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Explicitly select the password field since it has select: false in the schema
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    // Use the same generic error message whether the email or password is wrong
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate a JWT for the logged-in user
    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the currently logged-in user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  return res.status(200).json({
    user: formatUserResponse(req.user),
  });
};

module.exports = { register, login, getMe };
