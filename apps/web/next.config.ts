import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@app/application',
    '@app/domain',
    '@app/i18n',
    '@app/icons',
    '@app/infrastructure',
    '@app/tokens',
    '@app/ui-contracts',
    '@app/ui-native',
    '@app/ui-web',
  ],
};

export default nextConfig;
