import {defineConfig} from 'vitest/config';

// Test-only config. Kept separate from vite.config.ts so production builds
// (where devDependencies like vitest are not installed) never resolve it.
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**', 'src/components/**', 'server.ts'],
    },
  },
});
