'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { PORTFOLIO } from '@/lib/portfolio-data'
import { ParticlePortrait } from './particle-portrait'

/**
 * Hero: three scroll-driven scenes.
 *  1. Intro: the portrait assembles from particles, a giant name sits over
 *     it, and a rotating "I build …" pill says what I do.
 *  2–3. Story beats that crossfade to other poses as you scroll.
 * Swap a photo by changing its `src` below; nothing else depends on it.
 */

const SCENES = [
  { src: '/images/pose-1.png', line: '', sub: '', accent: '', side: 'left' as const },
  { src: '/images/pose-3.png', line: 'AI ASSISTS.', sub: 'I ARCHITECT.', accent: 'the craft', side: 'left' as const },
  { src: '/images/pose-5.png', line: 'WATCH ME', sub: 'SHIP IT', accent: 'the promise', side: 'right' as const },
]
const N = SCENES.length

const ROLES = ['AI products', 'full-stack apps', 'desktop assistants', 'tools for real businesses']

function sceneWindow(i: number) {
  const seg = 1 / N
  const start = i * seg
  const end = start + seg
  const fade = seg * 0.3
  if (i === 0) return { at: [start, end - fade, end], op: [1, 1, 0] }
  if (i === N - 1) return { at: [start, start + fade, end], op: [0, 1, 1] }
  return { at: [start, start + fade, end - fade, end], op: [0, 1, 1, 0] }
}

function RotatingRole() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % ROLES.length), 2400)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="relative inline-flex h-[1.5em] min-w-[10ch] -rotate-2 items-center overflow-hidden rounded-full border border-primary/60 bg-primary/10 px-4 align-middle shadow-[0_0_30px_oklch(0.77_0.17_162/0.25)]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={ROLES[i]}
          initial={{ y: '110%' }}
          animate={{ y: 0 }}
          exit={{ y: '-110%' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="block whitespace-nowrap text-primary"
        >
          {ROLES[i]}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{ROLES.join(', ')}</span>
    </span>
  )
}

function Figure({
  progress,
  index,
  intro,
  onIntroDone,
}: {
  progress: MotionValue<number>
  index: number
  intro?: boolean
  onIntroDone?: () => void
}) {
  const scene = SCENES[index]
  const { at, op } = sceneWindow(index)
  const opacity = useTransform(progress, at, op)
  const seg = 1 / N
  const scale = useTransform(progress, [index * seg, (index + 1) * seg], [1.01, 1.07])
  const y = useTransform(progress, [index * seg, (index + 1) * seg], ['1%', '-1%'])
  const [revealed, setRevealed] = useState(!intro)

  return (
    <motion.div
      style={{ opacity, scale, y }}
      // Blend the whole figure group: pure-black photo background melts into the page
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto h-[74vh] w-full max-w-xl mix-blend-lighten md:h-[88vh]"
    >
      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage: 'radial-gradient(75% 95% at 50% 70%, black 48%, transparent 78%)',
          maskImage: 'radial-gradient(75% 95% at 50% 70%, black 48%, transparent 78%)',
        }}
      >
        <Image
          src={scene.src}
          alt={index === 0 ? 'Portrait of Rudraksh Patel' : ''}
          fill
          priority={index === 0}
          sizes="(min-width: 768px) 576px, 100vw"
          className={`object-contain object-bottom transition-opacity duration-700 [filter:brightness(0.94)_contrast(1.22)_saturate(1.05)] ${revealed ? 'opacity-100' : 'opacity-0'}`}
        />
        {intro && (
          <div className={`absolute inset-0 transition-opacity duration-700 ${revealed ? 'opacity-0' : 'opacity-100'}`}>
            <ParticlePortrait
              src={scene.src}
              onDone={() => {
                setRevealed(true)
                onIntroDone?.()
              }}
            />
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background via-background/60 to-transparent" />
    </motion.div>
  )
}

