/** Centered section title in the reference style: red eyebrow, big title with a full stop, red underline. */
export function SectionHeading({
  eyebrow,
  title,
  id,
  children,
}: {
  eyebrow: string
  title: string
  id?: string
  children?: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 text-center">
      <span className="text-[11px] font-semibold tracking-[0.3em] text-primary">{eyebrow.toUpperCase()}</span>
      <h2 id={id} className="mt-2 font-display text-4xl leading-none text-foreground md:text-6xl">
        {title.toUpperCase()}
        <span className="text-primary">.</span>
      </h2>
      <span className="mx-auto mt-4 block h-0.5 w-14 rounded bg-primary" aria-hidden="true" />
      {children && <div className="mt-5 text-sm leading-relaxed text-muted-foreground md:text-base">{children}</div>}
    </div>
  )
}
