import { readImage } from '@/lib/certificate-store'

/**
 * Serves certificate images from our own address, so WebGL may use them as textures and
 * local and Blob storage look the same. File names are never reused: cache them forever.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const image = await readImage((await params).file)
  if (!image) return new Response('Not found', { status: 404 })
  return new Response(image.body, {
    headers: {
      'Content-Type': image.type,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