function StoryText({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const scene = SCENES[index]
  const { at, op } = sceneWindow(index)
  const opacity = useTransform(progress, at, op)
  const seg = 1 / N
  const dir = scene.side === 'left' ? 1 : -1
  const textY = useTransform(progress, [index * seg, (index + 1) * seg], ['10%', '-10%'])
  const textX = useTransform(progress, [index * seg, (index + 1) * seg], [`${3 * dir}%`, `${-3 * dir}%`])
  const sideClasses =
    scene.side === 'left' ? 'left-5 items-start text-left md:left-14' : 'right-5 items-end text-right md:right-14'

  return (
    <motion.div
      style={{ opacity, y: textY, x: textX }}
      aria-hidden="true"
      className={`absolute top-[42%] z-20 flex max-w-[46vw] -translate-y-1/2 flex-col gap-4 md:gap-5 ${sideClasses}`}
    >
      <span className="font-cursive text-2xl leading-none text-primary md:text-4xl">{scene.accent}</span>
      <span className="font-display block text-[8.5vw] leading-[1.15] tracking-wide text-foreground md:text-[6vw]">
        {scene.line}
      </span>
      <span className="font-display block text-[8.5vw] leading-[1.15] tracking-wide text-primary [text-shadow:0_0_40px_oklch(0.7_0.17_160/0.4)] md:text-[6vw]">
        {scene.sub}
      </span>
      <span className="mt-1 border-l-2 border-primary pl-3 text-[10px] tracking-[0.4em] text-muted-foreground">
        SCENE 0{index + 1} / 0{N}
      </span>
    </motion.div>
  )
}

export function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })
  const [introDone, setIntroDone] = useState(false)

  const barScale = useTransform(progress, [0, 1], [0, 1])
  const glowOpacity = useTransform(progress, [0, 0.5, 1], [0.25, 0.5, 0.3])
  const introOpacity = useTransform(progress, [0, 0.18], [1, 0])
  const nameY = useTransform(progress, [0, 0.3], ['0%', '30%'])
  const nameScale = useTransform(progress, [0, 0.3], [1, 1.08])

  return (
    <section id="top" ref={ref} className="relative h-[300vh]">
      {/* bg-background gives the blended figures a backdrop to blend against */}
      <div className="sticky top-0 h-screen overflow-hidden bg-background">
        <motion.div
          style={{ opacity: glowOpacity }}
          aria-hidden="true"
          className="absolute left-1/2 top-[58%] size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[140px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 [background:radial-gradient(120%_90%_at_50%_50%,transparent_65%,oklch(0.13_0.004_160/0.7)_100%)]"
        />

        {SCENES.map((_, i) => (
          <Figure key={i} progress={progress} index={i} intro={i === 0} onIntroDone={() => setIntroDone(true)} />
        ))}
        {SCENES.map((_, i) => (i === 0 ? null : <StoryText key={i} progress={progress} index={i} />))}

        {/* Giant name over the portrait */}
        <motion.div
          style={{ opacity: introOpacity, y: nameY, scale: nameScale }}
          className="pointer-events-none absolute inset-x-0 bottom-[9vh] z-20 text-center md:bottom-[6vh]"
        >
          <h1 className="font-display text-[21vw] leading-[0.85] tracking-tight md:text-[17vw]">
            <motion.span
              // Visible from first paint (no opacity fade) so it counts for LCP immediately
              initial={{ y: 40, letterSpacing: '0.2em' }}
              animate={introDone ? { y: 0, letterSpacing: '0em' } : {}}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="block bg-gradient-to-b from-foreground via-foreground/90 to-foreground/20 bg-clip-text text-transparent"
            >
              RUDRAKSH
            </motion.span>
            <span className="sr-only"> Patel, {PORTFOLIO.role}</span>
          </h1>
        </motion.div>

        {/* Status line */}
        <div className="absolute left-0 top-20 z-30 flex items-center gap-3 px-5 md:top-24 md:px-10">
          <span className="inline-block size-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
          <span className="text-xs tracking-[0.3em] text-primary">OPEN TO INTERNSHIPS &amp; ROLES</span>
          <span className="hidden text-xs tracking-[0.3em] text-muted-foreground md:inline">
            # {PORTFOLIO.role.toUpperCase()}
          </span>
        </div>

        {/* Intro copy: who + what + CTAs */}
        <motion.div
          style={{ opacity: introOpacity }}
          className="absolute left-5 top-[18%] z-30 max-w-[88vw] md:left-14 md:top-[30%] md:max-w-md"
        >
          <motion.div
            initial={{ y: 16 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="font-cursive text-3xl text-primary md:text-4xl">hi, I&apos;m Rudraksh Patel</span>
            <p className="mt-3 text-xl leading-snug text-foreground md:text-2xl">
              I build <RotatingRole />
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-foreground/75">{PORTFOLIO.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#labs"
                className="pointer-events-auto bg-primary px-5 py-3 text-xs font-medium tracking-[0.25em] text-primary-foreground shadow-[0_0_30px_oklch(0.7_0.17_160/0.35)] transition-transform hover:scale-105"
              >
                SEE MY WORK
              </a>
              <a
                href="#signal"
                className="pointer-events-auto border border-foreground/30 bg-background/40 px-5 py-3 text-xs tracking-[0.25em] text-foreground backdrop-blur-sm transition-colors hover:border-primary hover:text-primary"
              >
                CONTACT
              </a>
              {PORTFOLIO.resume && (
                <a
                  href={PORTFOLIO.resume}
                  download
                  className="pointer-events-auto border border-primary/60 px-5 py-3 text-xs tracking-[0.25em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  RESUME ↓
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>

        {/* Film progress bar */}
        <div className="absolute inset-x-0 bottom-12 z-30 px-5 md:px-10" aria-hidden="true">
          <div className="h-px w-full bg-border">
            <motion.div
              style={{ scaleX: barScale }}
              className="h-px origin-left bg-primary shadow-[0_0_8px_oklch(0.7_0.17_160/0.8)]"
            />
          </div>
        </div>

        {/* Skills marquee */}
        <div className="absolute inset-x-0 bottom-0 z-30 overflow-hidden border-t border-border bg-background/80 py-3 backdrop-blur-sm">
          <div className="animate-marquee flex w-max gap-8" aria-hidden="true">
            {[...PORTFOLIO.skills, ...PORTFOLIO.skills].map((s, i) => (
              <span key={i} className="flex items-center gap-8 text-xs tracking-[0.3em] text-muted-foreground">
                <span className="text-primary">/</span>
                {s.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
