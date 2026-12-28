export const moduleBoundaries = [
  {
    files: ['src/app/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['@/modules/*/*', '@/modules/*/**'],
        },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    ignores: ['src/shared/**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['@/composition/*'] }] },
  },
  {
    files: ['src/modules/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Use an infrastructure adapter through the composition root.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'node:fetch', message: 'Use an infrastructure adapter.' }],
          patterns: [
            '@supabase/*',
            '@supabase/**',
            '@app/infrastructure',
            '@app/infrastructure/**',
            '@/composition/container',
            '@/modules/*/*',
            '@/modules/*/**',
          ],
        },
      ],
    },
  },
];
