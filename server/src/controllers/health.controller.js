import { isDbConnected } from '../config/db.js';

/**
 * 503 when the database is down: the process being alive is not the same as the service working,
 * and a host's health check should restart or alert on it.
 */
export function getHealth(_req, res) {
  const dbConnected = isDbConnected();

  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    db: dbConnected ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
