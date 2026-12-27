import 'server-only'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { del, get, put } from '@vercel/blob'
import { unstable_cache } from 'next/cache'
import type { Certificate, CertificateFields } from './certificates'

/**
 * Where certificates live.
 *  - On Vercel: a Blob store (Storage → Create → Blob, access "Public"). Connecting it to the
 *    project sets the credentials by itself.
 *  - On your own PC: the .data/certificates folder, so the panel works without any account.
 * The list is one JSON file; images are separate files whose names never get reused.
 */
export const CERTIFICATES_TAG = 'certificates'
const PREFIX = 'certificates'
const INDEX = 'index.json'
const FILE_RE = /^[0-9a-f-]{36}\.(webp|jpg|png)$/
const TYPES: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' }

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
/** Vercel's disk is read-only and temporary, so there the Blob store is required. */
export const storageReady = () => useBlob() || !process.env.VERCEL
const access = (): 'public' | 'private' => (process.env.BLOB_ACCESS === 'private' ? 'private' : 'public')
const localPath = (name: string) => path.join(/* turbopackIgnore: true */ process.cwd(), '.data', PREFIX, name)

export class StoreConflict extends Error {}

async function readIndex(): Promise<{ list: Certificate[]; etag?: string }> {
  if (useBlob()) {
    const res = await get(`${PREFIX}/${INDEX}`, { access: access(), useCache: false })
    if (!res || !res.stream) return { list: [] }
    return { list: JSON.parse(await new Response(res.stream).text()), etag: res.blob.etag }
  }
  try {
    return { list: JSON.parse(await readFile(localPath(INDEX), 'utf8')) }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { list: [] }
    throw err
  }
}

async function writeIndex(list: Certificate[], etag?: string) {
  const body = JSON.stringify(list, null, 2)
  if (useBlob()) {
    try {
      await put(`${PREFIX}/${INDEX}`, body, {
        access: access(),
        contentType: 'application/json',
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        // Only write over the version we read: a second open tab can't wipe the first one's changes
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      })
    } catch (err) {
      if (/precondition|already exists/i.test(`${(err as Error).name} ${(err as Error).message}`)) throw new StoreConflict()
      throw err
    }
    return
  }
  await mkdir(localPath(''), { recursive: true })
  const tmp = localPath(`${randomUUID()}.tmp`)
  await writeFile(tmp, body)
  await rename(tmp, localPath(INDEX))
}

// Changes in this process run one after another
let queue: Promise<unknown> = Promise.resolve()
function change<T>(fn: (list: Certificate[]) => { list: Certificate[]; result: T }): Promise<T> {
  const run = queue.then(async () => {
    const { list, etag } = await readIndex()
    const next = fn(list)
    await writeIndex(next.list, etag)
    return next.result
  })
  queue = run.catch(() => {})
  return run
}

/** The file's real type from its first bytes; the name and declared type can lie. */
export function sniffImage(b: Uint8Array): 'webp' | 'jpg' | 'png' | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'png'
  return null
}

async function saveImage(bytes: Uint8Array, ext: 'webp' | 'jpg' | 'png') {
  const file = `${randomUUID()}.${ext}`
  if (useBlob()) {
    await put(`${PREFIX}/${file}`, Buffer.from(bytes), { access: access(), contentType: TYPES[ext], addRandomSuffix: false })
  } else {
    await mkdir(localPath(''), { recursive: true })
    await writeFile(localPath(file), bytes)
  }
  return file
}

async function removeImage(file: string) {
  if (!FILE_RE.test(file)) return
  try {
    if (useBlob()) await del(`${PREFIX}/${file}`)
    else await rm(localPath(file), { force: true })
  } catch (err) {
    // The certificate is already gone from the list; a leftover file is harmless
    console.error('[certificates] could not remove image', file, err)
  }
}

export async function readImage(file: string): Promise<{ body: BodyInit; type: string } | null> {
  const m = FILE_RE.exec(file)
  if (!m) return null
  if (useBlob()) {
    const res = await get(`${PREFIX}/${file}`, { access: access() })
    return res?.stream ? { body: res.stream, type: TYPES[m[1]] } : null
  }
  try {
    return { body: new Uint8Array(await readFile(localPath(file))), type: TYPES[m[1]] }
  } catch {
    return null
  }
}

export const listAll = async () => (await readIndex()).list

type Image = { bytes: Uint8Array; ext: 'webp' | 'jpg' | 'png'; width: number; height: number }

export async function addCertificate(fields: CertificateFields, image: Image) {
  const file = await saveImage(image.bytes, image.ext)
  const cert: Certificate = { id: randomUUID(), ...fields, file, width: image.width, height: image.height }
  try {
    return await change((list) => ({ list: [cert, ...list], result: cert }))
  } catch (err) {
    await removeImage(file)
    throw err
  }
}

export async function editCertificate(id: string, fields: CertificateFields, image?: Image) {
  const file = image && (await saveImage(image.bytes, image.ext))
  let old: string | undefined
  try {
    const cert = await change<Certificate | null>((list) => {
      const i = list.findIndex((c) => c.id === id)
      if (i < 0) return { list, result: null }
      const next: Certificate = { ...list[i], ...fields }
      if (image && file) {
        old = list[i].file
        Object.assign(next, { file, width: image.width, height: image.height })
      }
      return { list: list.with(i, next), result: next }
    })
    if (!cert && file) await removeImage(file)
    if (old) await removeImage(old)
    return cert
  } catch (err) {
    if (file) await removeImage(file)
    throw err
  }
}

export async function deleteCertificate(id: string) {
  const gone = await change<Certificate | null>((list) => ({
    list: list.filter((c) => c.id !== id),
    result: list.find((c) => c.id === id) ?? null,
  }))
  if (gone) await removeImage(gone.file)
  return Boolean(gone)
}

/** Puts certificates in the given order; any it doesn't mention keep their place at the end. */
export const orderCertificates = (ids: string[]) =>
  change((list) => {
    const rank = new Map(ids.map((id, i) => [id, i]))
    const at = (c: Certificate) => rank.get(c.id) ?? ids.length
    const next = [...list].sort((a, b) => at(a) - at(b))
    return { list: next, result: next }
  })

const cachedList = unstable_cache(listAll, ['certificates'], { tags: [CERTIFICATES_TAG], revalidate: 21_600 })

/** Certificates for the public page. Empty until storage is set up. */
export async function getPublicCertificates(): Promise<Certificate[]> {
  if (!storageReady()) return []
  try {
    return (await cachedList()).filter((c) => !c.hidden)
  } catch (err) {
    // At build time an unreachable store must not block a deploy. Later, throwing makes
    // Next keep serving the last good page instead of one with the section missing.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err
    console.error('[certificates] store unavailable during build:', err)
    return []
  }
}
