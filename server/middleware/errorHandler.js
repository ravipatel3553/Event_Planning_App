// Basic Error Handler Middleware
// Catches errors passed via next(err) and formats a JSON response

const errorHandler = (err, req, res, next) => {
    // Log the error for debugging (consider using a more robust logger)
    console.error('\x1b[31m%s\x1b[0m', '------ ERROR ------'); // Red color
    console.error(err.stack || err);
    console.error('-------------------');

    // Default error response
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Server Error';

    // Mongoose Bad ObjectId (CastError)
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        message = `Resource not found with id of ${err.value}`; // More specific message
        statusCode = 404;
    }

    // Mongoose Duplicate Key (code 11000)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        message = `Duplicate field value entered for '${field}'. Please use another value.`;
        statusCode = 400;
    }

    // Mongoose Validation Error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map(val => val.message);
        message = messages.join(', '); // Join validation messages
        statusCode = 400;
    }

    // Handle JsonWebTokenError
    if (err.name === 'JsonWebTokenError') {
        message = 'Not authorized, token failed';
        statusCode = 401;
    }

     // Handle TokenExpiredError
    if (err.name === 'TokenExpiredError') {
        message = 'Not authorized, token expired';
        statusCode = 401;
    }

    res.status(statusCode).json({
        success: false,
        error: message,
    });
};

module.exports = errorHandler; 