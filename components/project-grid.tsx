'use client'

import { useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Star } from 'lucide-react'
import type { ExtraRepo, Project } from '@/lib/github'
import type { ProjectCategory } from '@/lib/projects'

const FILTERS: Array<'All' | ProjectCategory> = ['All', 'AI', 'Full-Stack', 'Desktop', 'Frontend']

export type GridProject = Project & { updated: string | null }
export type GridExtra = ExtraRepo & { updated: string }

export function ProjectGrid({ projects, extras }: { projects: GridProject[]; extras: GridExtra[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const visible = filter === 'All' ? projects : projects.filter((p) => p.categories.includes(filter))
  const available = FILTERS.filter(
    (f) => f === 'All' || projects.some((p) => p.categories.includes(f as ProjectCategory)),
  )

  return (
    <div className="pt-16 md:pt-24">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h3 className="font-display text-2xl text-foreground md:text-4xl">
          MORE BUILDS<span className="text-primary">.</span>
        </h3>
        <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
          {available.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`rounded-full border px-3.5 py-1.5 text-[11px] tracking-[0.2em] transition-colors ${
                filter === f
                  ? 'border-primary bg-primary-strong text-primary-foreground'
                  : 'border-border text-muted-foreground hover:border-primary hover:text-primary'
              }`}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <motion.ul layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visible.map((p) => (
            <motion.li
              key={p.repo}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              className="group glass relative flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-primary/60"
            >
              <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-secondary">
                {p.images.desktop ? (
                  <Image
                    src={p.images.desktop}
                    alt={`${p.title}: screenshot of the app`}
                    fill
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  // No screenshot yet: show the real tech, not a stock image
                  <div className="flex h-full flex-col justify-between p-5">
                    <span className="text-[10px] tracking-[0.3em] text-primary">SOURCE ONLY</span>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-display text-lg leading-tight text-foreground/50">
                      {p.stack.map((s) => (
                        <span key={s}>{s.toUpperCase()}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-display text-lg text-foreground transition-colors group-hover:text-primary">
                    {p.title.toUpperCase()}
                  </h4>
                  {p.stars > 0 && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="size-3" aria-hidden="true" />
                      {p.stars}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-foreground/75">{p.tagline}</p>
                <p className="mt-auto pt-2 text-[10px] tracking-[0.2em] text-muted-foreground">
                  {p.stack.join(' · ').toUpperCase()}
                </p>
                <div className="flex items-center gap-5 text-[11px] tracking-[0.2em]">
                  {p.live && (
                    <a
                      href={p.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      LIVE <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <a
                    href={p.link?.href ?? p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-foreground/80 hover:text-primary"
                  >
                    {p.link?.label.toUpperCase() ?? 'CODE'} <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                  {p.updated && <span className="ml-auto text-muted-foreground">{p.updated.toUpperCase()}</span>}
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {extras.length > 0 && (
        <div className="mt-16">
          <h4 className="text-xs tracking-[0.3em] text-primary">ALSO ON GITHUB</h4>
          <ul className="glass mt-4 divide-y divide-white/10 rounded-2xl px-5">
            {extras.map((r) => (
              <li key={r.name}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-baseline gap-x-6 gap-y-1 py-3 text-sm transition-colors hover:text-primary"
                >
                  <span className="font-medium text-foreground group-hover:text-primary">{r.name}</span>
                  <span className="flex-1 text-muted-foreground">{r.description ?? ''}</span>
                  <span className="text-[11px] tracking-[0.15em] text-muted-foreground">
                    {[r.language, r.updated].filter(Boolean).join(' · ').toUpperCase()}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
