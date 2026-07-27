import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // only the environment-injectable HTTP suite; the legacy jsdom unit tests
    // in ./test are still run by jest via `npm run test:unit`
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
    testTimeout: 120_000,
    hookTimeout: 300_000,
    // the Next.js server is booted once per file; keep that serial
    fileParallelism: false,
    pool: 'forks',
  },
});
