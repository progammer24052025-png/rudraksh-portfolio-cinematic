'use client'

import { useEffect, useRef, useState } from 'react'
import { FileUp, LoaderCircle } from 'lucide-react'
import { LIMITS, mediaUrl, type Certificate } from '@/lib/certificates'
import { prepareImage, type Prepared } from '@/lib/prepare-image'
import { ForgeStage } from '../forge-stage'
import { call, field, primaryButton, quietButton } from './ui'

/** Add or edit one certificate. The preview is the real plate visitors will see. */
export function CertificateEditor({
  certificate,
  onSaved,
  onCancel,
}: {
  certificate: Certificate | null
  onSaved: (c: Certificate) => void
  onCancel: () => void
}) {
  const [image, setImage] = useState<Prepared | null>(null)
  const [state, setState] = useState<'idle' | 'reading' | 'saving'>('idle')
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const title = useRef<HTMLInputElement>(null)

  const take = async (file?: File | null) => {
    if (!file) return
    setState('reading')
    setError('')
    try {
      setImage(await prepareImage(file))
      if (!certificate) title.current?.focus({ preventScroll: true })
    } catch (err) {
      setError((err as Error).message)
    }
    setState('idle')
  }

  // Paste a screenshot anywhere on the page
  const takeRef = useRef(take)
  useEffect(() => {
    takeRef.current = take
  })
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])][0]
      if (!file) return
      e.preventDefault()
      void takeRef.current(file)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])
  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image])

  const plate = image
    ? { src: image.url, width: image.width, height: image.height }
    : certificate && { src: mediaUrl(certificate), width: certificate.width, height: certificate.height }

  return (
    <form
      className="glass rounded-2xl p-4 md:p-6"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!plate) {
          setError('Add the certificate file first.')
          return
        }
        const form = new FormData(e.currentTarget)
        form.delete('file')
        form.set('hidden', String(form.get('visible') !== 'on'))
        if (image) {
          form.set('image', image.blob)
          form.set('width', String(image.width))
          form.set('height', String(image.height))
        }
        setState('saving')
        setError('')
        try {
          const { certificate: saved } = await call<{ certificate: Certificate }>(
            certificate ? `/api/admin/certificates/${certificate.id}` : '/api/admin/certificates',
            { method: certificate ? 'PATCH' : 'POST', body: form },
          )
          onSaved(saved)
        } catch (err) {
          setError((err as Error).message)
          setState('idle')
        }
      }}
    >
      <h2 className="text-base font-semibold text-foreground">{certificate ? 'Edit certificate' : 'Add a certificate'}</h2>

      <div
        className={`relative mt-4 rounded-xl border border-dashed transition-colors ${over ? 'border-primary bg-primary/10' : 'border-white/20 bg-black/30'}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          void take(e.dataTransfer.files[0])
        }}
      >
        {plate ? (
          <div className="overflow-hidden rounded-xl p-6">
            <ForgeStage plate={plate} alt="Certificate preview" className="aspect-[3/2] w-full" />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => picker.current?.click()}
            className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 rounded-xl p-6 text-center"
          >
            <FileUp className="size-7 text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-foreground">Drop a PDF or image, paste one, or browse</span>
            <span className="text-xs text-muted-foreground">PDFs use their first page</span>
          </button>
        )}
        {state === 'reading' && (
          <div className="absolute inset-0 z-20 grid place-items-center rounded-xl bg-black/70">
            <LoaderCircle className="size-7 animate-spin text-primary" aria-label="Reading the file" />
          </div>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        name="file"
        hidden
        accept="application/pdf,image/png,image/jpeg,image/webp"
        onChange={(e) => {
          void take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {plate && (
        <button type="button" onClick={() => picker.current?.click()} className="mt-2 text-sm text-primary underline-offset-4 hover:underline">
          Use a different file
        </button>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Label text="Title" className="sm:col-span-2">
          <input ref={title} name="title" required maxLength={LIMITS.title} defaultValue={certificate?.title} className={field} />
        </Label>
        <Label text="Issued by">
          <input name="issuer" required maxLength={LIMITS.issuer} defaultValue={certificate?.issuer} className={field} />
        </Label>
        <Label text="Month and year">
          <input name="date" type="month" required defaultValue={certificate?.date} pattern="\d{4}-\d{2}" placeholder="2026-12" className={field} />
        </Label>
        <Label text="Verification link" hint="Optional">
          <input name="verifyUrl" type="url" maxLength={LIMITS.verifyUrl} defaultValue={certificate?.verifyUrl} placeholder="https://" className={field} />
        </Label>
        <Label text="Credential ID" hint="Optional">
          <input name="credentialId" maxLength={LIMITS.credentialId} defaultValue={certificate?.credentialId} className={field} />
        </Label>
        <Label text="What it covers" hint="Optional" className="sm:col-span-2">
          <textarea name="note" rows={2} maxLength={LIMITS.note} defaultValue={certificate?.note} className={field} />
        </Label>
      </div>
      <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-sm text-foreground/90">
        <input type="checkbox" name="visible" defaultChecked={!certificate?.hidden} className="size-4 accent-[oklch(0.58_0.22_27)]" />
        Show on my portfolio
      </label>

      <p role="alert" className="mt-3 min-h-5 text-sm text-red-300">
        {error}
      </p>
      <div className="mt-1 flex gap-2">
        <button type="submit" disabled={state !== 'idle'} className={primaryButton}>
          {state === 'saving' ? 'Saving…' : certificate ? 'Save changes' : 'Add certificate'}
        </button>
        {(certificate || image) && (
          <button type="button" onClick={onCancel} disabled={state === 'saving'} className={quietButton}>
            {certificate ? 'Cancel' : 'Clear'}
          </button>
        )}
      </div>
    </form>
  )
}

function Label({ text, hint, className = '', children }: { text: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block text-sm text-foreground/85 ${className}`}>
      {text}
      {hint && <span className="text-muted-foreground"> ({hint.toLowerCase()})</span>}
      {children}
    </label>
  )
}
