const express = require('express');
const router = express.Router();

// Import controller methods (we will create these next)
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', register);

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', login);

// @route   GET /api/auth/me
// @desc    Get logged in user's details
// @access  Private
router.get('/me', protect, getMe);

module.exports = router; 