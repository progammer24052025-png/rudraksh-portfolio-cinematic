'use client'

import { useRef } from 'react'
import { motion, useScroll } from 'framer-motion'
import { ArrowUpRight, Star } from 'lucide-react'
import type { Project } from '@/lib/github'
import { DeviceMockup } from './device-mockup'

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a11 11 0 0 1 2.88-.39c.98 0 1.96.13 2.88.39 2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

export function FeaturedProject({
  project,
  index,
  updated,
}: {
  project: Project
  index: number
  updated: string | null
}) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const flip = index % 2 === 1
  const isRelease = project.live?.includes('/releases/')

  return (
    <article
      ref={ref}
      className="grid items-center gap-12 border-t border-border py-20 md:py-28 lg:grid-cols-2 lg:gap-16"
    >
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={flip ? 'lg:order-2' : ''}
      >
        <div className="flex flex-wrap items-center gap-3 text-xs tracking-[0.25em]">
          <span className="font-display text-2xl tracking-normal text-primary">
            {String(index + 1).padStart(2, '0')}
          </span>
          {project.badge && (
            <span className="border border-primary/40 px-2 py-1 text-[10px] text-primary">
              {project.badge.toUpperCase()}
            </span>
          )}
        </div>

        <h3 className="mt-4 font-display text-5xl leading-[0.95] text-foreground md:text-7xl">
          {project.title.toUpperCase()}
        </h3>
        <p className="mt-4 max-w-lg text-pretty text-lg leading-relaxed text-foreground/85">
          {project.tagline}
        </p>

        {project.problem && (
          <div className="mt-8 border-l-2 border-primary pl-5">
            <h4 className="text-[10px] tracking-[0.3em] text-primary">THE PROBLEM</h4>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{project.problem}</p>
          </div>
        )}

        {project.built && (
          <div className="mt-6">
            <h4 className="text-[10px] tracking-[0.3em] text-primary">WHAT I BUILT</h4>
            <ul className="mt-3 flex flex-col gap-2">
              {project.built.map((b) => (
                <li key={b} className="flex gap-3 text-sm leading-relaxed text-foreground/80">
                  <span className="text-primary" aria-hidden="true">
                    ❯
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((t) => (
            <span
              key={t}
              className="border border-border px-2 py-1 text-[10px] tracking-[0.2em] text-muted-foreground"
            >
              {t.toUpperCase()}
            </span>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 bg-primary px-5 py-3 text-xs font-medium tracking-[0.25em] text-primary-foreground transition-transform hover:scale-105"
            >
              {isRelease ? 'DOWNLOAD APP' : 'LIVE DEMO'}
              <ArrowUpRight
                className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          )}
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 border border-foreground/30 px-5 py-3 text-xs tracking-[0.25em] text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <GithubMark className="size-4" />
            SOURCE
          </a>
          <span className="flex items-center gap-3 text-[11px] tracking-[0.15em] text-muted-foreground">
            {project.stars > 0 && (
              <span className="flex items-center gap-1">
                <Star className="size-3" aria-hidden="true" />
                {project.stars}
              </span>
            )}
            {updated && <span>UPDATED {updated.toUpperCase()}</span>}
          </span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className={flip ? 'lg:order-1' : ''}
      >
        <DeviceMockup images={project.images} title={project.title} progress={scrollYProgress} flip={flip} />
      </motion.div>
    </article>
  )
}
