const Guest = require('../models/Guest');
const Event = require('../models/Event'); // Keep Event model for potential future checks if needed

// Helper function removed - now handled by middleware in routes/events.js
// async function checkEventAccess(eventId, userId) { ... }

// @desc    Add a guest to an event
// @route   POST /api/events/:eventId/guests
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.addGuest = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    // Ownership check done by middleware

    req.body.event = eventId; // Assign event from params

    const guest = await Guest.create(req.body);

    res.status(201).json({ success: true, data: guest });
  } catch (error) {
    console.error('Add Guest Error:', error.message);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }
    // Middleware handles 403/404 for event access
    res.status(500).json({ success: false, message: 'Server Error adding guest' });
  }
};

// @desc    Get all guests for a specific event
// @route   GET /api/events/:eventId/guests
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.getGuests = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    // Ownership check done by middleware

    const guests = await Guest.find({ event: eventId }).sort({ name: 1 }); 

    res.status(200).json({ success: true, count: guests.length, data: guests });
  } catch (error) {
    console.error('Get Guests Error:', error.message);
    res.status(500).json({ success: false, message: 'Server Error fetching guests' });
  }
};

// @desc    Update a guest
// @route   PUT /api/events/:eventId/guests/:guestId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.updateGuest = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    const guestId = req.params.guestId;
    // Ownership check done by middleware

    let guest = await Guest.findById(guestId);

    if (!guest) {
      return res.status(404).json({ success: false, message: `Guest not found with id of ${guestId}` });
    }

    // Ensure the guest belongs to the correct event
    if (guest.event.toString() !== eventId) {
        return res.status(400).json({ success: false, message: 'Guest does not belong to this event' });
    }

    delete req.body.event; // Prevent changing the event association

    guest = await Guest.findByIdAndUpdate(guestId, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: guest });
  } catch (error) {
    console.error('Update Guest Error:', error.message);
     if (error.name === 'CastError') {
        return res.status(404).json({ success: false, message: `Guest not found with id of ${req.params.guestId}` });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }
    res.status(500).json({ success: false, message: 'Server Error updating guest' });
  }
};

// @desc    Delete a guest
// @route   DELETE /api/events/:eventId/guests/:guestId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.deleteGuest = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    const guestId = req.params.guestId;
    // Ownership check done by middleware

    const guest = await Guest.findById(guestId);

    if (!guest) {
      return res.status(404).json({ success: false, message: `Guest not found with id of ${guestId}` });
    }

    if (guest.event.toString() !== eventId) {
        return res.status(400).json({ success: false, message: 'Guest does not belong to this event' });
    }

    await guest.deleteOne();

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    console.error('Delete Guest Error:', error.message);
     if (error.name === 'CastError') {
        return res.status(404).json({ success: false, message: `Guest not found with id of ${req.params.guestId}` });
    }
    res.status(500).json({ success: false, message: 'Server Error deleting guest' });
  }
}; 