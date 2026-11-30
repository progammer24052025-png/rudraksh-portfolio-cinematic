import { PORTFOLIO } from '@/lib/portfolio-data'
import { PROJECTS } from '@/lib/projects'

/** Skills grouped by area; each one names the projects that actually use it. */
export function Skills() {
  const usedIn = (match: string[]) =>
    PROJECTS.filter((p) => p.stack.some((t) => match.some((m) => t.toLowerCase().includes(m))))

  return (
    <section id="skills" aria-labelledby="skills-title" className="border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-28">
        <span className="text-xs tracking-[0.3em] text-primary">STACK · BACKED BY PROJECTS</span>
        <h2 id="skills-title" className="mt-2 font-display text-6xl text-foreground md:text-8xl">
          TOOLKIT<span className="text-primary">_</span>
        </h2>

        <div className="mt-14 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PORTFOLIO.skillGroups.map((g) => (
            <div key={g.group} className="bg-background p-6">
              <h3 className="text-xs tracking-[0.3em] text-primary">{g.group.toUpperCase()}</h3>
              <ul className="mt-5 flex flex-col gap-4">
                {g.skills.map((s) => {
                  const projects = usedIn(s.match)
                  return (
                    <li key={s.name}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm text-foreground">{s.name}</span>
                        {projects.length > 0 && (
                          <span className="text-[10px] tracking-[0.15em] text-muted-foreground">
                            ×{projects.length}
                          </span>
                        )}
                      </div>
                      {projects.length > 0 && (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {projects.map((p) => p.title).join(' · ')}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
