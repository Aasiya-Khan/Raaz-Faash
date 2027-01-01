import { defineConfig } from 'vitest/config';

/** Drives the production build in an installed copy of Chrome. One file at a time, because they share a port. */
export default defineConfig({
  test: { include: ['tests/browser/*.test.ts'], testTimeout: 60_000, hookTimeout: 60_000, fileParallelism: false },
});
