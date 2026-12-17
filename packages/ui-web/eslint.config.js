import { createPackageConfig } from '@app/config/eslint/package';

export default createPackageConfig({
  name: 'ui-web',
  allow: ['icons', 'tokens', 'ui-contracts'],
  internalModules: false,
});
