const fs = require('fs');
const mongoose = require('mongoose');
const path = require('path');

// Load env vars (ensure path is correct relative to this script)
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Load models
const User = require('./models/User');
const Event = require('./models/Event');
const Guest = require('./models/Guest');
const Budget = require('./models/Budget');

// Connect to DB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected for Seeder...');
  } catch (err) {
    console.error('Seeder DB Connection Error:', err);
    process.exit(1);
  }
};

// Read JSON files (Example structure - create these files)
// We'll define sample data directly for simplicity now, but reading from files is better for larger datasets

// --- Sample Data --- 
const sampleUsers = [
    {
        name: 'Test User 1',
        email: 'user1@example.com',
        password: 'password123' // Password will be hashed by pre-save hook in User model
    },
    {
        name: 'Test User 2',
        email: 'user2@example.com',
        password: 'password123'
    }
];

// --- Seeder Functions ---

// Import data into DB
const importData = async () => {
  try {
    await connectDB(); // Connect before operations

    // Clear existing data first (optional, but recommended for seeding)
    await User.deleteMany();
    await Event.deleteMany();
    await Guest.deleteMany();
    await Budget.deleteMany();
    console.log('Existing data destroyed!');

    // Create Users
    const createdUsers = await User.create(sampleUsers);
    const user1 = createdUsers[0];
    const user2 = createdUsers[1];
    console.log('Users imported...');

    // Create Events (associated with users)
    const sampleEvents = [
        {
            user: user1._id,
            name: 'User 1 Birthday Party',
            date: new Date('2024-10-20T18:00:00Z'),
            startTime: '18:00',
            location: '123 Party Lane',
            category: 'Birthday',
            privacy: 'Private',
            hostNames: [user1.name]
        },
        {
            user: user2._id,
            name: 'User 2 Project Meeting',
            date: new Date('2024-08-15T10:00:00Z'),
            startTime: '10:00',
            endTime: '11:30',
            location: 'Office Meeting Room 3',
            category: 'Meeting',
            privacy: 'Private',
            hostNames: [user2.name]
        }
    ];
    const createdEvents = await Event.create(sampleEvents);
    const event1 = createdEvents[0];
    const event2 = createdEvents[1];
    console.log('Events imported...');

    // Create Guests (associated with events)
    const sampleGuests = [
        { event: event1._id, name: 'Alice', email: 'alice@example.com', rsvpStatus: 'Attending' },
        { event: event1._id, name: 'Bob', phone: '123-456-7890', rsvpStatus: 'Maybe' },
        { event: event2._id, name: 'Charlie', email: 'charlie@example.com', rsvpStatus: 'No Response' }
    ];
    await Guest.create(sampleGuests);
    console.log('Guests imported...');

    // Create Budgets (associated with events)
    const sampleBudgets = [
        {
            event: event1._id,
            overallBudget: 500,
            expenses: [
                { description: 'Cake', category: 'Catering', estimatedAmount: 50, actualAmount: 45, isPaid: true },
                { description: 'Balloons', category: 'Decorations', estimatedAmount: 30 }
            ]
        },
        {
            event: event2._id,
            overallBudget: 100,
            expenses: [
                { description: 'Coffee & Donuts', category: 'Catering', estimatedAmount: 40, actualAmount: 35.50, isPaid: true }
            ]
        }
        // Note: Totals will be calculated by pre-save hook in Budget model
    ];
    await Budget.create(sampleBudgets);
    console.log('Budgets imported...');

    console.log('Data Imported Successfully!');
    await mongoose.disconnect(); // Disconnect after operations
    process.exit();
  } catch (err) {
    console.error('Error importing data:', err);
    await mongoose.disconnect(); // Disconnect on error
    process.exit(1);
  }
};

// Delete data from DB
const deleteData = async () => {
  try {
    await connectDB(); // Connect before operations

    await User.deleteMany();
    await Event.deleteMany();
    await Guest.deleteMany();
    await Budget.deleteMany();

    console.log('Data Destroyed!');
    await mongoose.disconnect(); // Disconnect after operations
    process.exit();
  } catch (err) {
    console.error('Error deleting data:', err);
     await mongoose.disconnect(); // Disconnect on error
    process.exit(1);
  }
};

// Check command-line arguments
if (process.argv[2] === '-import') {
  importData();
} else if (process.argv[2] === '-destroy') {
  deleteData();
} else {
    console.log('Please specify an action: -import or -destroy');
    // process.exit(); // Optional: exit if no valid flag is provided
} 