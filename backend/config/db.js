const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/medismin';

async function connectToDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.db;
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection.db;
}

module.exports = {
  connectToDB,
  getDb: () => (mongoose.connection.readyState === 1 ? mongoose.connection.db : null)
};
