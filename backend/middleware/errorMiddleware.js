module.exports.notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

module.exports.errorHandler = (error, req, res, next) => {
  let status = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error';

  if (error.name === 'CastError') {
    status = 404;
    message = 'Resource not found';
  }
  if (error.code === 11000) {
    status = 409;
    message = 'A record with that value already exists';
  }
  if (error.name === 'ValidationError') {
    status = 400;
  }
  if (res.headersSent) return next(error);
  res.status(status).json({ success: false, message });
};
