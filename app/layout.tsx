import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Archivo_Black, Space_Grotesk } from 'next/font/google'
import './globals.css'
import { PORTFOLIO } from '@/lib/portfolio-data'

// Heavy, wide display face for headings (closest free match to the reference look)
const display = Archivo_Black({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-heading',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-body',
})

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rudraksh-portfolio-cinematic.vercel.app'
const TITLE = 'Rudraksh Patel: AI & Full-Stack Developer'
const DESCRIPTION =
  'BTech CSE student at GSFC University who ships real products: CrimeGPT for Gujarat Police, an AI assistant for Windows and Android, and online stores for local businesses.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s · Rudraksh Patel' },
  description: DESCRIPTION,
  authors: [{ name: PORTFOLIO.name, url: PORTFOLIO.github }],
  creator: PORTFOLIO.name,
  keywords: ['Rudraksh Patel', 'portfolio', 'full-stack developer', 'AI developer', 'Next.js', 'React', 'GSFC University', 'Vadodara', 'Surat'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Rudraksh Patel',
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
}

/** Structured data so search engines know who this page is about. */
const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PORTFOLIO.name,
  url: SITE_URL,
  jobTitle: 'Full-Stack & AI Developer',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'GSFC University' },
  address: { '@type': 'PostalAddress', addressRegion: 'Gujarat', addressCountry: 'IN' },
  sameAs: [PORTFOLIO.github, PORTFOLIO.linkedin],
  knowsAbout: PORTFOLIO.skills,
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#120b0b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`bg-background ${display.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Skip the intro on repeat visits in this session, before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(sessionStorage.getItem('intro-seen'))document.documentElement.classList.add('intro-seen')}catch(e){}",
          }}
        />
      </head>
      <body className="antialiased font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }}
        />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
