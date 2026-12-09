import nextConfig from '@app/config/eslint/next';
import { moduleBoundaries } from '@app/config/eslint/modules';

const config = [...nextConfig, ...moduleBoundaries];

export default config;
