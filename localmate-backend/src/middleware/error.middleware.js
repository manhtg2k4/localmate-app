const errorMiddleware = (err, req, res, next) => {
  console.error('Error:', err);

  // multer: wrong file type / file too large
  if (err.message === 'Only image files allowed' || err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB)'
      : err.name === 'MulterError' ? 'Too many files or unexpected file field'
      : err.message;
    return res.status(400).json({ success: false, message });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, message: 'Validation error', errors });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
};

module.exports = errorMiddleware;
