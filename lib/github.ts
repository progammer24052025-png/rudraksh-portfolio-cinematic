import { GITHUB_USER, HIDDEN_REPOS, PROJECTS, type CuratedProject } from './projects'

export type RepoStats = {
  name: string
  description: string | null
  url: string
  homepage: string | null
  language: string | null
  stars: number
  pushedAt: string
  createdAt: string
  fork: boolean
}

export type Project = CuratedProject & {
  url: string
  stars: number
  pushedAt: string | null
  createdAt: string | null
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
      created_at: string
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
      createdAt: r.created_at,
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
      createdAt: r?.createdAt ?? null,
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

export type ProofStats = {
  totalRepos: number
  liveProjects: number
  /** Languages across public repos, most-used first */
  languages: Array<{ name: string; repos: number }>
  /** Year of the earliest public repo */
  sinceYear: number | null
}

export async function getProofStats(): Promise<ProofStats> {
  const [{ featured, grid, totalRepos }, repos] = await Promise.all([getPortfolioProjects(), fetchRepos()])
  const counts = new Map<string, number>()
  for (const r of repos) {
    if (r.fork || !r.language || HIDDEN_REPOS.has(r.name)) continue
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1)
  }
  return {
    totalRepos,
    liveProjects: [...featured, ...grid].filter((p) => p.live).length,
    languages: [...counts.entries()]
      .map(([name, n]) => ({ name, repos: n }))
      .sort((a, b) => b.repos - a.repos),
    sinceYear: repos.length ? Math.min(...repos.map((r) => new Date(r.createdAt).getFullYear())) : null,
  }
}

export type ContributionDay = { date: string; count: number }

/**
 * Last year's contribution calendar from GitHub's official GraphQL API.
 * GitHub requires a token for this (any read-only token works). Without
 * GITHUB_TOKEN the site simply hides the graph.
 */
export async function getContributions(): Promise<{ total: number; weeks: ContributionDay[][] } | null> {
  const token = process.env.GITHUB_TOKEN
  if (!token) return null
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
          totalContributions weeks{contributionDays{contributionCount date}}}}}}`,
        variables: { login: GITHUB_USER },
      }),
      next: { revalidate: REVALIDATE_SECONDS },
    })
    if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}`)
    const json = await res.json()
    const cal = json?.data?.user?.contributionsCollection?.contributionCalendar
    if (!cal) return null
    return {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w: { contributionDays: Array<{ contributionCount: number; date: string }> }) =>
        w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
      ),
    }
  } catch (err) {
    console.error('[github] contributions unavailable:', err)
    return null
  }
}
