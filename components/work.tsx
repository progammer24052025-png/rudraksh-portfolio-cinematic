import { getPortfolioProjects } from '@/lib/github'
import { GITHUB_USER } from '@/lib/projects'
import { ProjectDeck } from './project-deck'
import { ProjectGrid } from './project-grid'
import { SectionHeading } from './section-heading'

// Formatted on the server so client and server render the same string.
const monthYear = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : null

export async function Work() {
  const { featured, grid, extras } = await getPortfolioProjects()

  return (
    <section id="projects" aria-labelledby="projects-title" className="relative pb-20 pt-10 md:pb-28">
      <ProjectDeck
        projects={featured.map((p) => ({ ...p, updated: monthYear(p.pushedAt) }))}
        header={
          <SectionHeading eyebrow="Featured works" title="Projects" id="projects-title">
            Real products for real people. Every screenshot is the live app.
          </SectionHeading>
        }
      />

      <div className="mx-auto max-w-6xl px-3 md:px-6">
        <ProjectGrid
          // Projects with a real screenshot lead; source-only repos follow.
          projects={[...grid]
            .sort((a, b) => Number(!!b.images.desktop) - Number(!!a.images.desktop))
            .map((p) => ({ ...p, updated: monthYear(p.pushedAt) }))}
          extras={extras.map((r) => ({ ...r, updated: monthYear(r.pushedAt) ?? '' }))}
        />
        <p className="mt-10 text-center">
          <a
            href={`https://github.com/${GITHUB_USER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-semibold tracking-[0.25em] text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
          >
            VIEW EVERYTHING ON GITHUB ↗
          </a>
        </p>
      </div>
    </section>
  )
}
