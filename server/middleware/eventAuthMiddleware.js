const Event = require('../models/Event');

// Middleware to check if event exists and if the logged-in user owns it
exports.checkEventOwnership = async (req, res, next) => {
    try {
        const eventId = req.params.eventId; // Assumes eventId is in route parameters

        if (!mongoose.Types.ObjectId.isValid(eventId)) {
             return res.status(404).json({ success: false, message: `Invalid Event ID format` });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({ success: false, message: `Event not found with id of ${eventId}` });
        }

        // Ensure the logged-in user owns the event
        // req.user should be populated by the preceding 'protect' middleware
        if (!req.user || event.user.toString() !== req.user.id) {
            return res.status(403).json({ success: false, message: 'User not authorized for this event' });
        }

        // Attach the found event to the request object for subsequent controllers/routes
        req.event = event; 
        next(); // User owns the event, proceed

    } catch (error) {
         console.error('Check Event Ownership Error:', error.message);
        // Handle potential CastError if ID format is wrong but passes initial check somehow
         if (error.name === 'CastError') {
            return res.status(404).json({ success: false, message: `Event not found with id of ${req.params.eventId}` });
         }
         res.status(500).json({ success: false, message: 'Server Error during event ownership check' });
    }
};

// Need to import mongoose for ObjectId validation
const mongoose = require('mongoose'); 