'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, Menu, X } from 'lucide-react'
import { PORTFOLIO } from '@/lib/portfolio-data'

const links = [
  { label: 'ABOUT', href: '#vibe' },
  { label: 'BUILD', href: '#build' },
  { label: 'WORK', href: '#labs' },
  { label: 'JOURNEY', href: '#journey' },
  { label: 'CONTACT', href: '#signal' },
]

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Lock page scroll and close on Escape while the mobile menu is open
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const cta = PORTFOLIO.resume
    ? { href: PORTFOLIO.resume, label: 'RESUME', download: true }
    : { href: '#signal', label: 'HIRE ME', download: false }

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? 'border-b border-border bg-background/80 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <nav aria-label="Main navigation" className="flex items-center justify-between px-5 py-4 md:px-10">
        <a href="#top" className="font-display text-xl tracking-wide text-foreground" onClick={() => setOpen(false)}>
          RUDRAKSH<span className="text-primary">.</span>
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="text-xs tracking-[0.25em] text-foreground/70 transition-colors hover:text-primary"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={cta.href}
            {...(cta.download ? { download: '' } : {})}
            className="flex items-center gap-2 border border-primary/60 px-4 py-2 text-xs tracking-[0.25em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {cta.download && <Download className="size-3.5" aria-hidden="true" />}
            {cta.label}
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="p-2 text-foreground md:hidden"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="h-[calc(100dvh-65px)] bg-background md:hidden"
          >
            <ul className="flex flex-col px-5 pt-6">
              {links.map((l, i) => (
                <motion.li
                  key={l.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="border-b border-border"
                >
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex items-baseline gap-4 py-5 font-display text-5xl text-foreground transition-colors hover:text-primary"
                  >
                    <span className="font-sans text-xs text-primary">0{i + 1}</span>
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
