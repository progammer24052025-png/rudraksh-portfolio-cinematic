'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'

// The chat UI + AI SDK (~100 KB gzipped) is only downloaded when a visitor
// shows intent: hovering/focusing the launcher prefetches it, clicking opens it.
const loadChat = () => import('./jarvis-chat').then((m) => m.JarvisChat)
const Chat = dynamic(loadChat, { ssr: false })

export function JarvisChat() {
  const [wanted, setWanted] = useState(false)

  if (wanted) return <Chat initialOpen />

  return (
    <button
      type="button"
      onClick={() => setWanted(true)}
      onPointerEnter={loadChat}
      onFocus={loadChat}
      className="fixed bottom-6 right-6 z-50 flex animate-in items-center gap-3 rounded-full border border-primary/40 bg-secondary px-5 py-3 shadow-lg shadow-primary/10 transition fade-in zoom-in-50 delay-1000 duration-500 fill-mode-both hover:border-primary"
      aria-label="Ask Jarvis, Rudraksh's AI assistant"
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
      </span>
      <span className="font-sans text-sm tracking-[0.2em] text-foreground">ASK JARVIS</span>
    </button>
  )
}
