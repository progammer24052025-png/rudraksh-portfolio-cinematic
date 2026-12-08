import { clientIp, rateLimit } from '@/lib/rate-limit'

/**
 * Contact form → email via Resend (https://resend.com, free tier).
 * Set RESEND_API_KEY and CONTACT_TO_EMAIL in Vercel. Without them this
 * returns 501 and the form falls back to opening the visitor's email app.
 */
const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL
  if (!key || !to) return json(501, { error: 'not-configured' })

  const ip = clientIp(req)
  if (!rateLimit(`contact:${ip}`, 3, 600_000).ok) {
    return json(429, { error: 'Too many messages. Please try again in a few minutes, or email directly.' })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Invalid request.' })
  }
  // Honeypot: real people never fill this hidden field
  if (clean(body.company, 200)) return json(200, { ok: true })

  const name = clean(body.name, 100)
  const email = clean(body.email, 200)
  const message = clean(body.message, 4000)
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: 'Please fill in your name, a valid email and a message.' })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Portfolio <onboarding@resend.dev>',
      to: [to],
      reply_to: email,
      subject: `Portfolio message from ${name}`,
      html: `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) wrote:</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    }),
  })
  if (!res.ok) {
    console.error('[contact] Resend error', res.status, await res.text().catch(() => ''))
    return json(502, { error: 'Could not send right now. Please email directly.' })
  }
  return json(200, { ok: true })
}
