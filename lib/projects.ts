/**
 * Curated project showcase.
 *
 * Every project here maps to a real GitHub repo (`repo`). Live stats
 * (stars, last push, language) are merged in from the GitHub API at build
 * time — see lib/github.ts. Images are real screenshots of the deployed
 * projects (captured by scripts/capture-screenshots.mjs) or images taken
 * from the project's own repository.
 *
 * To feature a project: set `featured: true` and give it `problem`/`built`.
 * To hide a repo from the "More on GitHub" list: add it to HIDDEN_REPOS.
 */

export const GITHUB_USER = 'progammer24052025-png'

export type ProjectCategory = 'AI' | 'Full-Stack' | 'Desktop' | 'Frontend'

export type ProjectImages = {
  /** Wide screenshot shown in the laptop frame / card */
  desktop?: string
  /** Tall screenshot shown in the phone frame */
  mobile?: string
  /** Optional floating card (used when there is no phone view, e.g. desktop apps) */
  extra?: string
}

export type CuratedProject = {
  repo: string
  title: string
  tagline: string
  categories: ProjectCategory[]
  stack: string[]
  live?: string
  badge?: string
  featured?: boolean
  problem?: string
  built?: string[]
  images: ProjectImages
}

export const PROJECTS: CuratedProject[] = [
  {
    repo: 'Crime-GPT',
    title: 'CrimeGPT 2.0',
    tagline: 'AI investigation & legal-document platform for Indian law enforcement.',
    badge: 'Hackathon · KANADSHIELD26',
    categories: ['AI', 'Full-Stack'],
    stack: ['TypeScript', 'React', 'Gemini AI', 'BNSS 2023'],
    live: 'https://crime-gpt-gamma.vercel.app',
    featured: true,
    problem:
      'Investigating officers re-type the same victim, accused and incident details into every legal document a case needs.',
    built: [
      'One unified case-data pool, reused automatically across every document',
      'Generator for 10 court-ready formats: FIR, Chargesheet, Remand, Panchanama, LERS and more',
      'Formats aligned with Indian criminal procedure (BNSS 2023)',
    ],
    images: { desktop: '/projects/crime-gpt/desktop.jpg', mobile: '/projects/crime-gpt/mobile.jpg' },
  },
  {
    repo: 'Jarvis-Advance-V-1.0.0',
    title: 'Jarvis',
    tagline: 'A voice-first personal AI assistant for Windows that runs your PC for you.',
    badge: 'Desktop app · v1.0.2 installer',
    categories: ['AI', 'Desktop'],
    stack: ['Python', 'Gemini AI', 'Kotlin', 'PowerShell'],
    live: `https://github.com/${GITHUB_USER}/Jarvis-Advance-V-1.0.0/releases/latest`,
    featured: true,
    problem:
      'Desktop assistants either live in a browser tab or need a terminal to set up. Normal people can use neither.',
    built: [
      'Real-time, interruptible voice conversation that controls apps, files, research and reminders',
      'One-click MSI installer with an 8-step guided setup. No Python or command line needed',
      'Privacy by design: obeys only its owner, keeps data on the PC, asks before anything risky',
    ],
    images: {
      desktop: '/projects/jarvis/setup-4-voice-audio.png',
      extra: '/projects/jarvis/social-preview.png',
    },
  },
  {
    repo: 'rudraksh-collection-app',
    title: 'Rudraksh Collection',
    tagline: 'Clothing store for men, women & kids in Vadodara, with its own admin console.',
    categories: ['Full-Stack'],
    stack: ['Next.js 16', 'Firebase Auth', 'Realtime DB', 'Cloudflare Workers'],
    live: 'https://rudraksh-collection-app-beta.vercel.app',
    featured: true,
    problem:
      'A family clothing store needed to sell online and manage its own catalogue without paying for a SaaS store.',
    built: [
      'Storefront and staff admin console in one Next.js 16 app',
      'Phone OTP, Google and email sign-in through Firebase Auth',
      'Seed scripts and an end-to-end smoke test for the database layer',
    ],
    images: {
      desktop: '/projects/rudraksh-collection/desktop.jpg',
      mobile: '/projects/rudraksh-collection/mobile.jpg',
    },
  },
  {
    repo: 'Shubh-Sajawat',
    title: 'Shubh Sajawat',
    tagline: 'Festive décor catalogue for a Surat shop: retail, wholesale and event décor, ordered on WhatsApp.',
    categories: ['Full-Stack'],
    stack: ['Next.js 16', 'TypeScript', 'Tailwind CSS', 'Firebase Auth', 'Realtime DB', 'Vercel'],
    live: 'https://shubh-sajawat.vercel.app',
    featured: true,
    problem:
      'A festive decoration shop takes orders on WhatsApp and needed a catalogue customers can browse, without a payment gateway or monthly fees.',
    built: [
      'Catalogue with search, retail/wholesale filters and a one-tap WhatsApp enquiry list',
      'Staff admin panel: products, photos, gallery, enquiries and festival banners',
      'Photos compressed in the browser and served from the Vercel CDN, with instant cache refresh. Lighthouse 100 for SEO and accessibility',
    ],
    images: {
      desktop: '/projects/shubh-sajawat/desktop.jpg',
      mobile: '/projects/shubh-sajawat/mobile.jpg',
    },
  },
  {
    repo: 'Advocate-Pro',
    title: 'Advocate Pro',
    tagline: 'An offline-first legal practice manager for Gujarati advocates.',
    categories: ['Frontend'],
    stack: ['JavaScript', 'PWA', 'IndexedDB', 'Voice input'],
    live: 'https://advocate-pro-pi.vercel.app',
    featured: true,
    problem:
      'Advocates track cases, hearings and fees on paper, and court drafting tools assume a constant internet connection.',
    built: [
      'Installable PWA that works fully offline after the first load',
      'Case library, hearing calendar, fee tracker and printable receipts',
      '13 official legal templates (Vakalatnama, Bail Application, Plaint…) with a step-by-step wizard',
    ],
    images: {
      desktop: '/projects/advocate-pro/desktop.jpg',
      mobile: '/projects/advocate-pro/mobile.jpg',
    },
  },
  {
    repo: 'Family-Chat',
    title: 'Family Chat',
    tagline: 'Real-time chat with custom JWT auth, presence and image sharing.',
    categories: ['Full-Stack'],
    stack: ['React', 'Node.js', 'Socket.io', 'MongoDB'],
    // Backend wasn't responding on 2026-11-30: no live link or screenshot until it's back up.
    images: {},
  },

  // ── Grid projects ─────────────────────────────────────────────
  {
    repo: 'mehtas-mobiles-platform-v-1-0-0',
    title: "Mehta's Mobiles",
    tagline: 'Phone & accessories store for a Vadodara shop, with a built-in AI shopping assistant.',
    categories: ['AI', 'Full-Stack'],
    stack: ['Next.js', 'TypeScript', 'Tailwind', 'AI assistant'],
    live: 'https://mehtas-mobiles-platform-v-1-0-0-five.vercel.app',
    featured: true,
    problem:
      'A local phone shop needed to sell online, including open-box stock, and help shoppers pick the right phone.',
    built: [
      'Storefront with category and brand browsing, search, wishlist and cart',
      'AI shopping assistant available on every page',
      'Mobile-first layout: most of its customers shop from their phones',
    ],
    images: {
      desktop: '/projects/mehtas-mobiles/desktop.jpg',
      mobile: '/projects/mehtas-mobiles/mobile.jpg',
    },
  },
  {
    repo: 'Career_Profile',
    title: 'CareerProfile',
    tagline: 'Compares a student’s skills against transparent requirements for 10 careers.',
    categories: ['Full-Stack'],
    stack: ['Next.js', 'Supabase', 'PostgreSQL'],
    live: 'https://career-profile-beryl.vercel.app',
    images: { desktop: '/projects/career-profile/desktop.jpg' },
  },
  {
    repo: 'Jarvis-V-2.0',
    title: 'J.A.R.V.I.S 2.0',
    tagline: 'Web AI assistant with RAG memory, live web search and streaming speech.',
    categories: ['AI'],
    stack: ['FastAPI', 'LangChain', 'Groq', 'FAISS'],
    images: {},
  },
  {
    repo: 'IndiGlow-v-1.0.0',
    title: 'IndiGlow',
    tagline: 'Social platform with an Indian-heritage design: mixed video and story feed.',
    categories: ['Full-Stack'],
    stack: ['Next.js', 'Firebase'],
    images: {},
  },
  {
    repo: 'Quick-bite',
    title: 'Quick Bite',
    tagline: 'Food delivery system with customer, driver and admin apps and live GPS tracking.',
    categories: ['Full-Stack'],
    stack: ['Firebase', 'PHP', 'Leaflet', 'Razorpay'],
    images: {},
  },
  {
    repo: 'streamx-platform',
    title: 'StreamX',
    tagline: 'Streaming-style browsing UI with filtering, modals and a splash loader.',
    categories: ['Frontend'],
    stack: ['HTML', 'CSS', 'JavaScript'],
    live: `https://${GITHUB_USER}.github.io/streamx-platform/home.html`,
    images: { desktop: '/projects/streamx/desktop.jpg' },
  },
  {
    repo: 'airbnb-clone',
    title: 'Airbnb Clone',
    tagline: 'Listings, favourites, bookings and a host panel, built on Express and EJS.',
    categories: ['Full-Stack'],
    stack: ['Node.js', 'Express', 'EJS', 'Tailwind'],
    images: {},
  },
]

/** Repos that never appear on the site (duplicates, scratch, profile repo). */
export const HIDDEN_REPOS = new Set([
  GITHUB_USER,
  'my_portfolio',
  'my-protfolio',
  'rudraksh-portfolio-cinematic',
  'Python-Codes',
  'atlas-releases',
  'stream-x',
  'Crime-GPT-V2',
  'Scam-Radar-India_V-1',
])
