const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema(
  {
    user: { // Reference to the user who created the event
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Please add an event name'],
      trim: true,
      maxlength: [100, 'Name cannot be more than 100 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Please add an event date'],
    },
    startTime: {
      type: String, // Store as HH:MM (24-hour) or consider Date type if complex time logic needed
      required: [true, 'Please add a start time'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Please use HH:MM format'],
    },
    endTime: {
      type: String, // Store as HH:MM (24-hour)
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Please use HH:MM format'],
      // Optional: Add validation endTime > startTime
    },
    location: {
      type: String,
      trim: true,
      // Consider a more structured location object if map integration is desired
      // address: String,
      // city: String,
      // coordinates: { type: [Number], index: '2dsphere' } 
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    hostNames: {
      type: [String], // Array of host names
      default: [],
    },
    category: {
      type: String,
      enum: [ // Define allowed categories
        'Birthday',
        'Wedding',
        'Conference',
        'Party',
        'Meeting',
        'Other' // Add an Other category
      ],
      default: 'Other',
    },
    privacy: {
      type: String,
      enum: ['Public', 'Private'],
      default: 'Private',
    },
    // Recurring event info (simplified example - might need more complexity)
    recurring: {
      type: String,
      enum: ['None', 'Weekly', 'Monthly', 'Annually'],
      default: 'None',
    },
    // Add guest list, budget refs later if needed within the event document
    // guestList: [{ type: mongoose.Schema.ObjectId, ref: 'Guest' }],
    // budget: { type: mongoose.Schema.ObjectId, ref: 'Budget' }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields
  }
);

module.exports = mongoose.model('Event', EventSchema); 