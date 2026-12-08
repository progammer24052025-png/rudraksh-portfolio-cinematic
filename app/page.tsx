import { SiteNav } from '@/components/site-nav'
import { Hero } from '@/components/hero'
import { StatsStrip } from '@/components/proof-strip'
import { MotionProvider } from '@/components/motion-provider'
import { Work } from '@/components/work'
import { About } from '@/components/about'
import { Services } from '@/components/services'
import { Skills } from '@/components/skills'
import { Journey } from '@/components/journey'
import { Contact } from '@/components/contact'
import { SiteFooter } from '@/components/site-footer'
import { JarvisChat } from '@/components/jarvis-lazy'
import { IntroLoader } from '@/components/intro-loader'
import { EmberField } from '@/components/ember-field'
import { SparkCursor } from '@/components/spark-cursor'

export default function Home() {
  return (
    <MotionProvider>
      <IntroLoader />
      <EmberField />
      <SiteNav />
      <main>
        <Hero />
        <StatsStrip />
        <Work />
        <About />
        <Services />
        <Skills />
        <Journey />
        <Contact />
      </main>
      <SiteFooter />
      <JarvisChat />
      <SparkCursor />
    </MotionProvider>
  )
}
