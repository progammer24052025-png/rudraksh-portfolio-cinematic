/**
 * Small sliding-window rate limiter kept in memory.
 *
 * Good enough to stop casual abuse of the Jarvis endpoint: each serverless
 * instance keeps its own window, so the real limit is "N per instance".
 * For a hard global limit, swap this for Upstash Redis / Vercel KV.
 */
type Window = number[]
const hits = new Map<string, Window>()

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) {
    hits.set(key, recent)
    return { ok: false as const, retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) }
  }
  recent.push(now)
  hits.set(key, recent)
  // Keep memory bounded
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  }
  return { ok: true as const }
}

export function clientIp(req: Request) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}
