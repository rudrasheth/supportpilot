import * as authService from '../services/auth.service.js';
import { signSession, verifySession } from '../services/token.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearSessionCookie, SESSION_COOKIE, setSessionCookie } from '../utils/cookies.js';

export const signup = asyncHandler(async (req, res) => {
  const user = await authService.signup(req.validated.body);
  setSessionCookie(res, signSession(user));
  res.status(201).json({ user });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.validated.body);
  setSessionCookie(res, signSession(user));
  res.json({ user });
});

// Works with or without a valid session: the cookie is always cleared, and a valid token is also
// revoked server-side so a copy of it (e.g. stolen) stops working too.
export const logout = asyncHandler(async (req, res) => {
  const session = verifySession(req.cookies?.[SESSION_COOKIE]);
  if (session) await authService.revokeSessions(session.userId);
  clearSessionCookie(res);
  res.status(204).end();
});

export function me(req, res) {
  res.json({ user: req.user });
}

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.validated.body);
  res.json({ user });
});

// Every other session is revoked by the password change; this device gets a fresh cookie so it
// stays signed in.
export const changePassword = asyncHandler(async (req, res) => {
  const user = await authService.changePassword(req.user._id, req.validated.body);
  setSessionCookie(res, signSession(user));
  res.json({ user });
});

export const deleteMe = asyncHandler(async (req, res) => {
  await authService.deleteAccount(req.user._id, req.validated.body);
  clearSessionCookie(res);
  res.status(204).end();
});
