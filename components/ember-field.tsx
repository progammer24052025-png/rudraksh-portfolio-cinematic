'use client'

import { useEffect, useRef } from 'react'

/**
 * Fixed full-page background that reacts to the visitor:
 *  - glowing red embers drift upward and scatter away from the cursor,
 *  - a soft red light follows the mouse,
 *  - clicking empty space sends a shockwave ring that blasts nearby embers outward.
 * One small canvas; pauses when the tab is hidden; still frame for reduced motion.
 */
const INTERACTIVE = 'a,button,input,textarea,select,label,video,img,nav,[role="button"],[role="dialog"],[data-no-ripple]'

export function EmberField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let W = 0
    let H = 0

    type Ember = { x: number; y: number; r: number; vy: number; vx: number; px: number; py: number; a: number; tw: number; big: boolean }
    let embers: Ember[] = []
    const mouse = { x: -9999, y: -9999, lx: -9999, ly: -9999, on: false }
    const waves: { x: number; y: number; t: number }[] = []

    // Pre-rendered glow sprite: far cheaper than shadowBlur per frame
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 64
    const sctx = sprite.getContext('2d')!
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,120,110,1)')
    g.addColorStop(0.25, 'rgba(235,40,45,0.85)')
    g.addColorStop(1, 'rgba(200,10,20,0)')
    sctx.fillStyle = g
    sctx.fillRect(0, 0, 64, 64)

    const spawn = (big: boolean, anywhere = false): Ember => ({
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 20,
      r: big ? 40 + Math.random() * 60 : 1.5 + Math.random() * 3.5,
      vy: big ? 0.05 + Math.random() * 0.1 : 0.15 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.15,
      px: 0,
      py: 0,
      a: big ? 0.12 + Math.random() * 0.12 : 0.35 + Math.random() * 0.55,
      tw: Math.random() * Math.PI * 2,
      big,
    })

    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const small = W < 640 ? 28 : 55
      embers = [
        ...Array.from({ length: small }, () => spawn(false, true)),
        ...Array.from({ length: W < 640 ? 3 : 5 }, () => spawn(true, true)),
      ]
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'

      // Mouse light
      if (mouse.on) {
        const lg = ctx.createRadialGradient(mouse.lx, mouse.ly, 0, mouse.lx, mouse.ly, 320)
        lg.addColorStop(0, 'rgba(255,20,40,0.16)')
        lg.addColorStop(0.5, 'rgba(200,10,30,0.06)')
        lg.addColorStop(1, 'rgba(200,10,30,0)')
        ctx.fillStyle = lg
        ctx.fillRect(mouse.lx - 320, mouse.ly - 320, 640, 640)
      }

      // Shockwave rings
      for (const w of waves) {
        const age = (t - w.t) / 1000
        const r = age * 520
        const a = Math.max(0, 1 - age / 1.1)
        if (a <= 0) continue
        ctx.lineWidth = 2 + 10 * a
        ctx.strokeStyle = `rgba(255,40,60,${0.35 * a})`
        ctx.beginPath()
        ctx.arc(w.x, w.y, r, 0, Math.PI * 2)
        ctx.stroke()
        ctx.lineWidth = 1
        ctx.strokeStyle = `rgba(255,200,200,${0.4 * a})`
        ctx.beginPath()
        ctx.arc(w.x, w.y, r * 0.96, 0, Math.PI * 2)
        ctx.stroke()
      }

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        const flicker = e.big ? 1 : 0.7 + 0.3 * Math.sin(t / 400 + e.tw)
        ctx.globalAlpha = e.a * flicker
        const s = e.r * 4
        ctx.drawImage(sprite, e.x - s / 2, e.y - s / 2, s, s)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    let raf = 0
    let last = performance.now()
    let started = false
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 16.7, 3)
      last = t
      mouse.lx += (mouse.x - mouse.lx) * 0.12 * dt
      mouse.ly += (mouse.y - mouse.ly) * 0.12 * dt

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        // Cursor repels nearby embers
        if (mouse.on && !e.big) {
          const dx = e.x - mouse.x
          const dy = e.y - mouse.y
          const d2 = dx * dx + dy * dy
          if (d2 < 160 * 160) {
            const d = Math.sqrt(d2) || 1
            const f = (1 - d / 160) * 0.9
            e.px += (dx / d) * f
            e.py += (dy / d) * f
          }
        }
        // Shockwaves push embers outward as the ring passes
        for (const w of waves) {
          const age = (t - w.t) / 1000
          const dx = e.x - w.x
          const dy = e.y - w.y
          const d = Math.hypot(dx, dy) || 1
          const band = Math.abs(d - age * 520)
          if (band < 40 && age < 1.1) {
            const f = (1 - band / 40) * 3 * (1 - age / 1.1)
            e.px += (dx / d) * f
            e.py += (dy / d) * f
          }
        }
        e.px *= 0.9
        e.py *= 0.9
        e.y += (-e.vy + e.py) * dt
        e.x += (e.vx + e.px + Math.sin(t / 1800 + e.tw) * 0.12) * dt
        if (e.y < -e.r * 3 || e.x < -200 || e.x > W + 200) embers[i] = spawn(e.big)
      }
      for (let i = waves.length - 1; i >= 0; i--) if (t - waves[i].t > 1200) waves.splice(i, 1)
      draw(t)
      raf = requestAnimationFrame(tick)
    }
    const run = () => {
      if (reduce || document.hidden || raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mouse.x = e.clientX
      mouse.y = e.clientY
      if (!mouse.on) {
        mouse.lx = mouse.x
        mouse.ly = mouse.y
        mouse.on = true
      }
    }
    const onLeave = () => {
      mouse.on = false
    }
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null
      if (!el || el.closest(INTERACTIVE)) return
      waves.push({ x: e.clientX, y: e.clientY, t: performance.now() })
      // DOM ring on top of the content for a crisp "tap" feel
      const ring = document.createElement('span')
      ring.className = 'bg-ripple'
      ring.style.left = `${e.clientX}px`
      ring.style.top = `${e.clientY}px`
      document.body.appendChild(ring)
      ring.addEventListener('animationend', () => ring.remove(), { once: true })
    }
    const onVisibility = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (started) run()
    }

    // Start after the page has loaded and the browser is idle, so the background
    // never competes with the first paint.
    let idleId = 0
    const begin = () => {
      started = true
      resize()
      if (reduce) draw(0)
      else run()
    }
    const schedule = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(begin, { timeout: 3000 })
      else idleId = window.setTimeout(begin, 1200)
    }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      const w = window as Window & { cancelIdleCallback?: (id: number) => void }
      if (w.cancelIdleCallback) w.cancelIdleCallback(idleId)
      clearTimeout(idleId)
      window.removeEventListener('load', schedule)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
}
