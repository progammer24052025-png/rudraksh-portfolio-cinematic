'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'

/**
 * An ID card hanging from a nail on two strings, with pendulum physics:
 *  - sweeping the mouse past it nudges it (faster swipes swing harder),
 *  - you can grab it and pull it around; it springs back when released,
 *  - it turns slightly in 3D with its swing, and its shadow moves the opposite way.
 */
const K_FREE = 26 // spring stiffness when hanging freely
const K_HELD = 70 // stiffness toward the pointer while dragging
const MAX = 0.38 // max swing angle (rad)
const NUDGE = 9e-4 // how strongly a passing swipe pushes the card

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

export function HangingId({ photo }: { photo: string }) {
  const rigRef = useRef<HTMLDivElement>(null)
  const swingRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const rig = rigRef.current
    const swing = swingRef.current
    if (!rig || !swing) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const coarse = window.matchMedia('(pointer: coarse)').matches

    let angle = 0
    let vel = 0
    let turn = 0
    let held = false
    let heldId = -1
    let target = 0
    let lastX = 0
    let lastT = performance.now()
    let visible = true
    let raf = 0

    const pivot = () => {
      const r = rig.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + 8 }
    }

    const onMove = (e: PointerEvent) => {
      const now = performance.now()
      const dt = Math.max((now - lastT) / 1000, 0.008)
      const vx = (e.clientX - lastX) / dt
      lastX = e.clientX
      lastT = now
      if (held && e.pointerId === heldId) {
        const p = pivot()
        target = clamp(Math.atan2(-(e.clientX - p.x), Math.max(e.clientY - p.y, 60)), MAX)
        return
      }
      if (coarse || !visible) return
      // Proximity-weighted nudge from a passing swipe
      const r = swing.getBoundingClientRect()
      const d =
        Math.abs(e.clientX - (r.left + r.width / 2)) + Math.max(0, Math.abs(e.clientY - (r.top + r.height / 2)) - r.height / 2)
      const near = Math.max(0, 1 - d / 900)
      vel += clamp(-vx * NUDGE * near, 0.25)
    }
    const onDown = (e: PointerEvent) => {
      held = true
      heldId = e.pointerId
      swing.setPointerCapture?.(e.pointerId)
      swing.style.cursor = 'grabbing'
      lastX = e.clientX
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== heldId) return
      held = false
      heldId = -1
      target = 0
      swing.style.cursor = ''
    }

    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting), { rootMargin: '200px' })
    io.observe(rig)

    let prev = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      if (!visible && !held) return
      const k = held ? K_HELD : K_FREE
      const goal = held ? target : 0
      vel += -k * (angle - goal) * dt
      vel *= Math.exp(-3.2 * dt)
      angle += vel * dt
      if (Math.abs(angle) > MAX) {
        angle = Math.sign(angle) * MAX
        vel *= -0.3
      }
      turn += (vel * 0.6 - turn) * (1 - Math.exp(-6 * dt))
      const deg = (angle * 180) / Math.PI
      swing.style.transform = `rotateZ(${deg.toFixed(2)}deg) rotateY(${(clamp(turn, 0.4) * 30).toFixed(2)}deg)`
      if (shadowRef.current) {
        shadowRef.current.style.transform = `translateX(${(-deg * 2.2).toFixed(1)}px) rotateZ(${(deg * 0.8).toFixed(2)}deg)`
      }
    }
    raf = requestAnimationFrame(frame)

    window.addEventListener('pointermove', onMove, { passive: true })
    swing.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      swing.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return (
    <div ref={rigRef} className="hang-rig" data-no-ripple>
      <span className="hang-nail" aria-hidden="true" />
      <div ref={shadowRef} className="hang-shadow" aria-hidden="true" />
      <div ref={swingRef} className="hang-swing">
        <svg className="hang-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="50" y1="0" x2="12" y2="100" />
          <line x1="50" y1="0" x2="88" y2="100" />
        </svg>
        <div className="hang-frame">
          <span className="hang-ring left-[10%]" aria-hidden="true" />
          <span className="hang-ring right-[10%]" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-white/10 bg-black">
            <Image
              src={photo}
              alt="Rudraksh Patel"
              fill
              sizes="(min-width: 768px) 360px, 80vw"
              draggable={false}
              className="pointer-events-none object-cover object-[50%_12%] [filter:contrast(1.08)]"
            />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-primary/40 to-transparent" />
          </div>
          <div className="px-2 pb-2 pt-4 text-center">
            <p className="font-display text-2xl text-foreground">RUDRAKSH PATEL</p>
            <p className="mt-1 text-[10px] font-semibold tracking-[0.28em] text-primary">FULL-STACK &amp; AI DEVELOPER</p>
            <p className="mt-3 text-[10px] tracking-[0.22em] text-muted-foreground">BTECH CSE · GSFC UNIVERSITY</p>
          </div>
          <span className="hang-glare" aria-hidden="true" />
        </div>
        <p className="mt-4 text-center text-[10px] tracking-[0.3em] text-muted-foreground">DRAG OR SWIPE TO SWING</p>
      </div>
    </div>
  )
}
