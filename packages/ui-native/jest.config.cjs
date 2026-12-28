/* global module, require */
/** @type {import('jest').Config} */
module.exports = {
  preset: './jest-preset.cjs',
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  setupFilesAfterEnv: [require.resolve('./jest.setup.ts')],
  // The first render of a file loads React Native, which takes over 5 s on a busy CI runner.
  testTimeout: 30_000,
};
