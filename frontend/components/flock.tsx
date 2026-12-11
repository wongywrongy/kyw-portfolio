'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

/**
 * Pixel creatures that drift across the flicker band and scatter from a click.
 * They are drawn on the band's own 10px grid as 4px cells, so they read as the
 * band's lit squares coming alive rather than a layer on top. Each one leaves
 * a short trail of fading cells.
 *
 * Off-screen or in a hidden tab the loop stops. With reduced motion they are
 * drawn once, standing still, and clicks do nothing.
 */

type Species = 'shuttle' | 'plane' | 'butterfly'

// Sprites face right (+x). Digits are brightness levels 1–4, '.' is empty.
// The butterfly has two frames for its wingbeat.
const SPRITES: Record<Species, string[][]> = {
  shuttle: [
    [
      '2......',
      '.22....',
      '..233..',
      '...3444',
      '..233..',
      '.22....',
      '2......',
    ],
  ],
  plane: [
    [
      '3.......',
      '.33.....',
      '..333...',
      '.2224444',
      '22......',
    ],
  ],
  butterfly: [
    [
      '.33...',
      '3443..',
      '.343..',
      '..2244',
      '.343..',
      '3443..',
      '.33...',
    ],
    [
      '......',
      '..33..',
      '..34..',
      '..2244',
      '..34..',
      '..33..',
      '......',
    ],
  ],
}

const LABELS: Record<Species, string> = { shuttle: 'Shuttlecocks', plane: 'Paper planes', butterfly: 'Butterflies' }
const ORDER: Species[] = ['shuttle', 'plane', 'butterfly']
const STORAGE_KEY = 'flock'
const CHANGE = 'flock-change'

function readSpecies(): Species {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Species | null
    if (saved && ORDER.includes(saved)) return saved
  } catch {}
  return ORDER[0]
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE, onChange)
    window.removeEventListener('storage', onChange)
  }
}

type Cell = { x: number; y: number; a: number }
const ALPHA = [0, 0.25, 0.45, 0.7, 1]

function parse(rows: string[]): Cell[] {
  const h = rows.length
  const w = rows[0].length
  const out: Cell[] = []
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.') out.push({ x: x - (w - 1) / 2, y: y - (h - 1) / 2, a: ALPHA[Number(ch)] })
    }),
  )
  return out
}

const PARSED = Object.fromEntries(
  Object.entries(SPRITES).map(([k, frames]) => [k, frames.map(parse)]),
) as Record<Species, Cell[][]>

type Bird = {
  x: number
  y: number
  vx: number
  vy: number
  warm: boolean
  phase: number
  trail: { x: number; y: number }[]
}

const GRID = 10
const CELL = 4
const OFFSET = 6 // the band's lit cells sit 6px into each 10px square
const CRUISE = 0.55 // px per frame at rest
const TRAIL = 6

