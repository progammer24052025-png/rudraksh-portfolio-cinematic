'use client'

import { useEffect, useRef, useState } from 'react'
import type { Forge, Ignition, Plate } from '@/lib/forge/engine'

/**
 * Shows one certificate on a 3D foil plate and burns it into the next when `plate` changes.
 * Visitors without WebGL2, or who ask for less motion, get the plain image.
 */
export function ForgeStage({
  plate,
  alt,
  from,
  next = [],
  onOpen,
  onSwipe,
  className = '',
}: {
  plate: Plate
  alt: string
  from?: Ignition
  /** Likely next plates, loaded ahead of time */
  next?: Plate[]
  onOpen?: () => void
  onSwipe?: (dir: 1 | -1) => void
  className?: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const forge = useRef<Forge | null>(null)
  const [mode, setMode] = useState<'image' | 'forge'>('image')
  const [seen, setSeen] = useState(false)
  const press = useRef<{ x: number; id: number; moved: boolean } | null>(null)

  // The engine and its shaders load only when the section comes near
  useEffect(() => {
    const host = hostRef.current
    if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let gone = false
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        void import('@/lib/forge/engine').then(({ mountForge }) => {
          if (gone) return
          forge.current = mountForge(host, () => setMode('image'))
          if (forge.current) setMode('forge')
        })
      },
      { rootMargin: '600px' },
    )
    // The first burn waits until the plate is really on screen
    const onScreen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        onScreen.disconnect()
        setSeen(true)
      },
      { threshold: 0.4 },
    )
    near.observe(host)
    onScreen.observe(host)
    return () => {
      gone = true
      near.disconnect()
      onScreen.disconnect()
      forge.current?.destroy()
      forge.current = null
    }
  }, [])

  useEffect(() => {
    if (mode !== 'forge' || !seen) return
    forge.current?.show(plate, from).catch(() => setMode('image'))
    next.forEach((p) => forge.current?.warm(p))
    // `from` and `next` only matter at the moment the plate changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, seen, plate.src])

  const up = (e: React.PointerEvent) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    const dx = e.clientX - p.x
    forge.current?.drag(0)
    if (onSwipe && Math.abs(dx) > 60) onSwipe(dx < 0 ? 1 : -1)
    // A click follows; it checks `moved` and then clears this
    setTimeout(() => (press.current = null))
  }

  const body = (
    // Kept in the page for the no-WebGL case and for "save image"
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={plate.src}
      alt={alt}
      width={plate.width}
      height={plate.height}
      loading="lazy"
      draggable={false}
      className={`absolute inset-0 m-auto max-h-[94%] max-w-[94%] rounded-md object-contain transition-opacity ${mode === 'forge' ? 'opacity-0' : 'opacity-100'}`}
      style={{ width: 'auto', height: 'auto' }}
    />
  )

  return (
    <div
      ref={hostRef}
      className={`relative ${className}`}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        if (e.button === 0) press.current = { x: e.clientX, id: e.pointerId, moved: false }
      }}
      onPointerMove={(e) => {
        const p = press.current
        if (!p || p.id !== e.pointerId || !e.buttons) return
        const dx = e.clientX - p.x
        if (Math.abs(dx) > 8) p.moved = true
        if (onSwipe) forge.current?.drag(Math.max(-1, Math.min(1, dx / 220)))
      }}
      onPointerUp={up}
      onPointerCancel={() => {
        press.current = null
        forge.current?.drag(0)
      }}
    >
      {onOpen ? (
        <button
          type="button"
          aria-label={`Open ${alt} full size`}
          onClick={() => !press.current?.moved && onOpen()}
          className="absolute inset-0 z-10 cursor-zoom-in rounded-xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
        >
          {body}
        </button>
      ) : (
        body
      )}
    </div>
  )
}
