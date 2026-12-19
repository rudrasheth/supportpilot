import jwt from 'jsonwebtoken';
import { env, SESSION_TTL_MS } from '../config/env.js';

// Pinned on verify too, so a token signed with another algorithm (or "none") is rejected.
const ALGORITHM = 'HS256';

export function signSession(user) {
  return jwt.sign({ ver: user.tokenVersion }, env.JWT_SECRET, {
    subject: String(user.id),
    algorithm: ALGORITHM,
    expiresIn: Math.floor(SESSION_TTL_MS / 1000),
  });
}

/**
 * @returns `{ userId, tokenVersion }` from a valid session token, or null if it is missing,
 * tampered or expired. Whether the version is still current is checked against the user.
 */
export function verifySession(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    if (typeof payload.sub !== 'string' || !Number.isInteger(payload.ver)) return null;
    return { userId: payload.sub, tokenVersion: payload.ver };
  } catch {
    return null;
  }
}
