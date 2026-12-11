/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['vibedev-motion'],
  webpack: (config) => {
    // Rapier ships a raw `import * as wasm from '*.wasm'` — webpack needs
    // both experiments enabled to compile and instantiate it.
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      topLevelAwait: true,
    };
    return config;
  },
};

export default nextConfig;
