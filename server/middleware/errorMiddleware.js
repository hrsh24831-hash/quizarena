// Central 404 not-found and error-handling middleware

// Handle requests to routes that do not exist
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Handle all errors passed via next(error)
const errorHandler = (err, req, res, next) => {
  // Use the response status code if already set, otherwise default to 500
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  const response = {
    message: err.message || "Internal server error",
  };

  // Show stack traces only in development, never in production
  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
