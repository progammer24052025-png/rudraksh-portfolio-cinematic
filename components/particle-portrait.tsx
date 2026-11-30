'use client'

import { useEffect, useRef } from 'react'

/**
 * Assembles the real portrait out of particles sampled from the photo's own
 * pixels, then hands over to the photo (onDone). The canvas fits the image
 * exactly like `object-contain object-bottom`, so the hand-off is seamless.
 * Respects prefers-reduced-motion (skips straight to the photo).
 */
export function ParticlePortrait({
  src,
  onDone,
  duration = 2000,
}: {
  src: string
  onDone: () => void
  duration?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !parent || !ctx) return

    // Skip the effect for reduced motion, Data Saver, or low-end devices
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
    const lowEnd =
      (navigator.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData === true
    if (lowEnd || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      doneRef.current()
      return
    }

    let raf = 0
    let cancelled = false
    const img = new window.Image()
    // Sample a small optimised copy (~40 KB) instead of the full-size original
    img.src = src.startsWith('/') ? `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75` : src

    img.onload = () => {
      if (cancelled) return
      const W = parent.clientWidth
      const H = parent.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.scale(dpr, dpr)

      // object-contain + object-bottom geometry
      const s = Math.min(W / img.width, H / img.height)
      const dw = img.width * s
      const dh = img.height * s
      const dx = (W - dw) / 2
      const dy = H - dh

      // Sample the photo on a coarse grid
      const step = W < 640 ? 5 : 5.5 // ~2–3k particles: smooth even on phones
      const cols = Math.floor(dw / step)
      const rows = Math.floor(dh / step)
      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const octx = off.getContext('2d', { willReadFrequently: true })
      if (!octx) return doneRef.current()
      octx.drawImage(img, 0, 0, cols, rows)
      const data = octx.getImageData(0, 0, cols, rows).data

      type P = { sx: number; sy: number; tx: number; ty: number; delay: number; color: string }
      const parts: P[] = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4
          const R = data[i]
          const G = data[i + 1]
          const B = data[i + 2]
          // Background is near-black: keep only the figure
          if (0.2126 * R + 0.7152 * G + 0.0722 * B < 20) continue
          const angle = Math.random() * Math.PI * 2
          const dist = Math.max(W, H) * (0.35 + Math.random() * 0.5)
          parts.push({
            sx: W / 2 + Math.cos(angle) * dist,
            sy: H * 0.55 + Math.sin(angle) * dist,
            tx: dx + c * step,
            ty: dy + r * step,
            // top of the portrait (the face) lands first
            delay: Math.random() * 0.3 + (r / rows) * 0.15,
            color: `rgb(${R},${G},${B})`,
          })
        }
      }

      const size = step * 0.92
      const start = performance.now()
      const ease = (x: number) => 1 - Math.pow(1 - x, 3)

      const frame = (now: number) => {
        const t = (now - start) / duration
        ctx.clearRect(0, 0, W, H)
        for (const p of parts) {
          const k = Math.min(Math.max((t - p.delay) / 0.55, 0), 1)
          if (k <= 0) continue
          const e = ease(k)
          ctx.globalAlpha = 0.25 + 0.75 * e
          ctx.fillStyle = p.color
          ctx.fillRect(p.sx + (p.tx - p.sx) * e, p.sy + (p.ty - p.sy) * e, size, size)
        }
        if (t < 1) raf = requestAnimationFrame(frame)
        else doneRef.current()
      }
      raf = requestAnimationFrame(frame)
    }
    img.onerror = () => doneRef.current()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [src, duration])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