export function Flock({ height = 240 }: { height?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The visitor's pick lives in localStorage; the server renders the default.
  const species = useSyncExternalStore(subscribe, readSpecies, () => ORDER[0])
  const speciesRef = useRef<Species>(species)

  useEffect(() => {
    speciesRef.current = species
  }, [species])

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const ctx = el.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    const birds: Bird[] = []
    let colors = { accent: '#6ea8ff', warm: '#e8b46a' }
    let frame = 0
    let raf = 0
    let visible = true
    let pointer: { x: number; y: number } | null = null

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement)
      colors = {
        accent: cs.getPropertyValue('--accent').trim() || colors.accent,
        warm: cs.getPropertyValue('--warm').trim() || colors.warm,
      }
    }

    const spawn = (): Bird => {
      const angle = (Math.random() - 0.5) * 0.5 + (Math.random() < 0.5 ? 0 : Math.PI)
      return {
        x: Math.random() * width,
        y: 30 + Math.random() * (height - 90),
        vx: Math.cos(angle) * CRUISE,
        vy: Math.sin(angle) * CRUISE,
        warm: Math.random() < 0.25,
        phase: Math.floor(Math.random() * 20),
        trail: [],
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = el.clientWidth
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const want = Math.max(3, Math.min(9, Math.round(width / 170)))
      while (birds.length < want) birds.push(spawn())
      birds.length = want
    }

    const snap = (v: number) => Math.round((v - OFFSET) / GRID) * GRID + OFFSET

    const step = () => {
      for (const b of birds) {
        // Alignment with near neighbours keeps them loosely together.
        let ax = 0
        let ay = 0
        let n = 0
        for (const o of birds) {
          if (o === b) continue
          const d = Math.hypot(o.x - b.x, o.y - b.y)
          if (d < 120) {
            ax += o.vx
            ay += o.vy
            n++
            // Separation: don't stack on top of each other.
            if (d < 100 && d > 0) {
              b.vx -= ((o.x - b.x) / d) * 0.025
              b.vy -= ((o.y - b.y) / d) * 0.025
            }
          }
        }
        if (n) {
          b.vx += (ax / n - b.vx) * 0.006
          b.vy += (ay / n - b.vy) * 0.006
        }

        // Wander.
        const turn = (Math.random() - 0.5) * 0.06
        const c = Math.cos(turn)
        const s = Math.sin(turn)
        ;[b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]

        // Shy of the cursor.
        if (pointer) {
          const dx = b.x - pointer.x
          const dy = b.y - pointer.y
          const d = Math.hypot(dx, dy)
          if (d < 70 && d > 0) {
            b.vx += (dx / d) * 0.12
            b.vy += (dy / d) * 0.12
          }
        }

        // Cruise mostly level, like they are crossing the page.
        b.vy *= 0.985

        // Stay in the band vertically; wrap horizontally.
        if (b.y < 24) b.vy += 0.03
        if (b.y > height - 60) b.vy -= 0.03

        // Ease back to cruising speed after a scatter.
        const speed = Math.hypot(b.vx, b.vy) || 1
        const k = speed > CRUISE ? 0.965 : 1.02
        const next = Math.max(CRUISE * 0.8, speed * k)
        b.vx = (b.vx / speed) * next
        b.vy = (b.vy / speed) * next

        b.x += b.vx
        b.y += b.vy
        if (b.x < -60) b.x = width + 60
        if (b.x > width + 60) b.x = -60

        if (frame % 5 === 0) {
          b.trail.unshift({ x: b.x, y: b.y })
          b.trail.length = Math.min(b.trail.length, TRAIL)
        }
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const kind = speciesRef.current
      const frames = PARSED[kind]
      for (const b of birds) {
        const color = b.warm ? colors.warm : colors.accent
        ctx.fillStyle = color

        // Trail: single cells fading out behind.
        b.trail.forEach((t, i) => {
          if (i === 0) return
          ctx.globalAlpha = 0.35 * (1 - i / TRAIL)
          ctx.fillRect(snap(t.x), snap(t.y), CELL, CELL)
        })

        const flap = frames.length > 1 ? Math.floor((frame + b.phase) / (Math.hypot(b.vx, b.vy) > 1.5 ? 4 : 9)) % frames.length : 0
        const sprite = frames[flap]
        // Sprites only face left or right: rotating them on a 10px grid
        // smears the shape, and pixel art reads better upright.
        const dir = b.vx < 0 ? -1 : 1
        const ox = snap(b.x)
        const oy = snap(b.y)
        for (const cell of sprite) {
          ctx.globalAlpha = cell.a
          ctx.fillRect(ox + Math.round(cell.x * dir) * GRID, oy + Math.round(cell.y) * GRID, CELL, CELL)
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = () => {
      frame++
      step()
      draw()
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0
    }
    const start = () => {
      if (!reduced && !raf && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }

    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }

    const onDown = (e: PointerEvent) => {
      const p = local(e)
      for (const b of birds) {
        const dx = b.x - p.x
        const dy = b.y - p.y
        const d = Math.hypot(dx, dy) || 1
        const force = Math.max(0, 1 - d / 640) * 9
        if (force <= 0) continue
        b.vx += (dx / d) * force + (Math.random() - 0.5)
        b.vy += (dy / d) * force + (Math.random() - 0.5)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pointer = local(e)
    }
    const onLeave = () => (pointer = null)

    readColors()
    resize()
    draw()

    const themeObserver = new MutationObserver(() => {
      readColors()
      if (reduced) draw()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    io.observe(el)

    const ro = new ResizeObserver(() => {
      resize()
      if (reduced) draw()
    })
    ro.observe(el)

    const onVisibility = () => start()
    document.addEventListener('visibilitychange', onVisibility)

    if (!reduced) {
      window.addEventListener('pointerdown', onDown)
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
      start()
    }

    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [height])

  const pick = (s: Species) => {
    try {
      localStorage.setItem(STORAGE_KEY, s)
    } catch {}
    window.dispatchEvent(new Event(CHANGE))
  }

  return (
    <>
      <canvas ref={canvas} className="flock" style={{ height }} aria-hidden="true" />
      <div className="flock-picker" role="group" aria-label="Pick what flies across the top of the page">
        {ORDER.map((s) => (
          <button key={s} type="button" aria-pressed={species === s} onClick={() => pick(s)}>
            <span className="flock-dot" data-kind={s} aria-hidden="true" />
            {LABELS[s]}
          </button>
        ))}
        <span className="flock-hint" aria-hidden="true">
          click to scatter
        </span>
      </div>
    </>
  )
}
