'use client'

import { useState } from 'react'
import { ArrowUpRight, Mail, Send } from 'lucide-react'
import { PORTFOLIO } from '@/lib/portfolio-data'
import { SectionHeading } from './section-heading'

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a11 11 0 0 1 2.88-.39c.98 0 1.96.13 2.88.39 2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z" />
    </svg>
  )
}

const CHANNELS = [
  { label: 'EMAIL', value: PORTFOLIO.email, href: `mailto:${PORTFOLIO.email}`, cta: 'WRITE NOW', Icon: Mail },
  { label: 'LINKEDIN', value: 'Rudraksh Patel', href: PORTFOLIO.linkedin, cta: 'CONNECT', Icon: LinkedinIcon },
  { label: 'GITHUB', value: 'progammer24052025-png', href: PORTFOLIO.github, cta: 'VIEW CODE', Icon: GithubIcon },
]

const field =
  'w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors focus:border-primary'

export function Contact() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (res.status === 501) {
        // Email service not set up yet: open the visitor's mail app, pre-filled
        const subject = encodeURIComponent(`Portfolio message from ${data.name}`)
        const body = encodeURIComponent(`${data.message}\n\n— ${data.name} (${data.email})`)
        window.location.href = `mailto:${PORTFOLIO.email}?subject=${subject}&body=${body}`
        setStatus('idle')
        return
      }
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Could not send right now.')
      setStatus('sent')
      form.reset()
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Could not send right now.')
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="px-3 pb-10 pt-20 md:px-6 md:pt-28">
      <SectionHeading eyebrow="Get in touch" title="Contact" id="contact-title">
        Hiring for an internship or a junior role, or need something built? Send a message.
      </SectionHeading>

      <div className="mx-auto mt-12 flex max-w-4xl flex-col gap-3">
        {CHANNELS.map(({ label, value, href, cta, Icon }) => (
          <a
            key={label}
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="glass group flex items-center gap-4 rounded-2xl p-4 transition-colors hover:border-primary/50 md:p-5"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-semibold tracking-[0.25em] text-muted-foreground">{label}</span>
              <span className="block truncate text-sm text-foreground md:text-base">{value}</span>
            </span>
            <span className="hidden items-center gap-1 text-[11px] font-semibold tracking-[0.2em] text-foreground/80 transition-colors group-hover:text-primary sm:flex">
              {cta} <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </span>
          </a>
        ))}

        <form onSubmit={onSubmit} className="glass mt-2 rounded-2xl p-5 md:p-7" noValidate={false}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold tracking-[0.25em] text-muted-foreground">SEND A MESSAGE</p>
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold tracking-[0.15em] text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              OPEN TO INTERNSHIPS &amp; ROLES
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-semibold tracking-[0.2em] text-foreground/80">YOUR NAME</span>
              <input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" className={field} />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-semibold tracking-[0.2em] text-foreground/80">YOUR EMAIL</span>
              <input
                name="email"
                type="email"
                required
                maxLength={200}
                autoComplete="email"
                placeholder="you@company.com"
                className={field}
              />
            </label>
          </div>
          <label className="mt-4 flex flex-col gap-2">
            <span className="text-[10px] font-semibold tracking-[0.2em] text-foreground/80">MESSAGE</span>
            <textarea
              name="message"
              required
              maxLength={4000}
              rows={5}
              placeholder="The role, the project, or just hello…"
              className={`${field} resize-y`}
            />
          </label>
          {/* Honeypot: hidden from people, bots fill it */}
          <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm">
              {status === 'sent' && <span className="text-emerald-300">Thanks! Your message is on its way.</span>}
              {status === 'error' && <span className="text-primary">{error}</span>}
            </p>
            <button
              type="submit"
              disabled={status === 'sending'}
              className="glow-red flex items-center gap-2 rounded-full bg-primary-strong px-6 py-3 text-[11px] font-semibold tracking-[0.2em] text-primary-foreground transition-transform hover:scale-105 disabled:opacity-60"
            >
              {status === 'sending' ? 'SENDING…' : 'SEND MESSAGE'}
              <Send className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
