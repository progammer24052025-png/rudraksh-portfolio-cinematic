'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { PORTFOLIO } from '@/lib/portfolio-data'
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
    <span ref={ref} className="font-display text-5xl text-primary md:text-7xl">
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
    <figure className="mx-auto max-w-7xl border-t border-border px-5 py-10 md:px-10">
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
    <section id="vibe" aria-label="Proof of work" className="border-y border-border">
      <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {tiles.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ delay: i * 0.1, duration: 0.6 }}
            className="flex flex-col items-center gap-2 border-border px-4 py-10 text-center odd:border-r md:border-r md:last:border-r-0"
          >
            {s.plain ? (
              <span className="font-display text-5xl text-primary md:text-7xl">{s.value}</span>
            ) : (
              <CountUp target={s.value} suffix={s.suffix} />
            )}
            <span className="text-xs tracking-[0.25em] text-muted-foreground">{s.label.toUpperCase()}</span>
          </motion.div>
        ))}
      </div>

      {stats.languages.length > 0 && (
        <div className="border-t border-border">
          <p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-5 text-[11px] tracking-[0.25em] text-muted-foreground md:px-10">
            <span className="text-primary">SHIPS IN</span>
            {stats.languages.slice(0, 6).map((l) => (
              <span key={l.name}>
                {l.name.toUpperCase()} <span className="text-foreground/70">×{l.repos}</span>
              </span>
            ))}
          </p>
        </div>
      )}

      {contributions && <ContributionGraph {...contributions} />}

      {/* The Core */}
      <div className="mx-auto grid max-w-7xl gap-10 border-t border-border px-5 py-20 md:grid-cols-2 md:px-10">
        <div>
          <h2 className="font-display text-5xl text-foreground md:text-7xl">
            THE CORE<span className="text-primary">_</span>
          </h2>
        </div>
        <div className="flex flex-col gap-6">
          <p className="text-pretty leading-relaxed text-foreground/85">{PORTFOLIO.about}</p>
          <div className="border-l-2 border-primary pl-5">
            <h3 className="mb-1 text-xs tracking-[0.3em] text-primary">ACTIVE RESEARCH</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{PORTFOLIO.research}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
