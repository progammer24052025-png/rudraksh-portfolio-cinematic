'use client'

import { useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { PORTFOLIO } from '@/lib/portfolio-data'
import { GITHUB_USER, PROJECTS } from '@/lib/projects'

const byRepo = new Map(PROJECTS.map((p) => [p.repo, p]))

/** Numbered "What I build" list. Every line links to the projects that prove it. */
export function Services() {
  const [active, setActive] = useState<number | null>(null)

  return (
    <section id="build" className="relative border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <span className="text-xs tracking-[0.3em] text-primary">WHAT I BUILD</span>
        <h2 className="mt-2 font-display text-6xl text-foreground md:text-8xl">
          WHAT I CAN DO<span className="text-primary">_</span>
        </h2>

        <ol className="mt-14 border-t border-border">
          {PORTFOLIO.services.map((s, i) => {
            const proof = s.proof.map((r) => byRepo.get(r)).filter((p) => p !== undefined)
            const preview = proof.find((p) => p.images.desktop)
            return (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className="group relative grid gap-4 border-b border-border py-8 md:grid-cols-[5rem_1fr_1fr] md:items-start md:gap-8 md:py-10"
              >
                <span className="font-display text-3xl text-primary md:text-5xl">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-display text-4xl leading-none text-foreground transition-colors group-hover:text-primary md:text-6xl">
                    {s.title.toUpperCase()}
                  </h3>
                  <p className="mt-3 max-w-md text-pretty leading-relaxed text-foreground/75">{s.desc}</p>
                </div>
                <div className="relative">
                  <span className="text-[10px] tracking-[0.3em] text-muted-foreground">PROOF</span>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {proof.map((p) => (
                      <li key={p.repo}>
                        <a
                          href={p.live ?? `https://github.com/${GITHUB_USER}/${p.repo}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 border border-border px-3 py-1.5 text-xs tracking-[0.15em] text-foreground/85 transition-colors hover:border-primary hover:text-primary"
                        >
                          {p.title.toUpperCase()}
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>

                  {/* Hover preview: a real screenshot of the first proof project */}
                  <AnimatePresence>
                    {active === i && preview?.images.desktop && (
                      <motion.div
                        initial={{ opacity: 0, y: 12, rotate: -3 }}
                        animate={{ opacity: 1, y: 0, rotate: -2 }}
                        exit={{ opacity: 0, y: 12 }}
                        transition={{ duration: 0.3 }}
                        className="pointer-events-none absolute -top-36 right-0 z-10 hidden w-64 overflow-hidden rounded-md border border-foreground/15 shadow-2xl shadow-black/60 lg:block"
                      >
                        <div className="relative aspect-[16/10]">
                          <Image
                            src={preview.images.desktop}
                            alt=""
                            fill
                            sizes="256px"
                            className="object-cover object-top"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
