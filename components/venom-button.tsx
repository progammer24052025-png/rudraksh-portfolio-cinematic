'use client'

import { useEffect, useRef } from 'react'
import { mountVenom } from '@/lib/venom/engine'

/**
 * Link button made of living black goo (WebGL2): tendrils reach for the cursor, latch
 * on, stretch and snap. The real text stays in the DOM for screen readers and as the
 * fallback when WebGL2 isn't available (the CSS capsule in globals.css shows instead).
 */
export function VenomButton({ href, label, className = '' }: { href: string; label: string; className?: string }) {
  const aRef = useRef<HTMLAnchorElement>(null)
  const hostRef = useRef<HTMLSpanElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const a = aRef.current
    const host = hostRef.current
    const text = labelRef.current
    if (!a || !host || !text) return
    const stop = mountVenom(a, host, text)
    return () => stop?.()
  }, [label])

  return (
    <a ref={aRef} href={href} className={`venom-btn ${className}`}>
      <span ref={hostRef} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0" />
      <span ref={labelRef} className="venom-label relative">
        {label}
      </span>
    </a>
  )
}
