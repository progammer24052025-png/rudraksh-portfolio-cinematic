'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { PORTFOLIO } from '@/lib/portfolio-data'
import { centroid, offsetPolygon, roundedPath, type Pt } from '@/lib/glass-geometry'
import { VenomButton } from './venom-button'

/**
 * Shattered-glass hero.
 * The card is cut into 7 thick glass shards. Each shard has:
 *   - a blurred shadow and a dark back plate set behind it in 3D (its thickness,
 *     visible whenever it tilts),
 *   - a face: a clipped copy of the scene (smoke + portrait) with rounded corners,
 *   - an overlay with an inner edge shadow, a specular rim and a bevel line.
 * Motion: shards assemble on load, the card tilts toward the mouse, shards near the
 * cursor lift out of line, and scrolling blows them apart. One rAF loop, no WebGL.
 */
const PHOTO = '/images/rudraksh-hero.webp'
const GAP = 3 // px between shards (thin, so the picture reads as one)
const RADIUS = 18 // px corner rounding
const DEPTH = 16 // px glass thickness

// Vertices (percent of the card). Cuts pass beside the head and across the collar.
const V: Record<string, Pt> = {
  // The face sits whole inside the b–c–m triangle; cuts pass either side of the head
  tl: [0, 0], a: [32, 0], b: [52, 0], c: [96, 0], tr: [100, 0],
  l: [0, 58], n: [46, 56], m: [73, 56], r: [100, 60],
  bl: [0, 100], d: [22, 100], e: [60, 100], br: [100, 100],
}
const SHARDS: Pt[][] = [
  [V.tl, V.a, V.n, V.l],
  [V.a, V.b, V.m, V.n],
  [V.b, V.c, V.m],
  [V.c, V.tr, V.r, V.m],
  [V.m, V.r, V.br, V.e, V.n],
  [V.l, V.n, V.d, V.bl],
  [V.n, V.e, V.d],
]

const MOTION = SHARDS.map((pts, i) => {
  const c = centroid(pts)
  const dx = c[0] - 50
  const dy = c[1] - 50
  const len = Math.hypot(dx, dy) || 1
  // Deterministic "random" per shard so server and client agree
  const r = (k: number) => ((((Math.sin((i + 1) * 12.9898 * k) * 43758.5453) % 1) + 1) % 1)
  return { c, dir: [dx / len, dy / len] as Pt, dist: 280 + r(1) * 260, rot: (r(2) - 0.5) * 50, tilt: (r(3) - 0.5) * 44 }
})

/** Is point p (percent coords) inside polygon pts? */
function inside(p: Pt, pts: Pt[]) {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function Scene({ priority }: { priority?: boolean }) {
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 bg-[#0c0707]">
        <div className="animate-smoke-a absolute -right-[10%] top-[-10%] h-[80%] w-[70%] rounded-full bg-[radial-gradient(closest-side,oklch(0.55_0.24_27/0.7),oklch(0.55_0.24_27/0.25)_45%,transparent)]" />
        <div className="animate-smoke-b absolute bottom-[-25%] right-[5%] h-[70%] w-[60%] rounded-full bg-[radial-gradient(closest-side,oklch(0.45_0.2_25/0.8),transparent)]" />
        <div className="animate-smoke-c absolute -left-[15%] bottom-[-20%] h-[60%] w-[55%] rounded-full bg-[radial-gradient(closest-side,oklch(0.4_0.18_25/0.55),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_20%_40%,oklch(0.08_0.01_20/0.9),transparent_70%)]" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[58%] mix-blend-lighten md:left-auto md:right-0 md:h-full md:w-[58%]">
        <Image
          src={PHOTO}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 768px) 680px, 100vw"
          className="object-contain object-bottom [filter:contrast(1.08)_saturate(1.05)]"
        />
      </div>
      {/* Glass sheen across the face */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(125deg,oklch(1_0_0/0.09),transparent_30%,transparent_65%,oklch(1_0_0/0.05))]"
      />
    </>
  )
}

type ShardGeo = { face: string; bevel: string; c: Pt }

