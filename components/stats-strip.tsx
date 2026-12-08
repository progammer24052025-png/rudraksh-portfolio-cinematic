'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import type { ContributionDay, ProofStats } from '@/lib/github'

function CountUp({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setValue(target)
    const duration = 1400
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1)
      setValue(Math.round((1 - Math.pow(1 - p, 3)) * target))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, target])

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  )
}

function ContributionGraph({ total, weeks }: { total: number; weeks: ContributionDay[][] }) {
  const max = Math.max(1, ...weeks.flat().map((d) => d.count))
  const level = (n: number) => (n === 0 ? 0 : Math.ceil((n / max) * 4))
  const shade = ['bg-foreground/[0.06]', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary']

  return (
    <figure className="border-t border-white/10 px-6 py-8 md:px-8">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-xs tracking-[0.25em]">
        <span className="text-primary">GITHUB ACTIVITY · LAST 12 MONTHS</span>
        <span className="text-muted-foreground">{total.toLocaleString('en-IN')} CONTRIBUTIONS</span>
      </figcaption>
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="flex w-max gap-[3px]" role="img" aria-label={`${total} GitHub contributions in the last year`}>
          {weeks.map((w, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {w.map((d) => (
                <span
                  key={d.date}
                  title={`${d.count} on ${d.date}`}
                  className={`size-[10px] rounded-[2px] md:size-3 ${shade[level(d.count)]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </figure>
  )
}

export function StatsStripView({
  stats,
  contributions,
}: {
  stats: ProofStats
  contributions: { total: number; weeks: ContributionDay[][] } | null
}) {
  const tiles = [
    stats.totalRepos > 0 && { value: stats.totalRepos, label: 'Public repos' },
    { value: stats.liveProjects, label: 'Live products' },
    stats.languages.length > 0 && { value: stats.languages.length, label: 'Languages shipped' },
    contributions
      ? { value: contributions.total, label: 'Contributions / yr' }
      : stats.sinceYear && { value: stats.sinceYear, label: 'Shipping since', plain: true },
  ].filter(Boolean) as Array<{ value: number; suffix?: string; label: string; plain?: boolean }>

  return (
    <section id="stats" aria-label="Proof of work" className="relative z-10 px-3 py-10 md:px-6 md:py-16">
      <div className="glass mx-auto max-w-6xl overflow-hidden rounded-3xl">
        <div className="grid grid-cols-2 md:grid-cols-4">
          {tiles.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ delay: i * 0.08, duration: 0.6 }}
              className="flex flex-col gap-3 border-white/10 px-6 py-8 odd:border-r md:border-r md:px-8 md:py-10 md:last:border-r-0 [&:nth-child(-n+2)]:border-b md:[&:nth-child(-n+2)]:border-b-0"
            >
              <div className="font-display text-5xl leading-none text-foreground md:text-6xl">
                {s.plain ? s.value : <CountUp target={s.value} />}
                {!s.plain && <sup className="ml-0.5 text-2xl text-primary">+</sup>}
              </div>
              <span className="h-0.5 w-8 rounded bg-primary" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.22em] text-muted-foreground">
                {s.label.toUpperCase()}
              </span>
            </motion.div>
          ))}
        </div>

        {stats.languages.length > 0 && (
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 px-6 py-4 text-[11px] tracking-[0.22em] text-muted-foreground md:px-8">
            <span className="text-primary">SHIPS IN</span>
            {stats.languages.slice(0, 6).map((l) => (
              <span key={l.name}>
                {l.name.toUpperCase()} <span className="text-foreground/70">×{l.repos}</span>
              </span>
            ))}
          </p>
        )}

        {contributions && <ContributionGraph {...contributions} />}
      </div>
    </section>
  )
}
