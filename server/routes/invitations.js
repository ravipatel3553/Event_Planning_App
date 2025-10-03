const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/authMiddleware');
const { sendInvitations } = require('../controllers/invitationController');

router.use(protect);

// Route to send invitations
router.route('/')
    .post(sendInvitations);

// Add other invitation-related routes if needed (e.g., RSVP handling)

module.exports = router; 