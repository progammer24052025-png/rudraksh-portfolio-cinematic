import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { getPortfolioProjects } from '@/lib/github'
import { PORTFOLIO } from '@/lib/portfolio-data'

type Entry = {
  key: string
  year: string
  month: string | null
  sort: string
  kind: string
  title: string
  detail?: string
  href?: string
  image?: string
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

function parse(date: string) {
  const [y, m] = date.split('-')
  return { year: y, month: m ? MONTHS[Number(m) - 1] : null, sort: m ? `${y}-${m}` : `${y}-00` }
}

/**
 * Year-by-year timeline. Project entries come from each repo's real
 * GitHub creation date; milestones (education, hackathons, releases)
 * are hand-written in lib/portfolio-data.ts.
 */
export async function Journey() {
  const { featured, grid } = await getPortfolioProjects()

  const entries: Entry[] = [
    ...[...featured, ...grid]
      .filter((p) => p.createdAt)
      .map((p) => {
        const d = parse(p.createdAt!.slice(0, 7))
        return {
          key: p.repo,
          ...d,
          kind: 'Shipped',
          title: p.title,
          detail: p.tagline,
          href: p.live ?? p.url,
          image: p.images.desktop,
        }
      }),
    ...PORTFOLIO.milestones.map((m) => ({ key: m.title, ...parse(m.date), kind: m.kind, title: m.title })),
  ].sort((a, b) => a.sort.localeCompare(b.sort))

  const years = [...new Set(entries.map((e) => e.year))]

  return (
    <section id="journey" className="border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <span className="text-xs tracking-[0.3em] text-primary">TIMELINE · FROM GITHUB HISTORY</span>
        <h2 className="mt-2 font-display text-6xl text-foreground md:text-8xl">
          JOURNEY<span className="text-primary">.</span>
        </h2>

        <div className="mt-16 flex flex-col gap-20">
          {years.map((year) => (
            <div key={year} className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <div className="md:sticky md:top-24 md:self-start">
                <span className="font-display text-7xl leading-none text-stroke md:text-9xl">{year}</span>
              </div>

              <ol className="relative flex flex-col gap-6 border-l border-border pl-6 md:pl-10">
                {entries
                  .filter((e) => e.year === year)
                  .map((e) => {
                    const Card = e.href ? 'a' : 'div'
                    return (
                      <li key={e.key} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[29px] top-2 size-2.5 rounded-full md:-left-[45px] ${e.kind === 'Shipped' ? 'bg-primary' : 'border border-primary bg-background'}`}
                        />
                        <Card
                          {...(e.href ? { href: e.href, target: '_blank', rel: 'noopener noreferrer' } : {})}
                          className={`group flex gap-5 ${e.href ? 'transition-colors' : ''}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-3 text-[10px] tracking-[0.25em]">
                              {e.month && <span className="text-muted-foreground">{e.month}</span>}
                              <span
                                className={`border px-1.5 py-0.5 ${e.kind === 'Shipped' ? 'border-primary/40 text-primary' : 'border-foreground/25 text-foreground/80'}`}
                              >
                                {e.kind.toUpperCase()}
                              </span>
                            </div>
                            <h3 className="mt-2 flex items-center gap-2 text-lg text-foreground group-hover:text-primary md:text-xl">
                              {e.title}
                              {e.href && (
                                <ArrowUpRight
                                  className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                                  aria-hidden="true"
                                />
                              )}
                            </h3>
                            {e.detail && <p className="mt-1 text-sm text-muted-foreground">{e.detail}</p>}
                          </div>
                          {e.image && (
                            <div className="relative hidden aspect-[16/10] w-40 shrink-0 overflow-hidden rounded-sm border border-border sm:block">
                              <Image
                                src={e.image}
                                alt=""
                                fill
                                sizes="160px"
                                className="object-cover object-top grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                              />
                            </div>
                          )}
                        </Card>
                      </li>
                    )
                  })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
