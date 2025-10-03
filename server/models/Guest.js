const mongoose = require('mongoose');

const GuestSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.ObjectId,
      ref: 'Event',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Please add a guest name'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        // Basic email validation or allow null/empty
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
        'Please add a valid email or leave blank',
      ],
      // Indexing email with event might be useful for faster lookups if needed
      // index: true 
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
        type: String,
        trim: true,
    },
    category: {
      type: String,
      trim: true,
      // Could use enum: ['Family', 'Friend', 'Colleague', 'VIP', 'Other']
    },
    group: { // For table assignments etc.
        type: String,
        trim: true,
    },
    rsvpStatus: {
      type: String,
      enum: ['Attending', 'Not Attending', 'Maybe', 'No Response'],
      default: 'No Response',
    },
     // Optionally link to a User account if guests can also be users
    // userAccount: {
    //   type: mongoose.Schema.ObjectId,
    //   ref: 'User'
    // }
  },
  {
    timestamps: true,
  }
);

// Optional: Create a compound index for uniqueness of email per event, if desired
// GuestSchema.index({ event: 1, email: 1 }, { unique: true, sparse: true }); // sparse allows multiple null emails

module.exports = mongoose.model('Guest', GuestSchema); 