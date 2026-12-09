import { createPackageConfig } from '@app/config/eslint/package';

export default createPackageConfig({ name: 'infrastructure', allow: ['application', 'domain'] });
