import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { connectDb, disconnectDb, isDbConnected } from '../../src/config/db.js';

/**
 * Connects to a fresh, uniquely named database on the shared in-memory server, so test files
 * running in parallel never see each other's data.
 */
export async function startTestDb() {
  const baseUri = process.env.MONGODB_TEST_URI;
  if (!baseUri) throw new Error('MONGODB_TEST_URI is not set; is Jest globalSetup configured?');
  await connectDb(`${baseUri.replace(/\/$/, '')}/supportpilot-test-${randomUUID()}`);
  // Wait for collections and indexes (e.g. unique email) to exist before any test runs. Otherwise a
  // test that disconnects early can strand an index build in Mongoose's buffer, whose 10s timer
  // then keeps the Jest worker alive.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

/** Empties every collection; call in beforeEach when tests must not share state. */
export async function clearTestDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopTestDb() {
  if (isDbConnected()) await mongoose.connection.dropDatabase();
  await disconnectDb();
}
