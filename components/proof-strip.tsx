import { getContributions, getProofStats } from '@/lib/github'
import { StatsStripView } from './stats-strip'

/** Server wrapper: real numbers from GitHub, refreshed with the page (ISR). */
export async function StatsStrip() {
  const [stats, contributions] = await Promise.all([getProofStats(), getContributions()])
  return <StatsStripView stats={stats} contributions={contributions} />
}
