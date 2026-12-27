import type { Metadata } from 'next'
import { CertificateAdmin } from '@/components/admin/certificate-admin'
import { AdminLogin } from '@/components/admin/admin-login'
import { MIN_PASSWORD, adminReady, isAdmin } from '@/lib/admin-auth'
import { listAll, storageReady } from '@/lib/certificate-store'

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false }, alternates: { canonical: null } }
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  if (!adminReady()) {
    return (
      <Notice title="Set your admin password">
        Add <code>ADMIN_PASSWORD</code> with at least {MIN_PASSWORD} characters, in Vercel under Settings → Environment Variables and
        in <code>.env.local</code> on your PC. Then redeploy, or restart the dev server.
      </Notice>
    )
  }
  if (!(await isAdmin())) return <AdminLogin />
  if (!storageReady()) {
    return (
      <Notice title="Connect storage to start">
        In Vercel, open this project → Storage → Create → Blob, choose public access, and connect it to the project. Then redeploy.
      </Notice>
    )
  }
  return <CertificateAdmin initial={await listAll()} />
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh place-items-center p-5">
      <div className="glass max-w-lg rounded-2xl p-6 md:p-8">
        <h1 className="font-display text-2xl text-foreground">{title}</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground [&_code]:rounded [&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_code]:text-foreground">
          {children}
        </p>
      </div>
    </main>
  )
}
