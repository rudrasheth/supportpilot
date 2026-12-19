// Importing env first means a bad configuration stops the process before anything else starts.
import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { logger } from './utils/logger.js';

// For Vercel serverless deployment
let app;

export default async function handler(req, res) {
  if (!app) {
    try {
      logger.info('Initializing serverless function...');
      await connectDb(env.MONGODB_URI);
      app = createApp();
      logger.info('Serverless function initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize serverless function', { error: error.message });
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  return app(req, res);
}
