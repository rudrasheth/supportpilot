import { MongoMemoryServer } from 'mongodb-memory-server';

// Runs once before all test files. Hooks inside test files have a timeout, and the first-ever run
// downloads the mongod binary, which can take minutes, so the server is started here instead.
export default async function globalSetup() {
  const mongod = await MongoMemoryServer.create();
  globalThis.__MONGOD__ = mongod;
  // Test workers are started after this and inherit process.env.
  process.env.MONGODB_TEST_URI = mongod.getUri();
}
