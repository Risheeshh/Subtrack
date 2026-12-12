import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Vitest suites live in tests/. The suites under test/ use node:test
    // and are run separately with `node --test test/` — Vitest must not
    // try to collect them (their test() calls are not Vitest suites).
    include: ['tests/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    passWithNoTests: true,
  },
});
