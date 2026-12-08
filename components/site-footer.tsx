import { PORTFOLIO } from '@/lib/portfolio-data'

const LINKS = [
  { label: 'PROJECTS', href: '#projects' },
  { label: 'ABOUT', href: '#about' },
  { label: 'SERVICES', href: '#services' },
  { label: 'SKILLS', href: '#skills' },
  { label: 'CONTACT', href: '#contact' },
]

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-white/10 px-5 py-10 md:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-lg text-foreground">
            <span className="text-primary">R</span>UDRAKSH<span className="text-primary">.</span>
          </p>
          <p className="mt-1 text-[10px] tracking-[0.25em] text-muted-foreground">FULL-STACK &amp; AI DEVELOPER</p>
        </div>
        <div className="flex gap-2">
          <a
            href={PORTFOLIO.github}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/12 px-4 py-2 text-[10px] font-semibold tracking-[0.2em] text-foreground/85 transition-colors hover:border-primary hover:text-primary"
          >
            GITHUB
          </a>
          <a
            href={PORTFOLIO.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/12 px-4 py-2 text-[10px] font-semibold tracking-[0.2em] text-foreground/85 transition-colors hover:border-primary hover:text-primary"
          >
            LINKEDIN
          </a>
        </div>
        <div className="md:text-right">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 md:justify-end">
            {LINKS.map((l) => (
              <a key={l.label} href={l.href} className="text-[10px] tracking-[0.22em] text-foreground/70 hover:text-primary">
                {l.label}
              </a>
            ))}
          </nav>
          <p className="mt-3 text-[10px] tracking-[0.15em] text-muted-foreground">
            © {new Date().getFullYear()} Rudraksh Patel. Designed &amp; built by me with Next.js.
          </p>
        </div>
      </div>
    </footer>
  )
}
