// Main entry point for the QuizArena Express + Socket.io server

const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const quizRoutes = require("./routes/quizRoutes");
const aiRoutes = require("./routes/aiRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const resultRoutes = require("./routes/resultRoutes");
const setupSockets = require("./sockets");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// Load environment variables from the .env file into process.env
dotenv.config();

// Fail fast at startup if required environment variables are missing
const requiredEnvVars = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
if (missingEnvVars.length > 0) {
  console.error(
    `Missing required environment variables: ${missingEnvVars.join(", ")}`
  );
  process.exit(1);
}

// Normalize CLIENT_URL to a single origin with no trailing slash
const clientOrigin = process.env.CLIENT_URL.replace(/\/+$/, "");

// Create the Express application and wrap it in an HTTP server
const app = express();
const server = http.createServer(app);

// Trust the first proxy (needed for accurate rate-limiting behind Render/Railway/Vercel)
app.set("trust proxy", 1);

// Set secure HTTP headers
app.use(helmet());

// Enable Cross-Origin Resource Sharing for the configured client origin
app.use(
  cors({
    origin: clientOrigin,
  })
);

// Parse incoming JSON request bodies with a 100kb size limit
app.use(express.json({ limit: "100kb" }));

// Attach Socket.io to the HTTP server using the same allowed client origin
const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    methods: ["GET", "POST"],
  },
});

// Initialize Socket.io authentication and event handlers
setupSockets(io);

// Connect to MongoDB
connectDB();

// Health check route to verify the server is running and wake up free-tier hosting
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "QuizArena server is running",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Quiz CRUD routes (teacher only)
app.use("/api/quizzes", quizRoutes);

// AI question generation routes (teacher only)
app.use("/api/ai", aiRoutes);

// Session and room-joining routes
app.use("/api/sessions", sessionRoutes);

// Results and analytics routes
app.use("/api/results", resultRoutes);

// Central 404 and error handling middleware
app.use(notFound);
app.use(errorHandler);

// Read the port from .env, or fall back to 5000 if not set
const PORT = process.env.PORT || 5000;

// Start listening using the HTTP server (required for Socket.io)
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
