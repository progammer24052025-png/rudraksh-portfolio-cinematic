import { SiteNav } from '@/components/site-nav'
import { Hero } from '@/components/hero'
import { StatsStrip } from '@/components/proof-strip'
import { MotionProvider } from '@/components/motion-provider'
import { Work } from '@/components/work'
import { About } from '@/components/about'
import { Services } from '@/components/services'
import { Skills } from '@/components/skills'
import { Certificates } from '@/components/certificates'
import { getPublicCertificates } from '@/lib/certificate-store'
import { Journey } from '@/components/journey'
import { Contact } from '@/components/contact'
import { SiteFooter } from '@/components/site-footer'
import { JarvisChat } from '@/components/jarvis-lazy'
import { IntroLoader } from '@/components/intro-loader'
import { EmberField } from '@/components/ember-field'
import { SparkCursor } from '@/components/spark-cursor'

export default async function Home() {
  const certificates = await getPublicCertificates()
  return (
    <MotionProvider>
      <IntroLoader />
      <EmberField />
      <SiteNav hasCertificates={certificates.length > 0} />
      <main>
        <Hero />
        <StatsStrip />
        <Work />
        <About />
        <Services />
        <Skills />
        <Certificates items={certificates} />
        <Journey />
        <Contact />
      </main>
      <SiteFooter />
      <JarvisChat />
      <SparkCursor />
    </MotionProvider>
  )
}
