'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, BadgeCheck, X } from 'lucide-react'
import { formatDate, mediaUrl, type Certificate } from '@/lib/certificates'
import type { Ignition } from '@/lib/forge/engine'
import { ForgeStage } from './forge-stage'

const toPlate = (c: Certificate) => ({ src: mediaUrl(c), width: c.width, height: c.height })
const EASE = [0.16, 1, 0.3, 1] as const

export function CertificateForge({ items }: { items: Certificate[] }) {
  const [index, setIndex] = useState(0)
  const [from, setFrom] = useState<Ignition>({ x: 0.5, y: 1 })
  const [zoom, setZoom] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const rack = useRef<HTMLUListElement>(null)
  const n = items.length
  const current = items[index]

  const go = (to: number, start: Ignition) => {
    const i = (to + n) % n
    if (i === index) return
    setFrom(start)
    setIndex(i)
    // Keep the chosen plate in view without moving the page
    const list = rack.current
    const el = list?.children[i] as HTMLElement | undefined
    if (list && el) list.scrollTo({ left: el.offsetLeft - (list.clientWidth - el.clientWidth) / 2, behavior: 'smooth' })
  }
  const step = (dir: 1 | -1) => go(index + dir, { x: dir === 1 ? 1 : 0, y: 0.55 })

  return (
    <div
      className="mx-auto mt-6 max-w-6xl"
      onKeyDown={(e) => {
        if (n < 2 || zoom) return
        if (e.key === 'ArrowRight') step(1)
        else if (e.key === 'ArrowLeft') step(-1)
        else return
        e.preventDefault()
      }}
    >
      <div className="grid items-center gap-8 lg:grid-cols-[1.65fr_1fr] lg:gap-12">
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(closest-side,oklch(var(--glow)/0.32),transparent)] blur-2xl"
          />
          <ForgeStage
            plate={toPlate(current)}
            alt={`${current.title}, ${current.issuer}`}
            from={from}
            next={n > 1 ? [toPlate(items[(index + 1) % n]), toPlate(items[(index - 1 + n) % n])] : []}
            onSwipe={n > 1 ? step : undefined}
            onOpen={() => {
              setZoom(true)
              dialog.current?.showModal()
            }}
            className="aspect-[4/3] w-full select-none sm:aspect-[3/2]"
          />
        </div>

        <div className="px-2 lg:px-0">
          <div aria-live="polite" className="min-h-[13rem] lg:min-h-[16rem]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={current.id} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.18 }}>
                <h3 className="font-display text-2xl leading-[1.12] text-balance text-foreground md:text-4xl">
                  {current.title.split(' ').map((w, i) => (
                    <span key={i}>
                      <span className="inline-block overflow-hidden pb-[0.14em] align-top">
                        <motion.span
                          className="inline-block"
                          initial={{ y: '110%', color: '#ffb066' }}
                          animate={{ y: 0, color: '#f7f2f2' }}
                          transition={{
                            y: { duration: 0.6, delay: 0.12 + Math.min(i, 9) * 0.05, ease: EASE },
                            color: { duration: 1.1, delay: 0.35 + Math.min(i, 9) * 0.05 },
                          }}
                        >
                          {w}
                        </motion.span>
                      </span>{' '}
                    </span>
                  ))}
                </h3>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.4, ease: EASE }}
                >
                  <p className="mt-4 text-base text-foreground/90 md:text-lg">
                    {current.issuer}
                    <span className="text-muted-foreground"> in {formatDate(current.date)}</span>
                  </p>
                  {current.note && <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">{current.note}</p>}
                  {current.credentialId && (
                    <p className="mt-4 text-xs text-muted-foreground">
                      Credential ID <span className="break-all font-mono text-foreground/85">{current.credentialId}</span>
                    </p>
                  )}
                  {current.verifyUrl && (
                    <a
                      href={current.verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glow-red mt-6 inline-flex items-center gap-2 rounded-full bg-primary-strong px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105"
                    >
                      <BadgeCheck className="size-4" aria-hidden="true" />
                      Verify it
                    </a>
                  )}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {n > 1 && (
            <div className="mt-5 flex items-center gap-3">
              {([[-1, ArrowLeft, 'Previous certificate'], [1, ArrowRight, 'Next certificate']] as const).map(([dir, Icon, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => step(dir)}
                  className="grid size-11 place-items-center rounded-full border border-white/15 text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              ))}
              <span className="ml-1 text-sm tabular-nums text-muted-foreground">
                {index + 1} of {n}
              </span>
            </div>
          )}
        </div>
      </div>

      {n > 1 && (
        <ul ref={rack} className="cert-rack" aria-label="All certificates">
          {items.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                aria-label={`${c.title}, ${c.issuer}`}
                aria-current={i === index || undefined}
                onClick={() => go(i, { x: 0.15 + (0.7 * i) / (n - 1), y: 1 })}
                className="cert-plate"
              >
                <Image src={mediaUrl(c)} alt="" fill sizes="200px" className="object-cover" draggable={false} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-label={current.title}
        onClose={() => setZoom(false)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="cert-zoom"
      >
        {zoom && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(current)} alt={`${current.title}, ${current.issuer}`} width={current.width} height={current.height} />
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              className="fixed right-4 top-4 grid size-11 place-items-center rounded-full border border-white/20 bg-black/70 text-white transition-colors hover:border-primary"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </>
        )}
      </dialog>
    </div>
  )
}
