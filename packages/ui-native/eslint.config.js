import { createPackageConfig } from '@app/config/eslint/package';

export default createPackageConfig({
  name: 'ui-native',
  allow: ['icons', 'tokens', 'ui-contracts'],
  internalModules: false,
});
