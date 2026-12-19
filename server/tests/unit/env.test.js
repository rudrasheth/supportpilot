import { durationToMs, parseEnv } from '../../src/config/env.js';

const validEnv = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb://localhost:27017/supportpilot',
  JWT_SECRET: 'x'.repeat(32),
  LLM_PROVIDER: 'gemini',
  GEMINI_API_KEY: 'test-key',
};

describe('parseEnv', () => {
  it('applies defaults and coerces numeric strings', () => {
    const env = parseEnv({ ...validEnv, PORT: '8080', EMBEDDING_DIM: '1536' });

    expect(env.PORT).toBe(8080);
    expect(env.EMBEDDING_DIM).toBe(1536);
    expect(env.CLIENT_ORIGIN).toBe('http://localhost:5173');
    expect(env.VECTOR_STRATEGY).toBe('atlas');
  });

  it('returns a frozen object so config cannot be changed at runtime', () => {
    expect(Object.isFrozen(parseEnv(validEnv))).toBe(true);
  });

  it('requires MONGODB_URI', () => {
    expect(() => parseEnv({ ...validEnv, MONGODB_URI: undefined })).toThrow(/MONGODB_URI/);
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: 'too-short' })).toThrow(
      /JWT_SECRET: must be at least 32 characters/,
    );
  });

  it('requires GEMINI_API_KEY when the provider is gemini, treating blank as missing', () => {
    expect(() => parseEnv({ ...validEnv, GEMINI_API_KEY: '' })).toThrow(
      /GEMINI_API_KEY: is required when LLM_PROVIDER=gemini/,
    );
  });

  it('does not require GEMINI_API_KEY for the mock provider', () => {
    const env = parseEnv({ ...validEnv, LLM_PROVIDER: 'mock', GEMINI_API_KEY: '' });
    expect(env.GEMINI_API_KEY).toBeUndefined();
  });

  it('rejects values outside the allowed enums and non-numeric numbers', () => {
    const withStrategy = { ...validEnv, VECTOR_STRATEGY: 'pinecone' };
    expect(() => parseEnv(withStrategy)).toThrow(/VECTOR_STRATEGY/);
    expect(() => parseEnv({ ...validEnv, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('defaults JWT_EXPIRES_IN to 7d and rejects unreadable durations', () => {
    expect(parseEnv(validEnv).JWT_EXPIRES_IN).toBe('7d');
    expect(() => parseEnv({ ...validEnv, JWT_EXPIRES_IN: '1 week' })).toThrow(/JWT_EXPIRES_IN/);
  });

  it('reports every invalid variable in one error', () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: 'short', MONGODB_URI: '' })).toThrow(
      /JWT_SECRET[\s\S]*MONGODB_URI|MONGODB_URI[\s\S]*JWT_SECRET/,
    );
  });
});

describe('durationToMs', () => {
  it.each([
    ['30m', 30 * 60 * 1000],
    ['12h', 12 * 60 * 60 * 1000],
    ['7d', 7 * 24 * 60 * 60 * 1000],
  ])('converts %s', (duration, expected) => {
    expect(durationToMs(duration)).toBe(expected);
  });
});
