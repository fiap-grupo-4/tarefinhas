/* global module, require */
/** @type {import('jest').Config} */
module.exports = {
  preset: './jest-preset.cjs',
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  setupFilesAfterEnv: [require.resolve('./jest.setup.ts')],
};
