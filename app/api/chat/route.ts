import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from 'ai'
import { google } from '@ai-sdk/google'
import { JARVIS_SYSTEM_PROMPT } from '@/lib/portfolio-data'
import { getPublicCertificates } from '@/lib/certificate-store'
import { formatDate } from '@/lib/certificates'
import { getJarvisContext } from '@/lib/jarvis-context'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const maxDuration = 30

// Abuse guards: Jarvis only answers questions about the portfolio, so real
// visitors never come close to these.
const PER_MINUTE = 8
const PER_DAY = 60
const MAX_MESSAGES = 20
const MAX_CHARS_PER_MESSAGE = 1000

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })

export async function POST(req: Request) {
  const ip = clientIp(req)
  for (const [limit, windowMs] of [
    [PER_MINUTE, 60_000],
    [PER_DAY, 86_400_000],
  ] as const) {
    const r = rateLimit(`${ip}:${windowMs}`, limit, windowMs)
    if (!r.ok) {
      return json(
        429,
        { error: 'Jarvis needs a breather. Try again in a little while, or just email Rudraksh.' },
        { 'Retry-After': String(r.retryAfter) },
      )
    }
  }

  let messages: UIMessage[]
  try {
    ;({ messages } = await req.json())
  } catch {
    return json(400, { error: 'Invalid request.' })
  }
  if (!Array.isArray(messages) || messages.length === 0) return json(400, { error: 'Invalid request.' })

  // Keep only the recent conversation and cap message size
  messages = messages.slice(-MAX_MESSAGES)
  const tooLong = messages.some((m) =>
    m.parts?.some((p) => p.type === 'text' && p.text.length > MAX_CHARS_PER_MESSAGE),
  )
  if (tooLong) return json(413, { error: 'That message is a bit long for Jarvis. Keep it under 1,000 characters.' })

  // Get dynamic portfolio context for RAG-like behavior
  const certificates = await getPublicCertificates().catch(() => [])
  const portfolioContext =
    getJarvisContext() +
    (certificates.length
      ? `\nCERTIFICATES:\n${certificates.map((c) => `- ${c.title}, ${c.issuer} (${formatDate(c.date)})${c.verifyUrl ? ` Verify: ${c.verifyUrl}` : ''}`).join('\n')}\n`
      : '')

  // Combine system prompt with dynamic context
  const systemPrompt = `${JARVIS_SYSTEM_PROMPT}

DYNAMIC WEBSITE CONTEXT:
${portfolioContext}`

  try {
    const result = streamText({
      model: google('gemini-3.6-flash'),
      system: systemPrompt,
      messages: await convertToModelMessages(messages),
      temperature: 0.7,
      maxOutputTokens: 500,
    })

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        onError: (error) => {
          console.error('[Jarvis] Chat error:', error)
          return 'Jarvis encountered an issue. Please try again.'
        },
      }),
    })
  } catch (error) {
    console.error('[Jarvis] API Error:', error)
    return new Response(
      JSON.stringify({
        error: 'Jarvis is temporarily unavailable. Please check your Gemini API configuration.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )
  }
}
