// Database connection. Uses MONGODB_URI (Atlas) when provided, otherwise falls back to an
// embedded local MongoDB (persisted in ./data/db) so the project runs with zero setup.
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./config');

async function startEmbedded() {
  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server'));
  } catch {
    throw new Error(
      'No MONGODB_URI set and the embedded MongoDB package is not installed.\n' +
        'Either set MONGODB_URI in backend/.env or run "npm install" inside /backend.'
    );
  }
  const dbPath = path.join(config.DATA_DIR, 'db');
  fs.mkdirSync(dbPath, { recursive: true });
  console.log('[db] No MONGODB_URI found - starting embedded MongoDB (first run downloads it, please wait)...');
  const server = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', port: 27058 },
  });
  const stop = () => server.stop().finally(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  return server.getUri('pulse');
}

async function connectDB() {
  const uri = config.MONGODB_URI || (await startEmbedded());
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`[db] Connected to MongoDB (${config.MONGODB_URI ? 'remote' : 'embedded'})`);
}

module.exports = { connectDB };
