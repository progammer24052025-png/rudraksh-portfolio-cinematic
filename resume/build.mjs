// Prints the resumes in resume/ to PDFs in public/ with headless Chrome or Edge:
//   resume.html     -> public/resume.pdf      (designed, for people)
//   resume-ats.html -> public/resume-ats.pdf  (plain, for job portals)
// Usage: node resume/build.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const browsers = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const browser = browsers.find((p) => existsSync(p))
if (!browser) throw new Error('No Chrome/Edge found; set CHROME_PATH')

for (const name of ['resume', 'resume-ats']) {
  const src = pathToFileURL(join(root, 'resume', `${name}.html`)).href
  const out = join(root, 'public', `${name}.pdf`)
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${out}`, src], {
    stdio: 'ignore',
  })
  console.log(`wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`)
}
