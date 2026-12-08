import { ImageResponse } from 'next/og'

// Favicon: "R." monogram in the site's colours (replaces the v0 default icon)
export const size = { width: 64, height: 64 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0e0909',
          borderRadius: 14,
          color: '#f3f0e6',
          fontSize: 42,
          fontWeight: 900,
          fontFamily: 'sans-serif',
        }}
      >
        R<span style={{ color: '#e5262f' }}>.</span>
      </div>
    ),
    size,
  )
}
