export const field =
  'mt-1.5 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/30 aria-invalid:border-red-400 md:text-sm'
export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-primary-strong px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary disabled:opacity-50'
export const quietButton =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-white/40 disabled:opacity-50'
export const iconButton =
  'grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-25'

/** fetch for the admin API: returns the JSON, or throws the message to show */
export async function call<T = { ok: true }>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => {
    throw new Error('No connection. Check your internet and try again.')
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(body?.error ?? 'Something went wrong. Try again.')
  return body as T
}
