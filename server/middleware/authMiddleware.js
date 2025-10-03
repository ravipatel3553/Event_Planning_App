const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
exports.protect = async (req, res, next) => {
  let token;

  // Check for token in Authorization header (Bearer <token>)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Set token from Bearer token in header
    token = req.headers.authorization.split(' ')[1];
  }
  // Else if check for token in cookies (optional, depending on client implementation)
  // else if (req.cookies.token) {
  //   token = req.cookies.token;
  // }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route (No token)' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user by ID from token payload and attach to request
    // Exclude password from the user object attached to req
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
        // Handle case where user associated with token doesn't exist anymore
        return res.status(401).json({ success: false, message: 'Not authorized to access this route (User not found)' });
    }

    next(); // Proceed to the next middleware/route handler
  } catch (err) {
    console.error('Token verification error:', err.message);
    // Handle specific JWT errors like expired token
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ success: false, message: 'Not authorized to access this route (Invalid token)' });
    } else if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Not authorized to access this route (Token expired)' });
    }
    // General server error for other issues
    return res.status(500).json({ success: false, message: 'Server Error during token verification' });
  }
};

// Grant access to specific roles (Example - not used yet)
// exports.authorize = (...roles) => {
//   return (req, res, next) => {
//     if (!roles.includes(req.user.role)) {
//       return res.status(403).json({
//         success: false,
//         message: `User role ${req.user.role} is not authorized to access this route`
//       });
//     }
//     next();
//   };
// }; 