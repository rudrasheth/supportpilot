import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF guard for the cookie-authenticated dashboard API. sameSite=lax stops cross-site requests
 * from carrying the cookie, but a body-less POST from a same-site subdomain skips the CORS
 * preflight and would still be sent. Browsers always attach Origin to such requests, so any
 * state-changing request whose Origin isn't the dashboard is refused. Requests without Origin
 * (curl, server-to-server) carry no ambient cookie risk and pass.
 * Not used on widget routes, which are called from customers' sites by design.
 */
export function requireTrustedOrigin(req, _res, next) {
  const origin = req.get('Origin');
  if (SAFE_METHODS.has(req.method) || !origin || origin === env.CLIENT_ORIGIN) return next();
  next(ApiError.forbidden('Request origin not allowed'));
}
