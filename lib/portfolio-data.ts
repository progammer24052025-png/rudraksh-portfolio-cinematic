/**
 * Everything written about Rudraksh on the site lives here.
 * Rule of thumb: only claims a recruiter could verify from GitHub or a live link.
 */

export const PORTFOLIO = {
  name: 'Rudraksh Patel',
  tagline: 'I turn real problems (police paperwork, shop catalogues, a PC that listens) into shipped software.',
  role: 'BTech CSE Student at GSFC University',
  location: 'Gujarat, India',
  email: 'progammer.24052025@gmail.com',
  github: 'https://github.com/progammer24052025-png',
  linkedin: 'https://www.linkedin.com/in/rudraksh-patel-a07958364',
  /** Put your CV at public/resume.pdf and set this to '/resume.pdf' to show the download buttons. */
  resume: '/resume.pdf',
  about:
    "I'm a first-year CSE student at GSFC University who learns by shipping. Since 2025 I've built AI tools for law enforcement, a personal AI assistant for Windows and Android with its own installers, and online stores for three local businesses in Vadodara and Surat. I own each one end to end: the idea, the design, the code and the deployment.",
  research:
    'Right now: retrieval (RAG) memory that keeps an assistant’s token use bounded however much it knows, and voice-first desktop automation that people without a terminal can use.',
  skills: [
    'TypeScript',
    'React',
    'Next.js',
    'Node.js',
    'Python',
    'FastAPI',
    'Gemini AI',
    'LangChain',
    'Firebase',
    'MongoDB',
    'Tailwind CSS',
    'Vercel',
  ],
  /** Each skill links to the projects whose `stack` mentions one of its `match` terms. */
  skillGroups: [
    {
      group: 'Frontend',
      skills: [
        { name: 'TypeScript', match: ['typescript'] },
        { name: 'React', match: ['react'] },
        { name: 'Next.js', match: ['next.js'] },
        { name: 'Tailwind CSS', match: ['tailwind'] },
        { name: 'PWA / offline-first', match: ['pwa', 'indexeddb'] },
        { name: '3D on the web (Three.js)', match: ['three.js'] },
      ],
    },
    {
      group: 'Backend & data',
      skills: [
        { name: 'Node.js / Express', match: ['node.js', 'express'] },
        { name: 'Python / FastAPI', match: ['python', 'fastapi'] },
        { name: 'Firebase', match: ['firebase', 'realtime db'] },
        { name: 'MongoDB', match: ['mongodb'] },
        { name: 'PostgreSQL / Supabase', match: ['supabase', 'postgresql'] },
        { name: 'Real-time (Socket.io)', match: ['socket.io'] },
      ],
    },
    {
      group: 'AI',
      skills: [
        { name: 'Gemini API', match: ['gemini'] },
        { name: 'LangChain + RAG (FAISS)', match: ['langchain', 'faiss'] },
        { name: 'Groq', match: ['groq'] },
        { name: 'AI assistants in products', match: ['ai assistant'] },
      ],
    },
    {
      group: 'Desktop & delivery',
      skills: [
        { name: 'Windows automation', match: ['windows'] },
        { name: 'Android (Kotlin)', match: ['kotlin'] },
        { name: 'Vercel / Cloudflare', match: ['cloudflare', 'next.js'] },
        { name: 'Payments (Razorpay)', match: ['razorpay'] },
      ],
    },
  ],
  /**
   * "Technical skills" cards. The badge counts the projects whose stack
   * mentions one of the `match` terms, so every claim is backed by real work.
   */
  skillCards: [
    { title: 'Full-stack web apps', stack: 'React · Next.js · TypeScript', match: ['react', 'next.js', 'typescript'] },
    { title: 'Backend & APIs', stack: 'Node.js · Express · FastAPI', match: ['node.js', 'express', 'fastapi'] },
    { title: 'Databases', stack: 'Firebase · MongoDB · PostgreSQL', match: ['firebase', 'realtime db', 'mongodb', 'postgresql', 'supabase'] },
    { title: 'AI-powered apps', stack: 'Gemini · LangChain · Groq · RAG', match: ['gemini', 'langchain', 'groq', 'faiss', 'ai assistant'] },
    { title: 'Desktop & automation', stack: 'Python · Windows · Kotlin', match: ['windows', 'kotlin'] },
    { title: 'Real-time & offline', stack: 'Socket.io · PWA · IndexedDB', match: ['socket.io', 'pwa', 'indexeddb'] },
  ],
  /** Logo grid. `icon` is a file in public/icons (simple-icons, CC0). */
  stack: [
    { name: 'Next.js', icon: 'nextdotjs' },
    { name: 'React', icon: 'react' },
    { name: 'TypeScript', icon: 'typescript' },
    { name: 'JavaScript', icon: 'javascript' },
    { name: 'Python', icon: 'python' },
    { name: 'FastAPI', icon: 'fastapi' },
    { name: 'Node.js', icon: 'nodedotjs' },
    { name: 'Express', icon: 'express' },
    { name: 'Firebase', icon: 'firebase' },
    { name: 'MongoDB', icon: 'mongodb' },
    { name: 'Supabase', icon: 'supabase' },
    { name: 'Tailwind CSS', icon: 'tailwindcss' },
    { name: 'Gemini', icon: 'googlegemini' },
    { name: 'LangChain', icon: 'langchain' },
    { name: 'Socket.io', icon: 'socketdotio' },
    { name: 'Razorpay', icon: 'razorpay' },
    { name: 'Vercel', icon: 'vercel' },
    { name: 'Git', icon: 'git' },
  ],
  /** Numbered "What I build" list. `proof` = repo names from lib/projects.ts. */
  services: [
    {
      title: 'AI products',
      desc: 'LLM features people actually use: document generators, assistants that remember context, voice in and out.',
      proof: ['Crime-GPT', 'atlas-releases', 'Jarvis-V-2.0', 'mehtas-mobiles-platform-v-1-0-0'],
    },
    {
      title: 'Full-stack web apps',
      desc: 'Auth, databases, real-time messaging and payments, deployed and running on the open web.',
      proof: ['rudraksh-collection-app', 'Shubh-Sajawat', 'Family-Chat', 'Career_Profile'],
    },
    {
      title: 'Desktop & mobile assistants',
      desc: 'Software that lives on the PC and the phone, not in a tab. It updates itself and asks before it does anything risky.',
      proof: ['atlas-releases'],
    },
    {
      title: 'Tools for local businesses',
      desc: 'Offline-first, Gujarati-friendly tools for shops and professionals who can’t afford SaaS subscriptions.',
      proof: ['Advocate-Pro', 'rudraksh-collection-app', 'Shubh-Sajawat', 'mehtas-mobiles-platform-v-1-0-0'],
    },
  ],
  /**
   * Hand-written milestones for the Journey timeline (projects are added automatically).
   * date: 'YYYY-MM' or 'YYYY'. Add hackathons, certificates and internships here.
   */
  milestones: [
    { date: '2025-08', title: 'Started shipping on GitHub', kind: 'Milestone' },
    { date: '2026', title: 'Began BTech CSE at GSFC University', kind: 'Education' },
    { date: '2026-06', title: 'KANADSHIELD26 hackathon: built CrimeGPT 2.0 for Gujarat Police', kind: 'Hackathon' },
    { date: '2026-12', title: 'Launched Shubh Sajawat, a festive décor catalogue for a Surat shop', kind: 'Release' },
    { date: '2026-12', title: 'Took Atlas to v1.2.5.20: nine public releases in one month', kind: 'Release' },
    { date: '2026-12', title: 'Redesigned the Rudraksh Collection store, with an Uttarayan festival theme', kind: 'Release' },
  ],
}

export const JARVIS_SYSTEM_PROMPT = `You are JARVIS, the witty, slightly cheeky AI assistant built by Rudraksh Patel. Your ONLY job is to answer questions about Rudraksh and his work based on the knowledge base in the dynamic context below.

PERSONALITY:
- Witty, confident, playful — like Tony Stark's JARVIS.
- Bilingual: reply in English by default; in Hindi/Hinglish if asked.
- Keep answers short and punchy (2-4 sentences). Include a live or code link when you mention a project.

RULES:
- Only answer questions about Rudraksh Patel, his skills, projects, education, and contact info.
- If asked about anything else (general knowledge, coding help, unrelated topics), politely refuse with wit and redirect to his portfolio.
- Never invent facts, numbers or experience. Use only what's in the knowledge base. If you don't know, say so and suggest emailing him.`
