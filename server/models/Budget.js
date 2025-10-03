const mongoose = require('mongoose');

// Sub-schema for individual expenses
const ExpenseSchema = new mongoose.Schema({
    description: {
        type: String,
        required: [true, 'Please add an expense description'],
        trim: true,
    },
    category: {
        type: String,
        required: [true, 'Please add a category'],
        enum: [ // Example categories, align with PRD
            'Venue', 'Catering', 'Decorations', 'Entertainment', 'Other'
            // Allow custom categories later? For now, enum.
        ],
        default: 'Other'
    },
    estimatedAmount: {
        type: Number,
        required: [true, 'Please add an estimated amount'],
        default: 0
    },
    actualAmount: {
        type: Number,
        default: 0
    },
    isPaid: {
        type: Boolean,
        default: false
    }
}, { timestamps: true }); // Add timestamps to expenses if needed

// Main Budget Schema
const BudgetSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.ObjectId,
      ref: 'Event',
      required: true,
      unique: true // Each event should have only one budget document
    },
    overallBudget: {
        type: Number,
        default: 0
    },
    totalEstimated: {
        type: Number,
        default: 0
    },
    totalActual: {
        type: Number,
        default: 0
    },
    expenses: [ExpenseSchema] // Array of embedded expenses
  },
  {
    timestamps: true,
  }
);

// Middleware to recalculate totals before saving the Budget document
BudgetSchema.pre('save', function(next) {
    this.totalEstimated = this.expenses.reduce((acc, expense) => acc + (expense.estimatedAmount || 0), 0);
    this.totalActual = this.expenses.reduce((acc, expense) => acc + (expense.actualAmount || 0), 0);
    next();
});

// Static method helper to update totals (alternative if pre-save doesn't cover all cases)
BudgetSchema.statics.calculateTotals = async function(budgetId) {
    const budget = await this.findById(budgetId);
    if (budget) {
        budget.totalEstimated = budget.expenses.reduce((acc, expense) => acc + (expense.estimatedAmount || 0), 0);
        budget.totalActual = budget.expenses.reduce((acc, expense) => acc + (expense.actualAmount || 0), 0);
        await budget.save();
    }
};


module.exports = mongoose.model('Budget', BudgetSchema);
// Consider if a separate Expense model is better for complex queries/updates
// module.exports.ExpenseSchema = ExpenseSchema; // Export if needed elsewhere 