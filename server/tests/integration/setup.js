/**
 * Integration-test harness (Vitest setupFiles entry for the integration
 * project — see vitest.config.js).
 *
 * Environment variables are set HERE, before any test file imports
 * src/app.js: src/config/env.js validates process.env at import time and
 * throws if MONGODB_URI is missing or JWT_SECRET is shorter than 32 chars,
 * so the values must already be in place when the app module loads.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import Subscription from '../../src/models/Subscription.js';
import User from '../../src/models/User.js';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'test';
}
if (!process.env.MONGODB_URI) {
  // Placeholder only: env.js requires a non-empty value at import time.
  // The test harness connects Mongoose to the in-memory instance below.
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/subtrack-test';
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  process.env.JWT_SECRET = 'integration-test-secret-do-not-use-in-production';
}
if (!process.env.GOOGLE_CLIENT_ID) {
  process.env.GOOGLE_CLIENT_ID =
    'test-google-client.apps.googleusercontent.com';
}

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  // Isolate tests: wipe every collection (models are imported above so
  // their collections exist). Indexes are preserved.
  await Promise.all([
    User.deleteMany({}),
    Subscription.deleteMany({}),
    ...Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({}),
    ),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});
