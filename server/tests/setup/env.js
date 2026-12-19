// Safe, offline values for every test. dotenv never overrides variables that are already set,
// so a developer's real server/.env cannot leak into the test run.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/unused';
process.env.JWT_SECRET = 'test-only-secret-that-is-at-least-32-characters';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.LLM_PROVIDER = 'mock';
process.env.GEMINI_API_KEY = '';
process.env.VECTOR_STRATEGY = 'local';
// Large enough that the mock provider's hashed words rarely collide.
process.env.EMBEDDING_DIM = '256';
