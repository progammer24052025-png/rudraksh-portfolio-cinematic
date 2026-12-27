import { adminReady, checkPassword, endSession, sameOrigin, startSession } from '@/lib/admin-auth'
import { fail } from '@/lib/admin-api'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'This request came from another site.')
  if (!adminReady()) return fail(503, 'Set ADMIN_PASSWORD first.')
  const mine = rateLimit(`admin:${clientIp(req)}`, 5, 600_000)
  if (!mine.ok || !rateLimit('admin:all', 40, 600_000).ok) {
    return fail(429, 'Too many attempts. Wait 10 minutes, then try again.')
  }
  const body = await req.json().catch(() => null)
  if (!checkPassword(body?.password)) return fail(401, 'Wrong password.')
  await startSession()
  return Response.json({ ok: true })
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'This request came from another site.')
  await endSession()
  return Response.json({ ok: true })
}
