// Importing env first means a bad configuration stops the process before anything else starts.
import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { logger } from './utils/logger.js';

// Long-lived streaming (SSE) connections can keep server.close() waiting indefinitely.
const SHUTDOWN_TIMEOUT_MS = 10_000;

async function start() {
  await connectDb(env.MONGODB_URI);

  const server = createApp().listen(env.PORT, () => {
    logger.info(`SupportPilot API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) });
  process.exit(1);
});

start().catch((error) => {
  logger.error('Failed to start server', { message: error.message });
  process.exit(1);
});
