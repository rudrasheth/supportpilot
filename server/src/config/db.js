import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

// Reject query filters on fields that aren't in the schema instead of silently ignoring them.
mongoose.set('strictQuery', true);

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('error', (error) =>
  logger.error('MongoDB error', { message: error.message }),
);

export async function connectDb(uri) {
  // Fail fast at startup instead of hanging for the 30s driver default.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  logger.info('MongoDB connected', { host: mongoose.connection.host });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

export function isDbConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
