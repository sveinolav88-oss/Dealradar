import { ImageResponse } from 'next/og'

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = 'image/png'

export function renderOgImage(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#07131f', color: '#f7f9fc', padding: '64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: '#5be8c1', fontSize: 32, fontWeight: 700 }}>DealRadar</div>
        <div style={{ display: 'flex', fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 30, color: '#aab7c7' }}>{subtitle}</div>
      </div>
    ),
    ogSize,
  )
}
