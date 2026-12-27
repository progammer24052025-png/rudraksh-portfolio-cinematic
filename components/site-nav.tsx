'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, Menu, X } from 'lucide-react'
import { PORTFOLIO } from '@/lib/portfolio-data'

const LINKS = [
  { label: 'PROJECTS', href: '#projects' },
  { label: 'ABOUT', href: '#about' },
  { label: 'SERVICES', href: '#services' },
  { label: 'SKILLS', href: '#skills' },
  { label: 'CERTIFICATES', href: '#certificates' },
  { label: 'JOURNEY', href: '#journey' },
  { label: 'CONTACT', href: '#contact' },
]

/** Floating glass bar with a red "Let's talk" pill, plus a full-screen menu on phones. */
export function SiteNav({ hasCertificates = false }: { hasCertificates?: boolean }) {
  // No dead link while there is nothing to show yet
  const links = LINKS.filter((l) => hasCertificates || l.href !== '#certificates')
  const [open, setOpen] = useState(false)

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

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 md:top-4 md:px-6">
      <nav
        aria-label="Main navigation"
        className="glass mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 md:px-6"
      >
        <a href="#top" onClick={() => setOpen(false)} className="font-display text-lg tracking-wide text-foreground">
          <span className="text-primary">R</span>UDRAKSH<span className="text-primary">.</span>
        </a>

        <div className="hidden items-center gap-4 lg:flex xl:gap-6">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="text-[11px] font-medium tracking-[0.14em] xl:tracking-[0.2em] text-foreground/75 transition-colors hover:text-primary"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {PORTFOLIO.resume && (
            <a
              href={PORTFOLIO.resume}
              download
              className="hidden items-center gap-1.5 rounded-full border border-foreground/20 px-4 py-2 text-[11px] font-semibold tracking-[0.18em] text-foreground transition-colors hover:border-primary hover:text-primary sm:flex"
            >
              <Download className="size-3.5" aria-hidden="true" />
              RESUME
            </a>
          )}
          <a
            href="#contact"
            className="glow-red rounded-full bg-primary-strong px-4 py-2 text-[11px] font-semibold tracking-[0.18em] text-primary-foreground transition-transform hover:scale-105"
          >
            LET&apos;S TALK
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="p-2 text-foreground lg:hidden"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="glass mx-auto mt-2 max-w-6xl rounded-2xl bg-background/90 p-2 lg:hidden"
          >
            <ul className="flex flex-col">
              {links.map((l, i) => (
                <li key={l.label} className="border-b border-border last:border-b-0">
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex items-baseline gap-4 px-3 py-4 font-display text-2xl text-foreground transition-colors hover:text-primary"
                  >
                    <span className="font-sans text-xs text-primary">0{i + 1}</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
