import fs from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { site } from '@/content/site'
import { prng } from '@/lib/prng'

export const dynamic = 'force-static'
export const alt = site.title
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const font = (file: string) =>
  fs.readFile(path.join(process.cwd(), 'node_modules/geist/dist/fonts', file))

/** Link preview for every page without its own image: the band's lit squares over the name. */
export default async function OgImage() {
  const [sans, mono] = await Promise.all([
    font('geist-sans/Geist-SemiBold.ttf'),
    font('geist-mono/GeistMono-Regular.ttf'),
  ])

  const rand = prng(0x6b7977)
  const squares = Array.from({ length: 140 }, () => ({
    x: Math.floor(rand() * 120) * 10 + 3,
    y: Math.floor(rand() * 30) * 10 + 3,
    warm: rand() < 0.18,
    a: [0.2, 0.33, 0.53, 0.73][Math.floor(rand() * 4)],
  }))

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0a0a0a', position: 'relative' }}>
        {squares.map((s, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: s.x,
              top: s.y,
              width: 6,
              height: 6,
              background: s.warm ? `rgba(232,180,106,${s.a})` : `rgba(110,168,255,${s.a})`,
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 150,
            height: 160,
            background: 'linear-gradient(to bottom, rgba(10,10,10,0), #0a0a0a)',
          }}
        />
        <div style={{ position: 'absolute', left: 80, bottom: 80, display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'Geist', fontSize: 88, color: '#ededed', letterSpacing: '-0.04em' }}>
            {site.name}
          </div>
          <div style={{ fontFamily: 'Geist Mono', fontSize: 30, color: '#a1a1a1', marginTop: 12 }}>
            {`${site.role} · ${new URL(site.url).host}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Geist', data: sans, weight: 600 },
        { name: 'Geist Mono', data: mono, weight: 400 },
      ],
    },
  )
}
