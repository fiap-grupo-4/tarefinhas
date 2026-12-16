import { base } from './base.js';
import { internalModulesPlugin } from './internal-modules.js';

const packageNames = [
  'application',
  'domain',
  'i18n',
  'icons',
  'infrastructure',
  'tokens',
  'ui-contracts',
  'ui-native',
  'ui-web',
];
const applicationNames = ['api', 'mobile', 'web'];

export function createPackageConfig({ name, allow = [], internalModules = true }) {
  const disallowed = [
    ...packageNames.filter((entry) => entry !== name && !allow.includes(entry)),
    ...applicationNames,
  ];
  return [
    ...base,
    {
      files: ['src/**/*.{ts,tsx}'],
      plugins: { 'internal-modules': internalModulesPlugin },
      rules: {
        ...(internalModules ? { 'internal-modules/internal-module-boundaries': 'error' } : {}),
        'no-restricted-imports': [
          'error',
          {
            patterns: disallowed.flatMap((entry) => [`@app/${entry}`, `@app/${entry}/*`]),
          },
        ],
      },
    },
  ];
}
