import { z } from 'zod';

// Checked here so a malformed id becomes a clear 400 before it ever reaches a Mongo query.
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id');

export const botIdParams = z.object({ botId: objectIdSchema });
