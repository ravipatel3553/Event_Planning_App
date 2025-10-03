const mongoose = require('mongoose');
// Remove redundant dotenv config - it should be configured once in server.js
// require('dotenv').config({ path: '../.env' }); 

const connectDB = async () => {
  try {
    // Ensure MONGO_URI is used, not MONGODB_URI (check your .env file)
    const uri = process.env.MONGO_URI; 
    if (!uri) {
        throw new Error('MONGO_URI not found in environment variables. Ensure .env file is loaded correctly in server.js');
    }
    const conn = await mongoose.connect(uri, {
        // Mongoose 6 options are default, but keep for compatibility if needed
        // useNewUrlParser: true, 
        // useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB; 