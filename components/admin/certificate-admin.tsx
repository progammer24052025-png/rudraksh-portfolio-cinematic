'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { MotionConfig, Reorder, useDragControls } from 'framer-motion'
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, GripVertical, LogOut, Pencil, Trash2 } from 'lucide-react'
import { formatDate, mediaUrl, type Certificate } from '@/lib/certificates'
import { CertificateEditor } from './certificate-editor'
import { call, iconButton, primaryButton, quietButton } from './ui'

export function CertificateAdmin({ initial }: { initial: Certificate[] }) {
  const router = useRouter()
  const [list, setList] = useState(initial)
  const [editing, setEditing] = useState<Certificate | null>(null)
  const [round, setRound] = useState(0) // a new number gives a fresh, empty form
  const [status, setStatus] = useState<{ text: string; bad?: boolean }>({ text: '' })
  const [doomed, setDoomed] = useState<Certificate | null>(null)
  const [busy, setBusy] = useState(false)
  const confirm = useRef<HTMLDialogElement>(null)
  const editor = useRef<HTMLDivElement>(null)
  const saved = useRef(initial) // the order storage has, to go back to if a save fails

  const settle = (next: Certificate[]) => {
    saved.current = next
    setList(next)
  }

  const saveOrder = async (next: Certificate[]) => {
    if (next.every((c, i) => c.id === saved.current[i]?.id)) return
    const before = saved.current
    settle(next)
    try {
      await call('/api/admin/certificates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: next.map((c) => c.id) }),
      })
      setStatus({ text: 'Order saved.' })
    } catch (err) {
      settle(before)
      setStatus({ text: (err as Error).message, bad: true })
    }
  }

  const move = (i: number, by: number) => {
    const next = [...list]
    next.splice(i + by, 0, ...next.splice(i, 1))
    void saveOrder(next)
  }

  const toggleHidden = async (c: Certificate) => {
    const form = new FormData()
    for (const k of ['title', 'issuer', 'date', 'credentialId', 'verifyUrl', 'note'] as const) if (c[k]) form.set(k, c[k])
    form.set('hidden', String(!c.hidden))
    try {
      const { certificate } = await call<{ certificate: Certificate }>(`/api/admin/certificates/${c.id}`, { method: 'PATCH', body: form })
      settle(saved.current.map((x) => (x.id === c.id ? certificate : x)))
      setStatus({ text: certificate.hidden ? `“${c.title}” is hidden from your portfolio.` : `“${c.title}” is on your portfolio.` })
    } catch (err) {
      setStatus({ text: (err as Error).message, bad: true })
    }
  }

  const remove = async () => {
    if (!doomed) return
    setBusy(true)
    try {
      await call(`/api/admin/certificates/${doomed.id}`, { method: 'DELETE' })
      settle(saved.current.filter((c) => c.id !== doomed.id))
      if (editing?.id === doomed.id) {
        setEditing(null)
        setRound((r) => r + 1)
      }
      setStatus({ text: `Deleted “${doomed.title}”.` })
    } catch (err) {
      setStatus({ text: (err as Error).message, bad: true })
    }
    setBusy(false)
    confirm.current?.close()
  }

  const onSaved = (c: Certificate) => {
    settle(editing ? saved.current.map((x) => (x.id === c.id ? c : x)) : [c, ...saved.current])
    setStatus({ text: editing ? `Saved “${c.title}”.` : `Added “${c.title}”. ${c.hidden ? 'It is hidden for now.' : 'It is on your portfolio.'}` })
    setEditing(null)
    setRound((r) => r + 1)
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-10">
        <header className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto font-display max-sm:w-full text-2xl text-foreground md:text-3xl">
            Certificates<span className="text-primary">.</span>
          </h1>
          <a href="/#certificates" target="_blank" rel="noopener" className={quietButton}>
            <ExternalLink className="size-4" aria-hidden="true" />
            View portfolio
          </a>
          <button
            type="button"
            className={quietButton}
            onClick={async () => {
              await call('/api/admin/session', { method: 'DELETE' }).catch(() => {})
              router.refresh()
            }}
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </header>

        <p role="status" className={`mt-3 min-h-6 text-sm ${status.bad ? 'text-red-300' : 'text-emerald-300'}`}>
          {status.text}
        </p>

        <div className="mt-2 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_1.05fr]">
          <div ref={editor} className="scroll-mt-4 lg:order-2">
            <CertificateEditor
              key={editing?.id ?? `new-${round}`}
              certificate={editing}
              onSaved={onSaved}
              onCancel={() => {
                setEditing(null)
                setRound((r) => r + 1)
              }}
            />
          </div>

          <section aria-labelledby="list-title">
            <h2 id="list-title" className="text-base font-semibold text-foreground">
              On your portfolio
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {list.length ? 'The first one is what visitors see first. Drag to reorder.' : 'Nothing here yet. Add your first certificate and it appears on the site.'}
            </p>
            <Reorder.Group axis="y" values={list} onReorder={setList} className="mt-4 flex flex-col gap-2">
              {list.map((c, i) => (
                <Row
                  key={c.id}
                  cert={c}
                  active={editing?.id === c.id}
                  first={i === 0}
                  last={i === list.length - 1}
                  onDrop={() => void saveOrder(list)}
                  onMove={(by) => move(i, by)}
                  onHide={() => void toggleHidden(c)}
                  onEdit={() => {
                    setEditing(c)
                    setStatus({ text: '' })
                    editor.current?.scrollIntoView({ block: 'nearest' })
                  }}
                  onDelete={() => {
                    setDoomed(c)
                    confirm.current?.showModal()
                  }}
                />
              ))}
            </Reorder.Group>
          </section>
        </div>

        <dialog
          ref={confirm}
          aria-labelledby="delete-title"
          className="m-auto w-[min(26rem,92vw)] rounded-2xl border border-white/15 bg-[#170e0f] p-6 text-foreground backdrop:bg-black/75"
        >
          <h2 id="delete-title" className="text-lg font-semibold">
            Delete “{doomed?.title}”?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            This removes the image and its details for good. To take it off the site but keep it here, hide it instead.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className={quietButton} onClick={() => confirm.current?.close()}>
              Keep it
            </button>
            <button type="button" className={primaryButton} disabled={busy} onClick={() => void remove()}>
              {busy ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </dialog>
      </main>
    </MotionConfig>
  )
}

