import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

/**
 * One-person admin login. Set ADMIN_PASSWORD (12+ characters) in Vercel and .env.local.
 * The session is a signed cookie, so there is nothing to store. The signing key comes from
 * the password: changing the password signs every device out.
 */
const COOKIE = 'admin_session'
const MAX_AGE = 60 * 60 * 12
export const MIN_PASSWORD = 12

const password = () => {
  const p = process.env.ADMIN_PASSWORD
  return p && p.length >= MIN_PASSWORD ? p : null
}
export const adminReady = () => password() !== null

const sha = (s: string) => createHash('sha256').update(s).digest()
const sign = (value: string, p: string) => createHmac('sha256', sha(`portfolio-admin:${p}`)).update(value).digest('base64url')

export function checkPassword(input: unknown) {
  const p = password()
  return p !== null && typeof input === 'string' && timingSafeEqual(sha(input), sha(p))
}

export async function startSession() {
  const p = password()
  if (!p) throw new Error('ADMIN_PASSWORD is not set')
  const expires = String(Date.now() + MAX_AGE * 1000)
  ;(await cookies()).set(COOKIE, `${expires}.${sign(expires, p)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export const endSession = async () => (await cookies()).delete(COOKIE)

export async function isAdmin() {
  const p = password()
  const raw = (await cookies()).get(COOKIE)?.value
  if (!p || !raw) return false
  const [expires, mac] = raw.split('.')
  if (!expires || !mac || !(Number(expires) > Date.now())) return false
  return timingSafeEqual(sha(mac), sha(sign(expires, p)))
}

/** Blocks requests that another website makes a signed-in browser send. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin')
  try {
    return origin !== null && new URL(origin).host === req.headers.get('host')
  } catch {
    return false
  }
}
