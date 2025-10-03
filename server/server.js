const path = require('path'); // Import path module
require('dotenv').config({ path: path.resolve(__dirname, '.env') }); // Explicitly load .env from server directory
const express = require('express');
const cors = require('cors');
const helmet = require('helmet'); // Security headers
const hpp = require('hpp'); // Prevent HTTP Parameter Pollution
const rateLimit = require('express-rate-limit'); // Import rate limiter
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler'); // Import error handler

// Connect to Database
connectDB();

const app = express();

// --- Core Middleware ---
app.use(cors()); // Enable CORS (configure origins in production)
app.use(helmet()); // Apply security headers
app.use(express.json()); // Body parser for JSON
app.use(hpp()); // Prevent parameter pollution

// --- Rate Limiting ---
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 10 minutes'
});
app.use('/api', limiter); // Apply limiter to all API routes

// --- Routes ---
// Define a simple route
app.get('/', (req, res) => res.send('API Running'));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', require('./routes/events')); // Add event routes
// app.use('/api/users', require('./routes/users')); // Keep this commented for now

// --- Error Handler Middleware (must be last) ---
app.use(errorHandler);

const PORT = process.env.PORT || 5000; // Use port from .env or default to 5000

const server = app.listen(PORT, () => console.log(`Server started on port ${PORT} in ${process.env.NODE_ENV} mode`));

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.error(`Unhandled Rejection: ${err.message}`);
    // Close server & exit process
    server.close(() => process.exit(1));
}); 