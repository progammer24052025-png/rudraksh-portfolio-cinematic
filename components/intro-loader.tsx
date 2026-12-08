'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * First-visit intro: a 0→100 counter, then the tagline, then it lifts away.
 * Rendered on the server so it paints instantly; a tiny inline script in
 * <head> adds `intro-seen` to <html> on later visits in the same session,
 * which hides it via CSS before the first paint. Click or any key skips it.
 */
export function IntroLoader() {
  // Counter text is written straight to the DOM each frame: no React re-render per frame
  const countRef = useRef<HTMLSpanElement>(null)
  const [phase, setPhase] = useState<'count' | 'line' | 'out' | 'done'>('count')
  const skipped = useRef(false)

  useEffect(() => {
    const el = document.getElementById('intro-loader')
    if (!el || getComputedStyle(el).display === 'none') {
      setPhase('done')
      ;(window as Window & { __introDone?: boolean }).__introDone = true
      window.dispatchEvent(new Event('intro:done'))
      return
    }
    try {
      sessionStorage.setItem('intro-seen', '1')
    } catch {}
    document.documentElement.style.overflow = 'hidden'

    const finish = () => {
      if (skipped.current) return
      skipped.current = true
      setPhase('out')
      document.documentElement.style.overflow = ''
      // Let the hero start its own entrance as the curtain lifts
      ;(window as Window & { __introDone?: boolean }).__introDone = true
      window.dispatchEvent(new Event('intro:done'))
      setTimeout(() => setPhase('done'), 600)
    }

    const start = performance.now()
    const COUNT_MS = 1000
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min((now - start) / COUNT_MS, 1)
      if (countRef.current) countRef.current.textContent = String(Math.round((1 - Math.pow(1 - p, 2)) * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else {
        setPhase('line')
        setTimeout(finish, 700)
      }
    }
    raf = requestAnimationFrame(tick)

    window.addEventListener('keydown', finish, { once: true })
    el.addEventListener('click', finish, { once: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', finish)
      document.documentElement.style.overflow = ''
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div
      id="intro-loader"
      role="presentation"
      className={`fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-black transition-[opacity,transform] duration-500 ease-out ${
        phase === 'out' ? '-translate-y-6 opacity-0' : 'opacity-100'
      }`}
    >
      <span
        ref={countRef}
        className="absolute left-6 top-6 font-display text-6xl tabular-nums text-foreground md:left-10 md:top-8 md:text-8xl"
      >
        0
      </span>
      <p
        className={`px-6 text-center font-display text-lg tracking-[0.12em] text-foreground transition-opacity duration-300 md:text-3xl ${
          phase === 'count' ? 'opacity-30' : 'opacity-100'
        }`}
      >
        THE <span className="text-primary text-glow">DEVELOPER</span> WHO TURNS <span className="text-primary text-glow">IDEAS</span>
        <br />
        INTO <span className="text-primary text-glow">SOFTWARE</span>
      </p>
      <span className="absolute bottom-6 right-6 text-[10px] tracking-[0.3em] text-muted-foreground">CLICK TO SKIP</span>
    </div>
  )
}
