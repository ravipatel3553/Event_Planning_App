const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams allows access to :eventId from parent router
const { protect } = require('../middleware/authMiddleware');
const { checkEventOwnership } = require('../middleware/eventAuthMiddleware'); // Import ownership check

const {
    getBudget,
    updateOverallBudget,
    addExpense,
    updateExpense,
    deleteExpense
} = require('../controllers/budgetController');

// Apply middleware: Ensure user is logged in AND owns the parent event
router.use(protect, checkEventOwnership);

// Routes for the overall budget document
router.route('/')
    .get(getBudget)
    .put(updateOverallBudget); // For updating just the overallBudget field

// Routes for managing expenses within the budget
router.route('/expenses')
    .post(addExpense);

router.route('/expenses/:expenseId')
    .put(updateExpense)
    .delete(deleteExpense);

module.exports = router; 