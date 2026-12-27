'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'
import { ArrowUpRight, Star, X } from 'lucide-react'
import type { Project } from '@/lib/github'
import { DeviceMockup } from './device-mockup'
import { makeRail, type V3 } from '@/lib/rail'

export type DeckProject = Project & { updated: string | null }

function Card({ project, index, onOpen }: { project: DeckProject; index: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(180deg,#1f1313,#120b0b)] text-left shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.08)] transition-colors hover:border-primary/60"
    >
      <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/10 bg-black">
        {project.images.desktop && (
          <Image
            src={project.images.desktop}
            alt={`${project.title}: screenshot of the live app`}
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-top opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        {project.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-primary-strong px-2 py-0.5 text-[9px] font-semibold tracking-[0.15em] text-primary-foreground">
            {project.badge.toUpperCase()}
          </span>
        )}
      </div>
      <div className="relative flex flex-1 flex-col gap-1.5 p-4 md:p-5">
        <span className="pointer-events-none absolute -top-2 right-3 font-display text-6xl leading-none text-white/[0.06] md:text-7xl">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="font-display text-lg leading-tight text-foreground transition-colors group-hover:text-primary md:text-xl">
          {project.title}
        </h3>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground md:text-sm">{project.tagline}</p>
        <p className="mt-auto pt-2 text-[10px] tracking-[0.18em] text-foreground/60">
          {project.stack.slice(0, 3).join(' · ').toUpperCase()}
        </p>
      </div>
    </button>
  )
}

function Detail({ project, onClose }: { project: DeckProject; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const still = useMotionValue(0.5)
  const isRelease = project.live?.includes('/releases/')

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm md:items-center md:p-8"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-detail-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass relative max-h-[92svh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-background/90 p-5 md:p-8"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute right-4 top-4 z-10 rounded-full border border-white/15 p-2 text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <DeviceMockup images={project.images} title={project.title} progress={still} />
          <div>
            {project.badge && (
              <span className="text-[10px] font-semibold tracking-[0.25em] text-primary">{project.badge.toUpperCase()}</span>
            )}
            <h3 id="project-detail-title" className="mt-1 font-display text-3xl leading-tight text-foreground md:text-4xl">
              {project.title}
            </h3>
            <p className="mt-3 leading-relaxed text-foreground/85">{project.tagline}</p>

            {project.problem && (
              <div className="mt-6 border-l-2 border-primary pl-4">
                <h4 className="text-[10px] font-semibold tracking-[0.3em] text-primary">THE PROBLEM</h4>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{project.problem}</p>
              </div>
            )}
            {project.built && (
              <div className="mt-5">
                <h4 className="text-[10px] font-semibold tracking-[0.3em] text-primary">WHAT I BUILT</h4>
                <ul className="mt-2 flex flex-col gap-2">
                  {project.built.map((b) => (
                    <li key={b} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-1.5">
              {project.stack.map((t) => (
                <span key={t} className="rounded-full border border-white/12 px-2.5 py-1 text-[10px] tracking-[0.12em] text-foreground/75">
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {project.live && (
                <a
                  href={project.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glow-red flex items-center gap-2 rounded-full bg-primary-strong px-5 py-2.5 text-[11px] font-semibold tracking-[0.18em] text-primary-foreground transition-transform hover:scale-105"
                >
                  {isRelease ? 'DOWNLOAD APP' : 'LIVE DEMO'} <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              )}
              <a
                href={project.link?.href ?? project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-[11px] font-semibold tracking-[0.18em] text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {project.link?.label.toUpperCase() ?? 'SOURCE CODE'} <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
              <span className="flex items-center gap-3 text-[11px] tracking-[0.12em] text-muted-foreground">
                {project.stars > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="size-3" aria-hidden="true" />
                    {project.stars}
                  </span>
                )}
                {project.updated && <span>Updated {project.updated}</span>}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/**
 * The projects "rail": cards travel along a 3D racetrack path (far away → swinging
 * round the left → right past the camera → away to the right), always facing the
 * viewer, staggered one after another. At the end of the rail each card takes a
 * curved flight into its slot in the grid. Scroll drives everything.
 * World units match a camera at z = 9 with a 42° vertical field of view.
 */
const CAM_Z = 9
const FOV = 42
const CARD_W = 3.4
const SPACING = 0.13
const RAIL_SPAN = 1.7
const FLY_SPAN = 0.35
const HOLD = 0.12
const RAIL_PTS: V3[] = [
  [0, 3, -60], [-10, 2, -34], [-12, 0.5, -14], [-7, -0.4, -1], [0, -0.8, 3.2],
  [7, -0.4, -1], [12, 0.6, -12], [9, 1.6, -26], [2, 2.2, -34],
]
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

function RailDeck({
  cards,
  header,
  onOpen,
}: {
  cards: DeckProject[]
  header?: React.ReactNode
  onOpen: (p: DeckProject) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const track = trackRef.current
    const scene = sceneRef.current
    const grid = gridRef.current
    if (!track || !scene || !grid) return
    const n = cards.length
    const rail = makeRail(RAIL_PTS)
    const total = RAIL_SPAN + FLY_SPAN + (n - 1) * SPACING + HOLD
    let unit = 100 // px per world unit at z = 0
    let cells: { x: number; y: number; w: number }[] = []
    let target = 0
    let p = 0
    let raf = 0

    const measure = () => {
      const vh = scene.offsetHeight
      unit = vh / (2 * CAM_Z * Math.tan(((FOV / 2) * Math.PI) / 180))
      scene.style.perspective = `${(CAM_Z * unit).toFixed(1)}px`
      const sr = scene.getBoundingClientRect()
      const cx = sr.left + sr.width / 2
      const cy = sr.top + sr.height / 2
      // Untransformed grid slots, relative to the scene centre (= camera axis)
      cells = itemRefs.current.map((el) => {
        if (!el) return { x: 0, y: 0, w: 1 }
        const slot = el.parentElement!.getBoundingClientRect()
        return { x: slot.left + slot.width / 2 - cx, y: slot.top + slot.height / 2 - cy, w: slot.width }
      })
    }
    const onScroll = () => {
      const r = track.getBoundingClientRect()
      target = clamp01(-r.top / (r.height - window.innerHeight))
    }

    const frame = () => {
      p += (target - p) * 0.14
      for (let i = 0; i < n; i++) {
        const el = itemRefs.current[i]
        const cell = cells[i]
        if (!el || !cell) continue
        const local = p * total - i * SPACING
        const railT = clamp01(local / RAIL_SPAN)
        const fly = clamp01((local - RAIL_SPAN) / FLY_SPAN)
        const opacity = local <= 0 ? 0 : Math.min(1, local / 0.12)

        // Position on the rail (world) → px relative to the camera axis
        const w = rail.pointAt(railT)
        const railPx: V3 = [w[0] * unit, -w[1] * unit, w[2] * unit]
        // Face the viewer while following the curve
        const tg = rail.tangentAt(railT)
        let yaw = Math.atan2(-tg[2], tg[0])
        if (Math.cos(yaw) < 0) yaw += Math.PI
        if (yaw > Math.PI) yaw -= Math.PI * 2
        const railScale = (CARD_W * unit) / cell.w

        // Curved flight (quadratic Bézier) from the rail's end into the grid slot
        const slot: V3 = [cell.x, cell.y, 0]
        const ctrl: V3 = [(railPx[0] + slot[0]) / 2, (railPx[1] + slot[1]) / 2 - 0.15 * scene.offsetHeight, railPx[2] * 0.3]
        const a = 1 - fly
        const pos: V3 = [
          a * a * railPx[0] + 2 * a * fly * ctrl[0] + fly * fly * slot[0],
          a * a * railPx[1] + 2 * a * fly * ctrl[1] + fly * fly * slot[1],
          a * a * railPx[2] + 2 * a * fly * ctrl[2] + fly * fly * slot[2],
        ]
        const rotY = yaw * (1 - fly)
        const roll = Math.sin(Math.PI * fly) * 0.18 * (cell.x >= 0 ? 1 : -1)
        const scale = railScale + (1 - railScale) * fly

        el.style.transform =
          `translate3d(${(pos[0] - cell.x).toFixed(1)}px,${(pos[1] - cell.y).toFixed(1)}px,${pos[2].toFixed(1)}px) ` +
          `rotateY(${rotY.toFixed(4)}rad) rotateZ(${roll.toFixed(4)}rad) scale(${scale.toFixed(4)})`
        el.style.opacity = opacity.toFixed(3)
        el.style.pointerEvents = opacity > 0.3 ? '' : 'none'
      }
      if (Math.abs(target - p) > 0.0003) raf = requestAnimationFrame(frame)
      else raf = 0
    }
    const kick = () => {
      onScroll()
      if (!raf) raf = requestAnimationFrame(frame)
    }

    measure()
    onScroll()
    p = target
    raf = requestAnimationFrame(frame)
    const ro = new ResizeObserver(() => {
      measure()
      kick()
    })
    ro.observe(scene)
    window.addEventListener('scroll', kick, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('scroll', kick)
    }
  }, [cards.length])

  return (
    <div ref={trackRef} className="relative h-[520vh] overflow-x-clip">
      <div ref={sceneRef} className="sticky top-0 h-screen overflow-hidden" style={{ perspectiveOrigin: '50% 50%' }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 pt-24">{header}</div>
        {/* Grid slots: the cards' final layout (and their measuring frame) */}
        <div
          ref={gridRef}
          className="absolute inset-x-0 bottom-[5vh] top-[29vh] mx-auto grid max-w-[50rem] grid-cols-3 content-center gap-4 px-6"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {cards.map((p, i) => (
            <div key={p.repo} style={{ transformStyle: 'preserve-3d' }}>
              <div
                ref={(el) => {
                  itemRefs.current[i] = el
                }}
                className="will-change-transform"
                style={{ opacity: 0 }}
              >
                <Card project={p} index={i} onOpen={() => onOpen(p)} />
              </div>
            </div>
          ))}
        </div>
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[10px] tracking-[0.3em] text-muted-foreground">
          SCROLL TO EXPLORE · CLICK A CARD
        </p>
      </div>
    </div>
  )
}

export function ProjectDeck({ projects, header }: { projects: DeckProject[]; header?: React.ReactNode }) {
  const reduce = useReducedMotion()
  const [wide, setWide] = useState(false)
  const [open, setOpen] = useState<DeckProject | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const set = () => setWide(mq.matches)
    set()
    mq.addEventListener('change', set)
    return () => mq.removeEventListener('change', set)
  }, [])

  const cards = projects.slice(0, 6)

  return (
    <>
      {wide && !reduce ? (
        <RailDeck cards={cards} header={header} onOpen={setOpen} />
      ) : (
        <>
          {header}
          <div className="mx-auto mt-12 grid max-w-6xl gap-4 px-3 sm:grid-cols-2 md:px-6 lg:grid-cols-3">
            {cards.map((p, i) => (
              <motion.div
                key={p.repo}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.06 }}
              >
                <Card project={p} index={i} onOpen={() => setOpen(p)} />
              </motion.div>
            ))}
          </div>
        </>
      )}

      <AnimatePresence>{open && <Detail project={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  )
}
