import 'dotenv/config';
import { z } from 'zod';

const DURATION_PATTERN = /^(\d+)([mhd])$/;
const UNIT_MS = { m: 60_000, h: 3_600_000, d: 86_400_000 };

/** '7d' → 604800000. Only m/h/d: a session shorter than a minute or longer than days is a typo. */
export function durationToMs(duration) {
  const [, amount, unit] = DURATION_PATTERN.exec(duration);
  return Number(amount) * UNIT_MS[unit];
}

// dotenv turns `KEY=` into an empty string; treat that as "not set" so defaults and
// required-checks behave the same whether a line is blank or missing.
const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z
  .object({
    // Defaults to production so a deploy that forgets NODE_ENV fails safe (secure cookies, no
    // stack traces); .env.example sets development for local work.
    NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
    PORT: z.coerce.number().int().positive().default(4000),
    // Number of reverse proxies in front of the API. 0 = trust none, so a client can't spoof its IP
    // through X-Forwarded-For to dodge the rate limiters. Set to 1 behind Render/Railway/Fly.
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    MONGODB_URI: z.string().trim().min(1, 'is required'),
    JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_EXPIRES_IN: z
      .string()
      .trim()
      .regex(DURATION_PATTERN, 'must be a number followed by m, h or d, e.g. 7d')
      .default('7d'),
    // Reduced to its origin ("https://app.example.com/" → "https://app.example.com") because CORS
    // and the Origin check compare it character for character.
    CLIENT_ORIGIN: z
      .url('must be a URL')
      .default('http://localhost:5173')
      .transform((value) => new URL(value).origin),
    LLM_PROVIDER: z.enum(['gemini', 'mock']).default('gemini'),
    GEMINI_API_KEY: optionalString,
    CHAT_MODEL: z.string().trim().min(1).default('gemini-2.5-flash'),
    EMBEDDING_MODEL: z.string().trim().min(1).default('gemini-embedding-001'),
    EMBEDDING_DIM: z.coerce.number().int().positive().default(768),
    VECTOR_STRATEGY: z.enum(['atlas', 'local']).default('atlas'),
    VECTOR_INDEX_NAME: z.string().trim().min(1).default('chunk_vector_index'),
  })
  .superRefine((values, ctx) => {
    if (values.LLM_PROVIDER === 'gemini' && !values.GEMINI_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['GEMINI_API_KEY'],
        message: 'is required when LLM_PROVIDER=gemini',
      });
    }
  });

/**
 * Validates raw environment variables. Pure (takes the source as an argument) so it can be
 * unit-tested without touching process.env.
 * @throws {Error} listing every invalid variable, so a bad deploy fails once with the full picture.
 */
export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return Object.freeze(result.data);
}

export const env = parseEnv(process.env);

export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
export const isTest = env.NODE_ENV === 'test';

// The JWT and the cookie carrying it share one lifetime, derived once.
export const SESSION_TTL_MS = durationToMs(env.JWT_EXPIRES_IN);
