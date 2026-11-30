/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the project root: a stray lockfile higher up the disk would otherwise
  // make Next.js treat the whole home folder as the workspace.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  images: {
    // Serve modern formats; screenshots and photos shrink 70–90% vs raw PNG/JPEG
    formats: ['image/avif', 'image/webp'],
  },
}

export default nextConfig
