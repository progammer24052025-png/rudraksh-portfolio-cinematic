'use client'

import { useEffect, useRef } from 'react'

/**
 * Electric red cursor effect (mouse only), tuned to match the reference site:
 *  - a short two-tone trail behind the pointer,
 *  - a red glow that grows with pointer speed,
 *  - sparks thrown back along the direction of movement,
 *  - jagged micro-lightning bolts, brighter on fast flicks.
 * Additive blending on one canvas above the page; never blocks clicks and stops
 * drawing entirely once everything has faded.
 */
const MAX_SPARKS = 160
const MAX_BOLTS = 24
const TRAIL_POINTS = 14
const TRAIL_MS = 220
const WHITE = '255,255,255'
const RED = '255,32,32'
const DEEP = '160,0,18'

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hot: boolean }
type Bolt = { pts: number[]; life: number; max: number; width: number; bright: boolean }

/** Jagged polyline from (x, y) heading at `angle`, `len` px long, 4–7 segments. */
function boltPath(x: number, y: number, angle: number, len: number, out: number[]) {
  out.length = 0
  const steps = 4 + Math.floor(Math.random() * 4)
  let cx = x
  let cy = y
  out.push(cx, cy)
  for (let i = 1; i <= steps; i++) {
    const a = angle + (Math.random() - 0.5) * 1.1
    const seg = len / steps
    cx += Math.cos(a) * seg
    cy += Math.sin(a) * seg
    out.push(cx, cy)
  }
}

export function SparkCursor() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(pointer: fine)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Fixed pools, reused round-robin (no allocation while moving)
    const sparks: Spark[] = Array.from({ length: MAX_SPARKS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, hot: false }))
    const bolts: Bolt[] = Array.from({ length: MAX_BOLTS }, () => ({ pts: [], life: 0, max: 1, width: 1, bright: false }))
    const trail: { x: number; y: number; t: number }[] = []
    let si = 0
    let bi = 0
    let x = -9999
    let y = -9999
    let px = -9999
    let py = -9999
    let speed = 0
    let glow = 0
    let raf = 0
    let running = false
    let last = performance.now()
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
    }
    resize()

    const spark = (sx: number, sy: number, dx: number, dy: number, v: number) => {
      const s = sparks[si]
      si = (si + 1) % MAX_SPARKS
      const a = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 2.6
      const sp = 0.05 + Math.random() * 0.25 * (0.5 + v)
      s.x = sx
      s.y = sy
      s.vx = Math.cos(a) * sp + dx * 0.02
      s.vy = Math.sin(a) * sp + dy * 0.02
      s.max = s.life = 250 + Math.random() * 400
      s.size = 0.6 + Math.random() * 1.6
      s.hot = Math.random() < 0.15
    }
    const bolt = (bx: number, by: number, v: number, bright: boolean) => {
      const b = bolts[bi]
      bi = (bi + 1) % MAX_BOLTS
      boltPath(bx, by, Math.random() * Math.PI * 2, (10 + Math.random() * 28) * (bright ? 1.8 : 1) * (0.6 + v * 0.6), b.pts)
      b.max = b.life = bright ? 160 : 70 + Math.random() * 80
      b.width = bright ? 1.6 : 0.6 + Math.random() * 0.8
      b.bright = bright
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      // First move, or a teleport (never happens with a real mouse): start a fresh stroke
      if (px < -999 || Math.hypot(x - px, y - py) > 200) {
        px = x
        py = y
      }
      const dx = x - px
      const dy = y - py
      const dist = Math.hypot(dx, dy)
      speed = Math.min(1.5, speed * 0.6 + dist / 40)
      const now = performance.now()
      trail.push({ x, y, t: now })
      if (trail.length > TRAIL_POINTS) trail.shift()

      const n = Math.min(8, Math.floor(dist / 6) + (Math.random() < 0.4 ? 1 : 0))
      for (let i = 0; i < n; i++) {
        const f = Math.random()
        spark(px + dx * f, py + dy * f, dx, dy, speed)
      }
      if (Math.random() < 0.15 + speed * 0.4) bolt(x, y, speed, false)
      if (dist > 45 && Math.random() < 0.25) bolt(x, y, speed, true)
      glow = Math.min(1, glow + dist / 120)
      px = x
      py = y
      if (!running) {
        running = true
        last = now
        raf = requestAnimationFrame(frame)
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(48, now - last)
      last = now
      const W = window.innerWidth
      const H = window.innerHeight
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'
      let alive = false

      // Speed glow
      glow *= Math.pow(0.992, dt)
      if (glow > 0.02) {
        alive = true
        const g = ctx.createRadialGradient(x, y, 0, x, y, 70)
        g.addColorStop(0, `rgba(255,0,30,${0.14 * glow})`)
        g.addColorStop(1, 'rgba(255,0,30,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - 70, y - 70, 140, 140)
      }

      // Two-tone trail
      while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift()
      if (trail.length > 1) {
        alive = true
        ctx.lineCap = 'round'
        for (let i = 1; i < trail.length; i++) {
          const k = 1 - (now - trail[i].t) / TRAIL_MS
          ctx.strokeStyle = `rgba(${DEEP},${k * 0.6})`
          ctx.lineWidth = 3 * k
          ctx.beginPath()
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y)
          ctx.lineTo(trail[i].x, trail[i].y)
          ctx.stroke()
          ctx.strokeStyle = `rgba(${RED},${k * 0.5})`
          ctx.lineWidth = 0.8 * k
          ctx.stroke()
        }
      }

      // Lightning bolts
      for (const b of bolts) {
        if (b.life <= 0) continue
        b.life -= dt
        alive = true
        const k = Math.max(0, b.life / b.max) * (Math.random() < 0.25 ? 0.4 : 1)
        ctx.beginPath()
        ctx.moveTo(b.pts[0], b.pts[1])
        for (let i = 2; i < b.pts.length; i += 2) ctx.lineTo(b.pts[i], b.pts[i + 1])
        ctx.shadowBlur = b.bright ? 14 : 8
        ctx.shadowColor = 'rgba(255,0,30,0.35)'
        ctx.strokeStyle = `rgba(${RED},${k * 0.85})`
        ctx.lineWidth = b.width * 2
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.strokeStyle = `rgba(${WHITE},${k * (b.bright ? 0.8 : 0.45)})`
        ctx.lineWidth = b.width * 0.5
        ctx.stroke()
      }

      // Sparks
      for (const s of sparks) {
        if (s.life <= 0) continue
        s.life -= dt
        alive = true
        const k = Math.max(0, s.life / s.max)
        const ox = s.x
        const oy = s.y
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vx *= 0.985
        s.vy *= 0.985
        ctx.strokeStyle = `rgba(${s.hot ? WHITE : RED},${k * 0.9})`
        ctx.lineWidth = s.size * k
        ctx.beginPath()
        ctx.moveTo(ox - s.vx * 18, oy - s.vy * 18)
        ctx.lineTo(s.x, s.y)
        ctx.stroke()
      }

      speed *= Math.pow(0.95, dt / 16)
      if (alive) raf = requestAnimationFrame(frame)
      else {
        running = false
        ctx.clearRect(0, 0, W, H)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-screen w-screen"
      style={{ zIndex: 150 }}
    />
  )
}
