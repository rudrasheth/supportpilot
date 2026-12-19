import { Router } from 'express';
import {
  changePassword,
  deleteMe,
  login,
  logout,
  me,
  signup,
  updateMe,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  signupSchema,
  updateProfileSchema,
} from '../validators/auth.validators.js';

export const authRouter = Router();

authRouter.post('/signup', authLimiter, validate({ body: signupSchema }), signup);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), login);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, me);
authRouter.patch('/me', requireAuth, validate({ body: updateProfileSchema }), updateMe);
// Both check the current password, so they share the login limiter against guessing.
authRouter.post(
  '/password',
  requireAuth,
  authLimiter,
  validate({ body: changePasswordSchema }),
  changePassword,
);
authRouter.delete(
  '/me',
  requireAuth,
  authLimiter,
  validate({ body: deleteAccountSchema }),
  deleteMe,
);
