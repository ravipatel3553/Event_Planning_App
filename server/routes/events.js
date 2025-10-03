const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { checkEventOwnership } = require('../middleware/eventAuthMiddleware'); // Import ownership check

// Event Controllers
const {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');

// Guest Controllers
const {
    addGuest,
    getGuests,
    updateGuest,
    deleteGuest
} = require('../controllers/guestController');

// Import Routers
const budgetRouter = require('./budget'); // Import budget router
const invitationRouter = require('./invitations'); // Import invitation router

// --- Middleware Application Order --- 
// 1. Protect all routes (ensure user is logged in)
router.use(protect);

// 2. Apply event ownership check ONLY to routes with :eventId param
//    This middleware adds req.event for subsequent handlers.
//    Note: Budget, Invitation, and Guest routes handle ownership internally or via their parent route setup.
router.route('/:eventId')
    .all(checkEventOwnership) // Apply to all methods for this path
    .get(getEventById)
    .put(updateEvent)
    .delete(deleteEvent);

// === Event Routes ===
router.route('/').get(getEvents).post(createEvent);
// Specific event routes handled above with .all(checkEventOwnership)

// === Mount Nested Routers ===
// These routers will receive :eventId via mergeParams and should perform their own checks or use the middleware
router.use('/:eventId/budget', budgetRouter); // budget routes need checkEventOwnership
router.use('/:eventId/invitations', invitationRouter); // invitation routes need checkEventOwnership
router.use('/:eventId/guests', 
    checkEventOwnership, // Apply ownership check before guest-specific routes
    (req, res, next) => {
        // Define guest routes inline or use a separate router
        const guestRouter = express.Router({ mergeParams: true });
        guestRouter.route('/').post(addGuest).get(getGuests);
        guestRouter.route('/:guestId').put(updateGuest).delete(deleteGuest);
        guestRouter(req, res, next); // Invoke the mini-router
    }
);

module.exports = router; 