import { Router } from 'express';
import { requireTrustedOrigin } from '../middleware/requireTrustedOrigin.js';
import { authRouter } from './auth.routes.js';
import { botsRouter } from './bots.routes.js';
import { healthRouter } from './health.routes.js';

/** Mounts every feature router under /api. Each later phase adds its router here. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
// Cookie-authenticated dashboard routes get the CSRF origin check; widget routes (Phase 4) won't.
apiRouter.use('/auth', requireTrustedOrigin, authRouter);
apiRouter.use('/bots', requireTrustedOrigin, botsRouter);
