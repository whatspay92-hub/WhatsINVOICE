import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@whatsinvoice/shared',
    '@whatsinvoice/auth',
    '@whatsinvoice/db',
    '@whatsinvoice/whatsapp',
    '@whatsinvoice/payments',
    '@whatsinvoice/storage',
    '@whatsinvoice/invoices',
    '@whatsinvoice/templates',
    '@whatsinvoice/logger',
    '@whatsinvoice/config',
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

export default nextConfig;
