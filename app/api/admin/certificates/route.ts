import { adminChange, fail, readImageField } from '@/lib/admin-api'
import { addCertificate, orderCertificates } from '@/lib/certificate-store'
import { parseFields } from '@/lib/certificates'

/** Add a certificate */
export const POST = (req: Request) =>
  adminChange(req, async () => {
    const form = await req.formData()
    const parsed = parseFields(Object.fromEntries(form))
    if ('error' in parsed) return fail(400, parsed.error)
    const { image, error } = await readImageField(form)
    if (error) return fail(400, error)
    if (!image) return fail(400, 'Add the certificate file.')
    return Response.json({ certificate: await addCertificate(parsed.fields, image) }, { status: 201 })
  })

/** Save a new order */
export const PUT = (req: Request) =>
  adminChange(req, async () => {
    const body = await req.json().catch(() => null)
    const ids = body?.ids
    if (!Array.isArray(ids) || ids.length > 1000 || !ids.every((i) => typeof i === 'string')) return fail(400, 'Invalid order.')
    return Response.json({ certificates: await orderCertificates(ids) })
  })
