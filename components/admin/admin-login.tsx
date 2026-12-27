'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { call, field, primaryButton } from './ui'

export function AdminLogin() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <main className="grid min-h-svh place-items-center p-5">
      <form
        className="glass w-full max-w-sm rounded-2xl p-6 md:p-8"
        onSubmit={async (e) => {
          e.preventDefault()
          const password = new FormData(e.currentTarget).get('password')
          setBusy(true)
          setError('')
          try {
            await call('/api/admin/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ password }),
            })
            router.refresh()
          } catch (err) {
            setError((err as Error).message)
            setBusy(false)
          }
        }}
      >
        <h1 className="font-display text-2xl text-foreground">
          Portfolio admin<span className="text-primary">.</span>
        </h1>
        {/* Lets password managers file the login under a name */}
        <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
        <label className="mt-6 block text-sm text-foreground/85" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-describedby="login-error"
          aria-invalid={Boolean(error)}
          className={field}
        />
        <p id="login-error" role="alert" className="mt-2 min-h-5 text-sm text-red-300">
          {error}
        </p>
        <button type="submit" disabled={busy} className={`${primaryButton} mt-2 w-full`}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
