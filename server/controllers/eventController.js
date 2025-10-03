const Event = require('../models/Event');
const User = require('../models/User'); // Might need User model for validation if needed

// @desc    Create a new event
// @route   POST /api/events
// @access  Private
exports.createEvent = async (req, res, next) => {
  try {
    // Add user ID from protect middleware to the request body
    req.body.user = req.user.id;

    const event = await Event.create(req.body);

    res.status(201).json({ success: true, data: event });
  } catch (error) {
    console.error('Create Event Error:', error.message);
    // Handle validation errors specifically
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages });
    }
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get all events for the logged-in user
// @route   GET /api/events
// @access  Private
exports.getEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ user: req.user.id }).sort({ date: 1, startTime: 1 }); // Sort by date/time

    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
    console.error('Get Events Error:', error.message);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:eventId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.getEventById = async (req, res, next) => {
  // Middleware checkEventOwnership finds the event and attaches it to req.event
  // It also handles not found (404) and not authorized (403)
  res.status(200).json({ success: true, data: req.event }); 
};

// @desc    Update an event
// @route   PUT /api/events/:eventId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.updateEvent = async (req, res, next) => {
  try {
    // Ownership check done, event is in req.event
    const eventId = req.params.eventId; 

    // Prevent user field from being updated
    delete req.body.user;

    const updatedEvent = await Event.findByIdAndUpdate(eventId, req.body, {
      new: true,
      runValidators: true,
    });

    // findByIdAndUpdate doesn't throw 404 if not found with valid ID format, 
    // but middleware already checked existence.
    if (!updatedEvent) { 
         // This case might be redundant due to middleware, but good to keep 
         return res.status(404).json({ success: false, message: `Event not found with id of ${eventId}` });
    }

    res.status(200).json({ success: true, data: updatedEvent });
  } catch (error) {
    console.error('Update Event Error:', error.message);
    if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(val => val.message);
        return res.status(400).json({ success: false, message: messages });
    }
    res.status(500).json({ success: false, message: 'Server Error updating event' });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:eventId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.deleteEvent = async (req, res, next) => {
  try {
     // Ownership check done, event is in req.event (or middleware returned error)
     const eventId = req.params.eventId;

    // Use deleteOne on the model for efficiency if we only have ID
    const result = await Event.deleteOne({ _id: eventId }); 

    if (result.deletedCount === 0) {
        // Redundant check if middleware worked, but handles edge cases
         return res.status(404).json({ success: false, message: `Event not found with id of ${eventId}` });
    }

    // TODO: Consider deleting associated Guests, Budget, etc. or handle via DB relations/hooks
    // await Guest.deleteMany({ event: eventId });
    // await Budget.deleteOne({ event: eventId });

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    console.error('Delete Event Error:', error.message);
    res.status(500).json({ success: false, message: 'Server Error deleting event' });
  }
}; 