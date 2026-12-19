import { isProduction, SESSION_TTL_MS } from '../config/env.js';

// In production the __Host- prefix makes the browser refuse the cookie unless it is Secure,
// Path=/ and has no Domain, so a sibling subdomain can't plant its own session cookie.
// Local dev runs on plain http://localhost, where __Host- cookies would be rejected.
export const SESSION_COOKIE = isProduction ? '__Host-sp_session' : 'sp_session';

// httpOnly: page scripts (and any XSS) can't read the token.
// sameSite 'none' in production for cross-domain, 'lax' for local dev.
// In production with separate domains, we need 'none' + secure for cookies to work.
const cookieOptions = { 
  httpOnly: true, 
  sameSite: isProduction ? 'none' : 'lax', 
  secure: isProduction, 
  path: '/' 
};

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_MS });
}

export function clearSessionCookie(res) {
  // Browsers only delete a cookie when the clearing options match the ones it was set with.
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
