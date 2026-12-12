import { defineConfig } from 'vitest/config';

// Two projects:
// - unit: pure logic tests under tests/unit/ (no database).
// - integration: API tests under tests/integration/ (supertest +
//   mongodb-memory-server via tests/integration/setup.js).
// The suites under test/ use node:test and are run separately — Vitest
// must not collect them (their test() calls are not Vitest suites).
export default defineConfig({
  test: {
    passWithNoTests: true,
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
          passWithNoTests: true,
        },
      },
      {
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
          setupFiles: ['./tests/integration/setup.js'],
          // First MongoMemoryServer boot can be slow (binary spawn).
          testTimeout: 60_000,
          hookTimeout: 180_000,
          passWithNoTests: true,
        },
      },
    ],
  },
});
