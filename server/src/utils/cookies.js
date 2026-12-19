import { isProduction, SESSION_TTL_MS } from '../config/env.js';

// In production the __Host- prefix makes the browser refuse the cookie unless it is Secure,
// Path=/ and has no Domain, so a sibling subdomain can't plant its own session cookie.
// Local dev runs on plain http://localhost, where __Host- cookies would be rejected.
export const SESSION_COOKIE = isProduction ? '__Host-sp_session' : 'sp_session';

// httpOnly: page scripts (and any XSS) can't read the token.
// For cross-domain cookies (frontend and backend on different domains),
// we MUST use sameSite='none' with secure=true on HTTPS.
// Use 'lax' only for local development on http://localhost
const IS_SECURE = process.env.NODE_ENV === 'production' || isProduction;
const cookieOptions = { 
  httpOnly: true, 
  sameSite: IS_SECURE ? 'none' : 'lax', 
  secure: IS_SECURE, 
  path: '/' 
};

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_MS });
}

export function clearSessionCookie(res) {
  // Browsers only delete a cookie when the clearing options match the ones it was set with.
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
