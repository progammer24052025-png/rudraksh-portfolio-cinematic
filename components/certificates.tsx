import type { Certificate } from '@/lib/certificates'
import { CertificateForge } from './certificate-forge'
import { SectionHeading } from './section-heading'

/** Certificates added from /admin. The section stays away until there is at least one. */
export function Certificates({ items }: { items: Certificate[] }) {
  if (items.length === 0) return null
  return (
    <section id="certificates" aria-labelledby="certificates-title" className="relative overflow-x-clip px-3 py-20 md:px-6 md:py-28">
      <SectionHeading eyebrow="Earned along the way" title="Certificates" id="certificates-title">
        {items.length > 1 && 'Pick a plate and the last one burns away.'}
      </SectionHeading>
      <CertificateForge items={items} />
    </section>
  )
}
