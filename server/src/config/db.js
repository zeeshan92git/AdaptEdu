const mongoose = require('mongoose');

let cached = null;

// Reuses one connection across requests (and across warm serverless invocations).
async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }
  if (!cached) {
    cached = mongoose.connect(mongoUri).catch((err) => {
      cached = null;
      throw err;
    });
  }
  await cached;
  return mongoose.connection;
}

module.exports = { connectDB };
