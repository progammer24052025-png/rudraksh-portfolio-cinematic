import { SiteNav } from '@/components/site-nav'
import { Hero } from '@/components/hero'
import { StatsStrip } from '@/components/proof-strip'
import { MotionProvider } from '@/components/motion-provider'
import { Services } from '@/components/services'
import { Skills } from '@/components/skills'
import { Work } from '@/components/work'
import { Journey } from '@/components/journey'
import { Finale } from '@/components/finale'
import { JarvisChat } from '@/components/jarvis-chat'

export default function Home() {
  return (
    <MotionProvider>
      <SiteNav />
      <main>
        <Hero />
        <StatsStrip />
        <Services />
        <Work />
        <Skills />
        <Journey />
        <Finale />
      </main>
      <JarvisChat />
    </MotionProvider>
  )
}
