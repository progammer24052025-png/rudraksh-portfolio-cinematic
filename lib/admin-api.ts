import 'server-only'
import { revalidatePath, revalidateTag } from 'next/cache'
import { isAdmin, sameOrigin } from './admin-auth'
import { CERTIFICATES_TAG, StoreConflict, sniffImage, storageReady } from './certificate-store'
import { MAX_IMAGE_BYTES } from './certificates'

export const fail = (status: number, error: string) => Response.json({ error }, { status })

/** Every admin change goes through here: same site, signed in, storage available, page refreshed. */
export async function adminChange(req: Request, run: () => Promise<Response>) {
  if (!sameOrigin(req)) return fail(403, 'This request came from another site.')
  if (!(await isAdmin())) return fail(401, 'Your session has ended. Sign in again.')
  if (!storageReady()) return fail(503, 'Connect a Blob store to this project in Vercel first.')
  try {
    const res = await run()
    if (res.ok) {
      revalidateTag(CERTIFICATES_TAG, { expire: 0 })
      revalidatePath('/')
    }
    return res
  } catch (err) {
    if (err instanceof StoreConflict) return fail(409, 'The list changed in another tab. Reload the page and try again.')
    console.error('[admin] change failed:', err)
    return fail(500, 'Could not save to storage. Nothing was changed; try again.')
  }
}

export async function readImageField(form: FormData) {
  const blob = form.get('image')
  if (!(blob instanceof Blob) || blob.size === 0) return { image: undefined }
  if (blob.size > MAX_IMAGE_BYTES) return { error: 'The image is over 4 MB.' }
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const ext = sniffImage(bytes)
  if (!ext) return { error: 'That file is not a PNG, JPG or WebP image.' }
  const width = Number(form.get('width'))
  const height = Number(form.get('height'))
  const sane = (n: number) => Number.isInteger(n) && n > 0 && n <= 10_000
  if (!sane(width) || !sane(height)) return { error: 'Could not read the image size.' }
  return { image: { bytes, ext, width, height } }
}
