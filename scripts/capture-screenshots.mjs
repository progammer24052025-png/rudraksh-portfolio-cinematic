/**
 * Captures real screenshots of the live projects into public/projects/.
 *
 * Uses the Microsoft Edge already installed on Windows (no browser download):
 *   pnpm add -D playwright-core
 *   node scripts/capture-screenshots.mjs            # all targets
 *   node scripts/capture-screenshots.mjs crime-gpt  # just one
 *
 * Image caches are keyed by file name, so when a screenshot changes give its target
 * a new `version` and use the new name in lib/projects.ts, or visitors keep the old one.
 *
 * Run it from the project root. Re-run whenever a project's UI changes.
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'

const TARGETS = [
  { slug: 'atlas', url: 'https://atlas-sage.atlas-sage.workers.dev', mobile: true, settle: 8000 },
  { slug: 'shubh-sajawat', version: '2026-12', url: 'https://shubh-sajawat.vercel.app', mobile: true, settle: 7000 },
  { slug: 'anniversary', url: 'https://anniversarywishes-by-rdp.vercel.app', mobile: true, settle: 5000 },
  { slug: 'crime-gpt', url: 'https://crime-gpt-gamma.vercel.app', mobile: true },
  { slug: 'rudraksh-collection', version: '2026-12', url: 'https://rudraksh-collection-app-beta.vercel.app', mobile: true, settle: 9000 },
  { slug: 'advocate-pro', version: '2026-12', url: 'https://advocate-pro-pi.vercel.app', mobile: true },
  { slug: 'mehtas-mobiles', url: 'https://mehtas-mobiles-platform-v-1-0-0-five.vercel.app', mobile: true },
  // Family Chat's backend wasn't responding (2026-11-30). Add it back once it's up:
  // { slug: 'family-chat', url: 'https://family-chat-eqff.vercel.app', mobile: true, settle: 8000, waitGone: '.animate-spin' },
  { slug: 'career-profile', url: 'https://career-profile-beryl.vercel.app' },
  { slug: 'streamx', url: 'https://progammer24052025-png.github.io/streamx-platform/home.html' },
]

const OUT = path.resolve(process.cwd(), 'public', 'projects')
const only = process.argv[2]
const channel = process.env.BROWSER_CHANNEL || 'msedge'

const browser = await chromium.launch({ channel })

async function shoot(target, kind) {
  const viewport = kind === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: kind === 'mobile' ? 2 : 1,
    isMobile: kind === 'mobile',
    hasTouch: kind === 'mobile',
    colorScheme: 'dark',
  })
  const page = await ctx.newPage()
  try {
    await page.goto(target.url, { waitUntil: 'networkidle', timeout: 45_000 }).catch(() => {})
    if (target.waitGone) {
      await page
        .waitForFunction((sel) => !document.querySelector(sel), target.waitGone, { timeout: 90_000 })
        .catch(() => console.warn('  …still loading after 90s:', target.slug))
    }
    await page.waitForTimeout(target.settle ?? 3500) // let intro animations settle
    // Close promo pop-ups / toasts so the shot shows the product itself
    await page.keyboard.press('Escape').catch(() => {})
    await page
      .locator('button[aria-label*="close" i], button[aria-label*="dismiss" i]')
      .first()
      .click({ timeout: 1500 })
      .catch(() => {})
    await page.waitForTimeout(600)
    const dir = path.join(OUT, target.slug)
    await mkdir(dir, { recursive: true })
    const file = path.join(dir, `${kind}${target.version ? `-${target.version}` : ''}.jpg`)
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 })
    console.log('✓', path.relative(process.cwd(), file))
  } catch (err) {
    console.error('✗', target.slug, kind, err.message)
  } finally {
    await ctx.close()
  }
}

for (const t of TARGETS) {
  if (only && t.slug !== only) continue
  await shoot(t, 'desktop')
  if (t.mobile) await shoot(t, 'mobile')
}

await browser.close()
