import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js', 'tests/integration/**/*.test.js'],
    setupFiles: ['./tests/setup/test-setup.js'],
    clearMocks: true,
    restoreMocks: true,
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['app.js', 'controllers/**/*.js', 'middlewares/**/*.js', 'models/**/*.js', 'service/**/*.js', 'utils/**/*.js', 'routes/**/*.js'],
      exclude: ['node_modules/**'],
    },
  },
});
