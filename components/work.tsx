import { getPortfolioProjects } from '@/lib/github'
import { GITHUB_USER } from '@/lib/projects'
import { FeaturedProject } from './featured-project'
import { ProjectGrid } from './project-grid'

// Formatted on the server so client and server render the same string.
const monthYear = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : null

export async function Work() {
  const { featured, grid, extras, totalRepos } = await getPortfolioProjects()
  const liveCount = [...featured, ...grid].filter((p) => p.live).length

  return (
    <section id="labs" className="relative">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <div>
          <span className="text-xs tracking-[0.3em] text-primary">SHIPPED WORK · SYNCED FROM GITHUB</span>
          <h2 className="mt-2 font-display text-6xl text-foreground md:text-8xl">
            PROJECT LABS<span className="text-primary">_</span>
          </h2>
          <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground">
            Real products with real users in mind: police paperwork, a Windows assistant, and two local
            stores in Vadodara. Every screenshot below is the live app.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-xs tracking-[0.25em]">
            {totalRepos > 0 && (
              <div className="flex items-baseline gap-2">
                <dt className="sr-only">Public repositories</dt>
                <dd className="font-display text-3xl tracking-normal text-primary">{totalRepos}</dd>
                <span className="text-muted-foreground">PUBLIC REPOS</span>
              </div>
            )}
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Live projects</dt>
              <dd className="font-display text-3xl tracking-normal text-primary">{liveCount}</dd>
              <span className="text-muted-foreground">LIVE PROJECTS</span>
            </div>
            <a
              href={`https://github.com/${GITHUB_USER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="self-center text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
            >
              VIEW GITHUB PROFILE ↗
            </a>
          </dl>
        </div>

        <div className="mt-16">
          {featured.map((p, i) => (
            <FeaturedProject key={p.repo} project={p} index={i} updated={monthYear(p.pushedAt)} />
          ))}
        </div>

        <ProjectGrid
          // Projects with a real screenshot lead; source-only repos follow.
          projects={[...grid]
            .sort((a, b) => Number(!!b.images.desktop) - Number(!!a.images.desktop))
            .map((p) => ({ ...p, updated: monthYear(p.pushedAt) }))}
          extras={extras.map((r) => ({ ...r, updated: monthYear(r.pushedAt) ?? '' }))}
        />
      </div>
    </section>
  )
}
