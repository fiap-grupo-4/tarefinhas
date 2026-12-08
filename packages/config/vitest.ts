import { defineConfig } from 'vitest/config';

export const vitestConfig = defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    passWithNoTests: true,
  },
});

export default vitestConfig;
