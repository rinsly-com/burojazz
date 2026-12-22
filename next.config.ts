import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { accpSecurityHeaders } from './src/lib/securityHeaders'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// When BUILD_STATIC=true we produce the fully static production site
// (`next export` -> out/). In that mode the Payload admin/API route group is
// removed by scripts/build-static.mjs, so we skip withPayload and emit a plain
// static frontend with no server runtime.
const isStatic = process.env.BUILD_STATIC === 'true'

const nextConfig: NextConfig = {
  // The shared engine (@rinsly-com/site-core, used by payload.config) ships as
  // TypeScript source; Next must transpile it.
  // Both Rinsly packages ship as TypeScript/JSX source; Next must transpile
  // BOTH. The ui entry is load-bearing even though most imports reach it via
  // the engine's re-export: pnpm resolves @rinsly-com/ui as its own package,
  // and without the entry the build fails with "Unknown module type" as soon
  // as its store path changes (e.g. after a lockfile re-resolution).
  transpilePackages: ['@rinsly-com/site-core', '@rinsly-com/ui'],
  env: {
    NEXT_PUBLIC_MEDIA_CDN_SITE:
      process.env.NEXT_PUBLIC_MEDIA_CDN_SITE ??
      (process.env.NODE_ENV === 'production' ? 'burojazz' : ''),
  },
  images: {
    // Static export cannot use the Next image optimizer.
    unoptimized: isStatic,
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // Packages with Cloudflare Workers (workerd) specific code.
  // https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose', 'pg-cloudflare'],
  // The static build uses its own dist dir so it can run while the dev server
  // (which owns .next and serves the content API it fetches from) stays up.
  // Security headers live in public/_headers for that export (`output: 'export'`
  // does not apply headers()). Accp is the OpenNext worker: attach them here.
  // X-Frame-Options is SAMEORIGIN so /admin live preview can iframe the site.
  ...(isStatic
    ? { output: 'export' as const, distDir: '.next-static' }
    : { headers: () => Promise.resolve(accpSecurityHeaders()) }),
  webpack: (webpackConfig) => {
    // Next types this hook's config as `any`.
    /* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
    /* eslint-enable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default isStatic ? nextConfig : withPayload(nextConfig, { devBundleServerPackages: false })