export function Hero() {
  const cardRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const shardRefs = useRef<(HTMLDivElement | null)[]>([])
  const copyRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)

  // Card size in px: shard paths are built in pixels so corners stay round
  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      setSize((s) => (s && Math.abs(s.w - width) < 1 && Math.abs(s.h - height) < 1 ? s : { w: width, h: height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const geo = useMemo<ShardGeo[] | null>(() => {
    if (!size) return null
    const { w, h } = size
    return SHARDS.map((pct) => {
      const px = pct.map(([x, y]) => [(x / 100) * w, (y / 100) * h] as Pt)
      const face = offsetPolygon(px, GAP / 2)
      return {
        face: roundedPath(face, RADIUS),
        bevel: roundedPath(offsetPolygon(face, 7), RADIUS - 6),
        c: centroid(pct),
      }
    })
  }, [size])

  useEffect(() => {
    const card = cardRef.current
    if (!card || !geo) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shardRefs.current.forEach((el) => el && (el.style.opacity = '1'))
      return
    }

    const n = MOTION.length
    const cur = MOTION.map((s) => ({
      x: s.dir[0] * s.dist, y: s.dir[1] * s.dist, z: -140, rz: s.rot, rx: s.tilt, ry: -s.tilt * 0.6, o: 0,
    }))
    const tilt = { x: 0, y: 0 }
    let pointer: { x: number; y: number } | null = null // percent within the card
    // Drag: grab a shard, pull it out of the card; a spring snaps it back on release
    const spring = MOTION.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }))
    let drag: { i: number; id: number; x0: number; y0: number; x: number; y: number } | null = null
    let assemble = 1
    let assembleStart = 0
    let raf = 0
    let running = false

    const startAssemble = () => {
      if (!assembleStart) assembleStart = performance.now()
    }
    if ((window as Window & { __introDone?: boolean }).__introDone) startAssemble()
    else window.addEventListener('intro:done', startAssemble, { once: true })
    const fallback = window.setTimeout(startAssemble, 2500)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = card.getBoundingClientRect()
      pointer = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
    }
    const onLeave = () => {
      pointer = null
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      if ((e.target as HTMLElement).closest('a,button')) return
      const r = card.getBoundingClientRect()
      const p: Pt = [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]
      const i = SHARDS.findIndex((pts) => inside(p, pts))
      if (i < 0) return
      drag = { i, id: e.pointerId, x0: e.clientX - spring[i].x, y0: e.clientY - spring[i].y, x: e.clientX, y: e.clientY }
      card.setPointerCapture(e.pointerId)
      card.style.cursor = 'grabbing'
      e.preventDefault()
    }
    const onDrag = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        drag.x = e.clientX
        drag.y = e.clientY
      }
    }
    const onUp = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        drag = null
        card.style.cursor = ''
      }
    }
    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerleave', onLeave)
    card.addEventListener('pointerdown', onDown)
    card.addEventListener('pointermove', onDrag)
    card.addEventListener('pointerup', onUp)
    card.addEventListener('pointercancel', onUp)

    const tick = (now: number) => {
      if (!running) return
      if (assembleStart) {
        const t = Math.min((now - assembleStart) / 1400, 1)
        assemble = Math.pow(1 - t, 3)
      }
      const rect = card.getBoundingClientRect()
      const scroll = Math.min(Math.max(-rect.top / (rect.height * 0.85), 0), 1)
      const explode = Math.max(assemble, scroll)

      // Whole card leans toward the mouse so the glass thickness shows even at rest
      const tx = pointer ? (pointer.y - 50) * -0.09 : 0
      const ty = pointer ? (pointer.x - 50) * 0.12 : 0
      tilt.x += (tx - tilt.x) * 0.08
      tilt.y += (ty - tilt.y) * 0.08
      if (tiltRef.current) {
        tiltRef.current.style.transform = `rotateX(${(tilt.x + 4).toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`
      }

      for (let i = 0; i < n; i++) {
        const s = MOTION[i]
        let x = s.dir[0] * s.dist * explode
        let y = s.dir[1] * s.dist * explode
        let z = -140 * explode
        const rz = s.rot * explode
        let rx = s.tilt * explode
        let ry = -s.tilt * 0.6 * explode

        // Shards near the cursor lift out of the card and tilt away from it
        if (pointer && explode < 0.5) {
          const dx = s.c[0] - pointer.x
          const dy = s.c[1] - pointer.y
          const d = Math.hypot(dx, dy) || 1
          const k = Math.max(0, 1 - d / 42) ** 2
          x += (dx / d) * 22 * k
          y += (dy / d) * 22 * k
          z += 70 * k
          rx += (dy / d) * -12 * k
          ry += (dx / d) * 12 * k
        }
        const o = assembleStart ? Math.max(0, 1 - Math.max(0, explode - 0.35) * 1.5) : 0

        // Drag spring: follow the pointer while held, bounce back home when released
        const sp = spring[i]
        const held = drag && drag.i === i
        const gx = held ? drag!.x - drag!.x0 : 0
        const gy = held ? drag!.y - drag!.y0 : 0
        const k = held ? 0.35 : 0.09
        sp.vx = (sp.vx + (gx - sp.x) * k) * (held ? 0.55 : 0.82)
        sp.vy = (sp.vy + (gy - sp.y) * k) * (held ? 0.55 : 0.82)
        sp.x += sp.vx
        sp.y += sp.vy
        const pulled = Math.min(1, Math.hypot(sp.x, sp.y) / 160)
        z += 90 * pulled
        rx += -sp.vy * 0.6
        ry += sp.vx * 0.6

        const c = cur[i]
        c.x += (x - c.x) * 0.14
        c.y += (y - c.y) * 0.14
        c.z += (z - c.z) * 0.14
        c.rz += (rz - c.rz) * 0.14
        c.rx += (rx - c.rx) * 0.14
        c.ry += (ry - c.ry) * 0.14
        c.o += (o - c.o) * 0.2
        const el = shardRefs.current[i]
        if (el) {
          el.style.transform = `translate3d(${(c.x + sp.x).toFixed(2)}px,${(c.y + sp.y).toFixed(2)}px,${c.z.toFixed(2)}px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) rotateZ(${c.rz.toFixed(2)}deg)`
          el.style.opacity = c.o.toFixed(3)
        }
      }

      const copy = copyRef.current
      if (copy) {
        copy.style.opacity = String(Math.max(0, 1 - scroll * 1.4))
        copy.style.transform = `translate3d(0,${(-scroll * 60).toFixed(1)}px,0)`
      }
      raf = requestAnimationFrame(tick)
    }

    // Only animate while the hero is on screen
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      running = entry.isIntersecting
      if (running) raf = requestAnimationFrame(tick)
    })
    io.observe(card)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      io.disconnect()
      clearTimeout(fallback)
      window.removeEventListener('intro:done', startAssemble)
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerleave', onLeave)
      card.removeEventListener('pointerdown', onDown)
      card.removeEventListener('pointermove', onDrag)
      card.removeEventListener('pointerup', onUp)
      card.removeEventListener('pointercancel', onUp)
    }
  }, [geo])

  return (
    <section id="top" className="relative overflow-x-clip px-3 pb-4 pt-[5.5rem] md:px-6 md:pt-24">
      <div
        ref={cardRef}
        className="relative mx-auto h-[calc(100svh-6.5rem)] max-h-[860px] min-h-[600px] max-w-6xl md:h-[calc(100svh-7.5rem)]"
        style={{ perspective: '1400px' }}
      >
        {/* Until the card is measured (and without JS): one plain rounded scene */}
        {!geo && (
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[28px] border border-white/10">
            <Scene priority />
          </div>
        )}

        {geo && size && (
          <div
            ref={tiltRef}
            aria-hidden="true"
            className="absolute inset-0"
            style={{ transformStyle: 'preserve-3d', transform: 'rotateX(4deg)' }}
          >
            {geo.map((g, i) => (
              <div
                key={i}
                ref={(el) => {
                  shardRefs.current[i] = el
                }}
                className="absolute inset-0 will-change-transform"
                style={{ transformStyle: 'preserve-3d', transformOrigin: `${g.c[0]}% ${g.c[1]}%`, opacity: 0 }}
              >
                {/* Soft shadow under the slab */}
                <svg
                  className="pointer-events-none absolute inset-0 overflow-visible"
                  width={size.w}
                  height={size.h}
                  style={{ transform: `translateZ(${-DEPTH - 14}px) translateY(14px)` }}
                >
                  <defs>
                    <filter id={`sh-${i}`} x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="14" />
                    </filter>
                  </defs>
                  <path d={g.face} fill="black" fillOpacity="0.6" filter={`url(#sh-${i})`} />
                </svg>

                {/* Back plate = glass thickness (seen when the slab tilts) */}
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: `path('${g.face}')`,
                    WebkitClipPath: `path('${g.face}')`,
                    transform: `translateZ(${-DEPTH}px)`,
                    background: 'linear-gradient(160deg, #3a1214 0%, #160708 45%, #0a0404 100%)',
                  }}
                />
                {/* Mid layer softens the edge between face and back */}
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: `path('${g.face}')`,
                    WebkitClipPath: `path('${g.face}')`,
                    transform: `translateZ(${-DEPTH / 2}px)`,
                    background: 'linear-gradient(160deg, #521a1c, #1a0808)',
                  }}
                />

                {/* Face: the scene, clipped to this shard */}
                <div className="absolute inset-0" style={{ clipPath: `path('${g.face}')`, WebkitClipPath: `path('${g.face}')` }}>
                  <Scene priority={i === 4} />
                </div>

                {/* Bevel: inner edge shadow, specular rim, inner line */}
                <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h} style={{ transform: 'translateZ(0.5px)' }}>
                  <defs>
                    <clipPath id={`cp-${i}`}>
                      <path d={g.face} />
                    </clipPath>
                    <filter id={`in-${i}`} x="-10%" y="-10%" width="120%" height="120%">
                      <feGaussianBlur stdDeviation="9" />
                    </filter>
                    <linearGradient id={`rim-${i}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                      <stop offset="0.35" stopColor="#ffd9d4" stopOpacity="0.35" />
                      <stop offset="0.7" stopColor="#fff" stopOpacity="0.08" />
                      <stop offset="1" stopColor="#ff8a80" stopOpacity="0.45" />
                    </linearGradient>
                  </defs>
                  <g clipPath={`url(#cp-${i})`}>
                    <path d={g.bevel} fill="none" stroke="white" strokeOpacity="0.12" strokeWidth="1.2" />
                  </g>
                  <path d={g.face} fill="none" stroke={`url(#rim-${i})`} strokeWidth="1.8" />
                </svg>
              </div>
            ))}
          </div>
        )}

        <span className="sr-only">Portrait of Rudraksh Patel</span>

        {/* Phones: darken behind the copy so it stays readable over the photo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-2/3 rounded-t-[28px] bg-gradient-to-b from-[#0c0707]/90 via-[#0c0707]/50 to-transparent md:hidden"
        />

        {/* Copy */}
        <div
          ref={copyRef}
          className="pointer-events-none relative z-30 flex h-full flex-col justify-start px-6 pt-10 md:max-w-[56%] md:justify-center md:px-14 md:pt-0"
        >
          <p className="text-[11px] font-semibold tracking-[0.28em] text-primary">
            BTECH CSE · GSFC UNIVERSITY · OPEN TO ROLES
          </p>
          <h1 className="mt-3 font-display text-[clamp(3.2rem,9vw,7rem)] leading-[0.92] text-foreground [text-shadow:0_6px_30px_rgb(0_0_0/0.6)]">
            RUDRAKSH
            <span className="sr-only"> Patel, full-stack developer and AI builder</span>
          </h1>
          <p className="mt-4 font-display text-sm tracking-[0.08em] text-foreground md:text-lg">
            FULL-STACK DEVELOPER <span className="text-primary">/</span> AI BUILDER
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-foreground/80 md:text-base">{PORTFOLIO.tagline}</p>
          <div className="pointer-events-auto mt-7 flex flex-wrap gap-3">
            <VenomButton
              href="#projects"
              label="Explore my work"
              className="z-10 inline-flex h-[60px] min-w-[229px] items-center justify-center rounded-full px-8 font-sans text-xs font-bold uppercase tracking-wider text-[#e9e9ee] md:text-sm"
            />
            <a
              href="#contact"
              className="self-center rounded-full border border-white/15 bg-black/30 px-6 py-3.5 text-[11px] font-semibold tracking-[0.2em] text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              GET IN TOUCH
            </a>
            {PORTFOLIO.resume && (
              <a
                href={PORTFOLIO.resume}
                download
                className="rounded-full border border-primary/60 px-5 py-3 text-[11px] font-semibold tracking-[0.2em] text-primary transition-colors hover:bg-primary-strong hover:text-primary-foreground"
              >
                RESUME ↓
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
