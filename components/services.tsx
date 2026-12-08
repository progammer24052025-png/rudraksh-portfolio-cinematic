import { ArrowUpRight } from 'lucide-react'
import { PORTFOLIO } from '@/lib/portfolio-data'
import { GITHUB_USER, PROJECTS } from '@/lib/projects'
import { SectionHeading } from './section-heading'

const byRepo = new Map(PROJECTS.map((p) => [p.repo, p]))

/** "What I do" list in the reference style: numbered glass rows, each backed by real projects. */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="px-3 py-20 md:px-6 md:py-28">
      <SectionHeading eyebrow="What I do" title="Services" id="services-title" />

      <ol className="mx-auto mt-12 flex max-w-4xl flex-col gap-3">
        {PORTFOLIO.services.map((s, i) => {
          const proof = s.proof.map((r) => byRepo.get(r)).filter((p) => p !== undefined)
          return (
            <li key={s.title} className="glass group rounded-2xl p-5 transition-colors hover:border-primary/50 md:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 font-display text-sm text-foreground/80">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg text-foreground transition-colors group-hover:text-primary md:text-xl">
                      {s.title}
                    </h3>
                    {i === 0 && (
                      <span className="rounded bg-primary-strong px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.15em] text-primary-foreground">
                        SPECIALTY
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
                <div className="md:w-64 md:text-right">
                  <span className="text-[9px] font-semibold tracking-[0.25em] text-muted-foreground">PROOF</span>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5 md:justify-end">
                    {proof.map((p) => (
                      <li key={p.repo}>
                        <a
                          href={p.live ?? `https://github.com/${GITHUB_USER}/${p.repo}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[11px] text-foreground/85 transition-colors hover:border-primary hover:text-primary"
                        >
                          {p.title}
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="mx-auto mt-6 max-w-4xl text-center text-xs text-muted-foreground">
        Open to internships and full-time roles. Every service above links to work that is live today.
      </p>
    </section>
  )
}
