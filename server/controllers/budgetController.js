const Budget = require('../models/Budget');
const Event = require('../models/Event');

// Helper to check event access removed - now handled by middleware
// async function checkEventAccess(eventId, userId) { ... }

// @desc    Get budget for an event (create if not exists)
// @route   GET /api/events/:eventId/budget
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.getBudget = async (req, res, next) => {
    try {
        const eventId = req.params.eventId;
        // Ownership check already done by middleware
        
        let budget = await Budget.findOne({ event: eventId });

        if (!budget) {
            // If no budget exists, create a default one
            budget = await Budget.create({ event: eventId, overallBudget: 0, expenses: [] });
        }

        res.status(200).json({ success: true, data: budget });
    } catch (error) {
        console.error('Get Budget Error:', error.message);
        // Middleware handles 403/404 for event access
        res.status(500).json({ success: false, message: 'Server Error fetching budget' });
    }
};

// @desc    Update overall budget amount
// @route   PUT /api/events/:eventId/budget
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.updateOverallBudget = async (req, res, next) => {
    try {
        const eventId = req.params.eventId;
        // Ownership check done by middleware
        const { overallBudget } = req.body;

        if (typeof overallBudget !== 'number') {
             return res.status(400).json({ success: false, message: 'Overall budget must be a number' });
        }

        const budget = await Budget.findOneAndUpdate(
            { event: eventId }, 
            { overallBudget: overallBudget }, 
            { new: true, upsert: true, runValidators: true } 
        );

        res.status(200).json({ success: true, data: budget });
    } catch (error) {
        console.error('Update Overall Budget Error:', error.message);
        res.status(500).json({ success: false, message: 'Server Error updating overall budget' });
    }
};

// --- Expense Management within Budget ---

// @desc    Add an expense item to the budget
// @route   POST /api/events/:eventId/budget/expenses
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.addExpense = async (req, res, next) => {
    try {
        const eventId = req.params.eventId;
        // Ownership check done by middleware

        const budget = await Budget.findOne({ event: eventId });

        if (!budget) {
             return res.status(404).json({ success: false, message: 'Budget not found. Please access budget overview first.' });
        }

        budget.expenses.push(req.body);
        await budget.save();

        // Find the newly added expense (last one in array) to return it
        const newExpense = budget.expenses[budget.expenses.length - 1];
        res.status(201).json({ success: true, data: newExpense, budgetTotals: { totalEstimated: budget.totalEstimated, totalActual: budget.totalActual } });

    } catch (error) {
        console.error('Add Expense Error:', error.message);
         if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages });
        }
        res.status(500).json({ success: false, message: 'Server Error adding expense' });
    }
};

// @desc    Update an expense item within the budget
// @route   PUT /api/events/:eventId/budget/expenses/:expenseId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.updateExpense = async (req, res, next) => {
    try {
        const eventId = req.params.eventId;
        const expenseId = req.params.expenseId;
        // Ownership check done by middleware

        const budget = await Budget.findOne({ event: eventId });

        if (!budget) {
             return res.status(404).json({ success: false, message: 'Budget not found' });
        }

        const expense = budget.expenses.id(expenseId);
        if (!expense) {
            return res.status(404).json({ success: false, message: `Expense not found with id ${expenseId}` });
        }

        Object.assign(expense, req.body);
        await budget.save();

        res.status(200).json({ success: true, data: expense, budgetTotals: { totalEstimated: budget.totalEstimated, totalActual: budget.totalActual } });

    } catch (error) {
        console.error('Update Expense Error:', error.message);
         if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages });
        }
         if (error.name === 'CastError') {
             return res.status(404).json({ success: false, message: `Expense not found with id ${req.params.expenseId}` });
         }
        res.status(500).json({ success: false, message: 'Server Error updating expense' });
    }
};

// @desc    Delete an expense item from the budget
// @route   DELETE /api/events/:eventId/budget/expenses/:expenseId
// @access  Private (Requires protect and checkEventOwnership middleware)
exports.deleteExpense = async (req, res, next) => {
    try {
        const eventId = req.params.eventId;
        const expenseId = req.params.expenseId;
        // Ownership check done by middleware

        const budget = await Budget.findOne({ event: eventId });

        if (!budget) {
             return res.status(404).json({ success: false, message: 'Budget not found' });
        }

        const expense = budget.expenses.id(expenseId);
        if (!expense) {
            return res.status(404).json({ success: false, message: `Expense not found with id ${expenseId}` });
        }

        budget.expenses.pull(expenseId);
        await budget.save();

        res.status(200).json({ success: true, data: {}, budgetTotals: { totalEstimated: budget.totalEstimated, totalActual: budget.totalActual } });

    } catch (error) {
        console.error('Delete Expense Error:', error.message);
         if (error.name === 'CastError') {
             return res.status(404).json({ success: false, message: `Expense not found with id ${req.params.expenseId}` });
         }
        res.status(500).json({ success: false, message: 'Server Error deleting expense' });
    }
}; 