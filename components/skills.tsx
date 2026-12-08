import { PORTFOLIO } from '@/lib/portfolio-data'
import { PROJECTS } from '@/lib/projects'
import { SectionHeading } from './section-heading'

/** Technical skills (each counted against real projects) + the tech-stack logo grid. */
export function Skills() {
  const usedIn = (match: string[]) =>
    PROJECTS.filter((p) => p.stack.some((t) => match.some((m) => t.toLowerCase().includes(m))))

  return (
    <section id="skills" aria-labelledby="skills-title" className="px-3 py-20 md:px-6 md:py-28">
      <SectionHeading eyebrow="What I work with" title="Technical skills" id="skills-title" />

      <ul className="mx-auto mt-12 grid max-w-5xl gap-3 md:grid-cols-2">
        {PORTFOLIO.skillCards.map((c) => {
          const projects = usedIn(c.match)
          return (
            <li key={c.title} className="glass group rounded-2xl p-5 transition-colors hover:border-primary/50 md:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-base text-foreground md:text-lg">{c.title}</h3>
                  <p className="mt-1 text-[10px] font-semibold tracking-[0.2em] text-muted-foreground">
                    {c.stack.toUpperCase()}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-white/12 bg-black/40 px-2.5 py-1 text-[10px] font-semibold tracking-[0.15em] text-foreground">
                  {projects.length} {projects.length === 1 ? 'PROJECT' : 'PROJECTS'}
                </span>
              </div>
              {projects.length > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  <span className="text-primary">Used in </span>
                  {projects.map((p) => p.title).join(' · ')}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-20">
        <SectionHeading eyebrow="Languages & tools" title="My tech stack" />
        <ul className="mx-auto mt-10 grid max-w-5xl grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {PORTFOLIO.stack.map((t) => (
            <li
              key={t.name}
              className="glass group flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl transition-colors hover:border-primary/50"
            >
              {/* Monochrome logo via CSS mask: tinted to the theme, red on hover */}
              <span
                aria-hidden="true"
                className="size-9 bg-foreground/85 transition-colors group-hover:bg-primary md:size-10"
                style={{
                  WebkitMask: `url(/icons/${t.icon}.svg) center / contain no-repeat`,
                  mask: `url(/icons/${t.icon}.svg) center / contain no-repeat`,
                }}
              />
              <span className="text-[11px] text-foreground/80">{t.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
