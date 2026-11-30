import { ImageResponse } from 'next/og'

// Link preview for LinkedIn / WhatsApp / X shares. Pure typography, no stock art.
export const alt = 'Rudraksh Patel: AI & Full-Stack Developer'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  const emerald = '#2fd39b'
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'radial-gradient(80% 90% at 70% 60%, #10332a 0%, #0e110f 60%)',
          color: '#f3f0e6',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 24, letterSpacing: 6, color: emerald }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: emerald }} />
          OPEN TO INTERNSHIPS & ROLES
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 0.9, letterSpacing: -4 }}>RUDRAKSH</div>
          <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 0.9, letterSpacing: -4, color: emerald }}>
            PATEL.
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span>AI products · Full-stack apps · Desktop assistants</span>
            <span style={{ color: '#9aa39b', fontSize: 24 }}>BTech CSE · GSFC University · Gujarat, India</span>
          </div>
        </div>
      </div>
    ),
    size,
  )
}