function Row({
  cert,
  active,
  first,
  last,
  onDrop,
  onMove,
  onHide,
  onEdit,
  onDelete,
}: {
  cert: Certificate
  active: boolean
  first: boolean
  last: boolean
  onDrop: () => void
  onMove: (by: 1 | -1) => void
  onHide: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const drag = useDragControls()
  return (
    <Reorder.Item
      value={cert}
      dragListener={false}
      dragControls={drag}
      onDragEnd={onDrop}
      whileDrag={{ scale: 1.02, zIndex: 5 }}
      className={`relative flex items-center gap-3 rounded-xl border bg-[#170e0f] p-2.5 ${active ? 'border-primary' : 'border-white/10'}`}
    >
      <span
        aria-hidden="true"
        onPointerDown={(e) => drag.start(e)}
        className="cursor-grab touch-none py-3 text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </span>
      <div className={`relative h-14 w-[4.75rem] shrink-0 overflow-hidden rounded-md bg-black ${cert.hidden ? 'opacity-40' : ''}`}>
        <Image src={mediaUrl(cert)} alt="" fill sizes="80px" className="object-cover" draggable={false} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground">{cert.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {cert.hidden && <span className="text-amber-300">Hidden, </span>}
          {cert.issuer}, {formatDate(cert.date)}
        </p>
      </div>
      <div className="flex flex-wrap justify-end max-sm:w-[4.5rem]">
        <button type="button" className={`${iconButton} max-sm:hidden`} disabled={first} aria-label={`Move ${cert.title} up`} onClick={() => onMove(-1)}>
          <ArrowUp className="size-4" />
        </button>
        <button type="button" className={`${iconButton} max-sm:hidden`} disabled={last} aria-label={`Move ${cert.title} down`} onClick={() => onMove(1)}>
          <ArrowDown className="size-4" />
        </button>
        <button type="button" className={iconButton} aria-label={`${cert.hidden ? 'Show' : 'Hide'} ${cert.title}`} title={cert.hidden ? 'Show on portfolio' : 'Hide from portfolio'} onClick={onHide}>
          {cert.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
        <button type="button" className={iconButton} aria-label={`Edit ${cert.title}`} title="Edit" onClick={onEdit}>
          <Pencil className="size-4" />
        </button>
        <button type="button" className={`${iconButton} hover:text-red-300`} aria-label={`Delete ${cert.title}`} title="Delete" onClick={onDelete}>
          <Trash2 className="size-4" />
        </button>
      </div>
    </Reorder.Item>
  )
}
