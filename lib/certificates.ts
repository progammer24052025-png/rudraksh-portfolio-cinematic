/** Shape and validation shared by the admin panel, the API and the public section. */
export type Certificate = {
  id: string
  title: string
  issuer: string
  /** 'YYYY-MM' */
  date: string
  credentialId?: string
  /** https link where anyone can check the certificate */
  verifyUrl?: string
  /** One line on what it covers */
  note?: string
  /** File name in storage, served from /certificates/media/<file> */
  file: string
  width: number
  height: number
  /** Hidden certificates stay in the admin panel only */
  hidden?: boolean
}

export type CertificateFields = Pick<Certificate, 'title' | 'issuer' | 'date' | 'credentialId' | 'verifyUrl' | 'note' | 'hidden'>

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024
export const LIMITS = { title: 120, issuer: 80, credentialId: 80, verifyUrl: 500, note: 220 }

export const mediaUrl = (c: Pick<Certificate, 'file'>) => `/certificates/media/${c.file}`

export const formatDate = (date: string) => {
  const [y, m] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** Returns clean fields, or a message the person filling in the form can act on. */
export function parseFields(raw: Record<string, unknown>): { fields: CertificateFields } | { error: string } {
  const text = (k: keyof typeof LIMITS) => (typeof raw[k] === 'string' ? (raw[k] as string).trim().slice(0, LIMITS[k]) : '')
  const title = text('title')
  const issuer = text('issuer')
  const date = typeof raw.date === 'string' ? raw.date : ''
  if (!title) return { error: 'Add the certificate title.' }
  if (!issuer) return { error: 'Add who issued the certificate.' }
  if (!/^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(date)) return { error: 'Pick the month and year it was issued.' }

  const verifyUrl = text('verifyUrl')
  if (verifyUrl) {
    let ok = false
    try {
      ok = new URL(verifyUrl).protocol === 'https:'
    } catch {}
    if (!ok) return { error: 'The verification link must be a full address starting with https://' }
  }
  return {
    fields: {
      title,
      issuer,
      date,
      credentialId: text('credentialId') || undefined,
      verifyUrl: verifyUrl || undefined,
      note: text('note') || undefined,
      hidden: raw.hidden === true || raw.hidden === 'true' || undefined,
    },
  }
}
