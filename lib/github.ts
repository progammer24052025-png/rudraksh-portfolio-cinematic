import { GITHUB_USER, HIDDEN_REPOS, PROJECTS, type CuratedProject } from './projects'

export type RepoStats = {
  name: string
  description: string | null
  url: string
  homepage: string | null
  language: string | null
  stars: number
  pushedAt: string
  fork: boolean
}

export type Project = CuratedProject & {
  url: string
  stars: number
  pushedAt: string | null
  language: string | null
}

export type ExtraRepo = RepoStats

/** Re-fetch GitHub every 6 hours (ISR). */
const REVALIDATE_SECONDS = 60 * 60 * 6

async function fetchRepos(): Promise<RepoStats[]> {
  const headers: HeadersInit = { Accept: 'application/vnd.github+json' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`,
      { headers, next: { revalidate: REVALIDATE_SECONDS } },
    )
    if (!res.ok) throw new Error(`GitHub API ${res.status}`)
    const data = (await res.json()) as Array<{
      name: string
      description: string | null
      html_url: string
      homepage: string | null
      language: string | null
      stargazers_count: number
      pushed_at: string
      fork: boolean
    }>
    return data.map((r) => ({
      name: r.name,
      description: r.description,
      url: r.html_url,
      homepage: r.homepage || null,
      language: r.language,
      stars: r.stargazers_count,
      pushedAt: r.pushed_at,
      fork: r.fork,
    }))
  } catch (err) {
    // Never break the page because GitHub is down or rate-limited:
    // curated projects still render, just without live stats.
    console.error('[github] falling back to curated data only:', err)
    return []
  }
}

export async function getPortfolioProjects(): Promise<{
  featured: Project[]
  grid: Project[]
  extras: ExtraRepo[]
  totalRepos: number
}> {
  const repos = await fetchRepos()
  const byName = new Map(repos.map((r) => [r.name, r]))

  const merged: Project[] = PROJECTS.map((p) => {
    const r = byName.get(p.repo)
    return {
      ...p,
      url: r?.url ?? `https://github.com/${GITHUB_USER}/${p.repo}`,
      stars: r?.stars ?? 0,
      pushedAt: r?.pushedAt ?? null,
      language: r?.language ?? null,
    }
  })

  const curated = new Set(PROJECTS.map((p) => p.repo))
  const extras = repos.filter(
    (r) => !r.fork && !curated.has(r.name) && !HIDDEN_REPOS.has(r.name),
  )

  return {
    featured: merged.filter((p) => p.featured),
    grid: merged.filter((p) => !p.featured),
    extras,
    totalRepos: repos.filter((r) => !r.fork).length,
  }
}
