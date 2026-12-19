export default {
  testEnvironment: 'node',
  // Native ES modules (run with --experimental-vm-modules), so no Babel transform.
  transform: {},
  // One in-memory MongoDB for the whole run; each test file uses its own database on it.
  globalSetup: '<rootDir>/tests/setup/globalSetup.js',
  globalTeardown: '<rootDir>/tests/setup/globalTeardown.js',
  // Runs before each test file's imports, so src/config/env.js validates test values.
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  testTimeout: 15_000,
};
