import { HangingId } from './hanging-id'
import { PORTFOLIO } from '@/lib/portfolio-data'

/** Swap for your real photo; a tight head-and-shoulders crop works best. */
const ID_PHOTO = '/images/rudraksh-hero.webp'

/** About: glass text card + a hanging ID badge that swings gently on its lanyard. */
export function About() {
  const focus = PORTFOLIO.services.map((s) => s.title)

  return (
    <section id="about" aria-labelledby="about-title" className="px-3 py-20 md:px-6 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <span className="text-[11px] font-semibold tracking-[0.3em] text-primary">ENGINEER · DEVELOPER · BUILDER</span>
          <h2 id="about-title" className="mt-2 font-display text-4xl leading-none text-foreground md:text-6xl">
            ABOUT ME<span className="text-primary">.</span>
          </h2>

          <div className="glass mt-8 rounded-3xl p-6 md:p-8">
            <p className="text-base leading-relaxed text-foreground md:text-lg">{PORTFOLIO.about}</p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{PORTFOLIO.research}</p>

            <h3 className="mt-7 text-[10px] font-semibold tracking-[0.3em] text-primary">TECHNOLOGIES</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {PORTFOLIO.skills.map((s) => (
                <li key={s} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-foreground/85">
                  {s}
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-[10px] font-semibold tracking-[0.3em] text-primary">AREAS OF FOCUS</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {focus.map((f) => (
                <li key={f} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs text-foreground">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Hanging ID badge: grab it or swipe past it to swing it */}
        <div className="mx-auto flex w-full justify-center">
          <HangingId photo={ID_PHOTO} />
        </div>
      </div>
    </section>
  )
}
