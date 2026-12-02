// Database connection helper using Mongoose

const mongoose = require("mongoose");

// Connects to MongoDB using the MONGO_URI environment variable
const connectDB = async () => {
  try {
    // Attempt to connect to the MongoDB database
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    // Log the error and stop the server if the connection fails
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
