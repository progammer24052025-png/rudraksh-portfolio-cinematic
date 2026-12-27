import { adminChange, fail, readImageField } from '@/lib/admin-api'
import { deleteCertificate, editCertificate } from '@/lib/certificate-store'
import { parseFields } from '@/lib/certificates'

type Ctx = { params: Promise<{ id: string }> }
const GONE = 'That certificate no longer exists. Reload the page.'

/** Edit the details, and the image when a new one is sent */
export const PATCH = (req: Request, { params }: Ctx) =>
  adminChange(req, async () => {
    const { id } = await params
    const form = await req.formData()
    const parsed = parseFields(Object.fromEntries(form))
    if ('error' in parsed) return fail(400, parsed.error)
    const { image, error } = await readImageField(form)
    if (error) return fail(400, error)
    const certificate = await editCertificate(id, parsed.fields, image)
    return certificate ? Response.json({ certificate }) : fail(404, GONE)
  })

export const DELETE = (req: Request, { params }: Ctx) =>
  adminChange(req, async () => ((await deleteCertificate((await params).id)) ? Response.json({ ok: true }) : fail(404, GONE)))
