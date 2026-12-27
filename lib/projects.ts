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
  /** Second button instead of "source code", for projects whose source is private */
  link?: { label: string; href: string }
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
    // Atlas's source is private; atlas-releases is its public installer repo.
    repo: 'atlas-releases',
    title: 'Atlas',
    tagline: 'A personal AI assistant that lives on your Windows PC and Android phone, and gets things done on both.',
    badge: 'Windows + Android · v1.2.5.20',
    categories: ['AI', 'Desktop'],
    stack: ['Python', 'FastAPI', 'Kotlin', 'Groq', 'LangChain', 'FAISS', 'Windows', 'Android'],
    live: `https://github.com/${GITHUB_USER}/atlas-releases/releases/latest`,
    link: { label: 'Website', href: 'https://atlas-sage.atlas-sage.workers.dev' },
    featured: true,
    problem:
      'Most AI assistants can only talk. They can’t open your apps, find your files or message someone, and your history lives in someone else’s cloud.',
    built: [
      'Runs several requests from one message in order: opens apps, clicks, types, sends files and WhatsApp messages',
      'Asks before anything risky, with Approve and Deny as a Windows notification or by voice',
      'Android companion app paired with the PC, and installers that update themselves',
      'Data stays on the PC, with consent, export and delete built around India’s DPDP Act 2023',
    ],
    images: { desktop: '/projects/atlas/desktop.jpg', mobile: '/projects/atlas/mobile.jpg' },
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
      'Storefront and staff admin console in one Next.js 16 app, with phone OTP, Google and email sign-in',
      'December 2026 redesign: a live shop window, search that suggests what’s in stock, and photos for each colour',
      'Festival themes that dress the whole shop on set dates, starting with Uttarayan',
      'Share previews showing the chosen colour, price and offer, plus a smoke test for the database layer',
    ],
    images: {
      desktop: '/projects/rudraksh-collection/desktop-2026-12.jpg',
      mobile: '/projects/rudraksh-collection/mobile-2026-12.jpg',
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
      'Catalogue with site-wide search, retail/wholesale filters and a one-tap WhatsApp enquiry list',
      'Staff admin panel with Ctrl+K search: products, photos, gallery, enquiries and festival banners',
      'Photos compressed in the browser and served from the Vercel CDN, with instant cache refresh. Lighthouse 100 for SEO and accessibility',
    ],
    images: {
      desktop: '/projects/shubh-sajawat/desktop-2026-12.jpg',
      mobile: '/projects/shubh-sajawat/mobile-2026-12.jpg',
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
      desktop: '/projects/advocate-pro/desktop-2026-12.jpg',
      mobile: '/projects/advocate-pro/mobile-2026-12.jpg',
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
    repo: 'DreamScape-V-1.0.0-',
    title: 'DreamScape',
    tagline: 'A cozy 3D island-building game for the browser. It works offline and saves on your own device.',
    categories: ['Frontend'],
    stack: ['Next.js', 'TypeScript', 'Three.js', 'React Three Fiber', 'Zustand', 'PWA'],
    images: { desktop: '/projects/dreamscape/desktop.jpg' },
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
    repo: 'Nexus-Learn',
    title: 'Nexus Learn',
    tagline: 'Competency-training prototype with learner, trainer and admin views, running on demo data.',
    badge: 'Prototype',
    categories: ['Full-Stack'],
    stack: ['Next.js 16', 'TypeScript', 'Firebase', 'Tailwind CSS'],
    images: { desktop: '/projects/nexus-learn/desktop.jpg' },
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
    repo: 'streamx-platform',
    title: 'StreamX',
    tagline: 'Streaming-style browsing UI with filtering, modals and a splash loader.',
    categories: ['Frontend'],
    stack: ['HTML', 'CSS', 'JavaScript'],
    live: `https://${GITHUB_USER}.github.io/streamx-platform/home.html`,
    images: { desktop: '/projects/streamx/desktop.jpg' },
  },
  {
    repo: 'Happy-Marriage-Anniversary-website',
    title: 'Anniversary Surprise',
    tagline: 'A scroll-driven 3D greeting: a photo dissolves into stars, with music generated in the browser.',
    categories: ['Frontend'],
    stack: ['JavaScript', 'Three.js', 'Web Audio'],
    live: 'https://anniversarywishes-by-rdp.vercel.app',
    images: { desktop: '/projects/anniversary/desktop.jpg', mobile: '/projects/anniversary/mobile.jpg' },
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
  'stream-x',
  'Crime-GPT-V2',
  'Scam-Radar-India_V-1',
  // README-only repos (no code yet): add back once their code is pushed
  'Quick-bite',
  'VidCraftAi',
  'AuraConnect',
])
