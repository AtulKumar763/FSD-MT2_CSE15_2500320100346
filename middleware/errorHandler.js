const mongoose = require('mongoose');

// 404 for unknown routes
const notFound = (req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Central error handler
const errorHandler = (err, req, res, next) => {
  // Mongoose validation errors -> 400
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  // Invalid ObjectId -> 400
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }
  // Malformed JSON body -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }
  // Duplicate key -> 400
  if (err.code === 11000) {
    return res.status(400).json({ success: false, message: 'Duplicate value', keyValue: err.keyValue });
  }

  console.error(err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.statusCode ? err.message : 'Internal server error'
  });
};

module.exports = { notFound, errorHandler };
