import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', include: ['tests/database/**/*.test.js'], fileParallelism: false, testTimeout: 15000 } });
