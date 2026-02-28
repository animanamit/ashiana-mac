const nextConfig = {
  typescript: {
    // !! WARN !!
    // Dangerously allow production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
  // Add this section to handle API routes during static export
  output: 'standalone',
  
  // Bundle optimization settings
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  // Experimental features for bundle optimization
  experimental: {
    optimizeCss: true,
    optimizePackageImports: [
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-dialog',
      '@radix-ui/react-select',
      '@radix-ui/react-tooltip',
    ],
  },
  
  // Turbopack config (required in Next.js 16 when webpack config exists)
  // Empty config acknowledges Turbopack is intentionally used
  turbopack: {
    root: __dirname,
  },
  
  // Webpack optimizations (for non-Turbopack builds)
  webpack: (config, { isServer }) => {
    // Ensure AWS SDK is only imported in API routes
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      }
    }

    return config
  },
}

module.exports = nextConfig

