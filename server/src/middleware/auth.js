import { getUserById } from '../services/auth.service.js';
import { verifySession } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { SESSION_COOKIE } from '../utils/cookies.js';

/**
 * Lets the request through only with a valid session cookie for a user who still exists and whose
 * sessions haven't been revoked since the token was issued; puts that user on `req.user`.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const session = verifySession(req.cookies?.[SESSION_COOKIE]);
  const user = session ? await getUserById(session.userId) : null;
  if (!user || user.tokenVersion !== session.tokenVersion) throw ApiError.unauthorized();

  req.user = user;
  next();
});
