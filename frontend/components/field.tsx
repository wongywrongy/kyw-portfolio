'use client'

import { useEffect, useRef } from 'react'

/**
 * What is left of the grid, drawn on one canvas the size of the window: a
 * sparse strip of cells breathing at the top of the page that thins out into
 * the paper, and a quiet lens that surfaces a few characters under the cursor.
 */

const PITCH = 10 // grid spacing
const CELL = 3
const OFF = 6 // where a cell starts inside its 10px tile
const BAND = 150 // height of the strip
const R = 64 // lens radius
const RAMP = '.:-=+*'
const BITS = '01<>/\\{}[]#*+=~^'

type Lit = { c: number; r: number; hot: boolean; a: number; period: number; phase: number; glyph: boolean; ch: string; cycle: number }

const pick = () => BITS[Math.floor(Math.random() * BITS.length)]

export function Field() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let cols = 0
    let lit: Lit[] = []
    let t = 0 // animation clock; stands still with reduced motion
    let raf = 0
    let pointer: { x: number; y: number } | null = null
    const color = { accent: '#b0483a', faint: '#a39c90' }
    let font = '500 9px ui-monospace, monospace'

    const theme = () => {
      const css = getComputedStyle(document.documentElement)
      const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
      color.accent = v('--accent', color.accent)
      color.faint = v('--faint', color.faint)
      font = `500 9px ${v('--font-geist-mono', 'ui-monospace')}, ui-monospace, monospace`
    }

    const seed = () => {
      lit = []
      const rows = BAND / PITCH
      for (let r = 0; r < rows; r++) {
        // Sparser the further down the strip, so it thins out into the page.
        const keep = 0.075 * Math.pow(1 - r / rows, 1.6)
        for (let c = 0; c < cols; c++) {
          if (Math.random() >= keep) continue
          lit.push({
            c,
            r,
            hot: Math.random() < 0.16,
            a: 0.25 + Math.random() * 0.5,
            period: 520 + Math.random() * 800,
            phase: Math.random() * 1400,
            glyph: Math.random() < 0.3,
            ch: pick(),
            cycle: -1,
          })
        }
      }
    }

    const resize = () => {
      const nw = window.innerWidth
      const nh = window.innerHeight
      if (nw === w && nh === h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const widthChanged = Math.ceil(nw / PITCH) !== cols
      w = nw
      h = nh
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / PITCH)
      if (widthChanged) seed()
    }

    const draw = () => {
      const sy = window.scrollY
      g.clearRect(0, 0, w, h)
      g.save()
      g.translate(0, -sy)
      g.font = font
      g.textAlign = 'center'
      g.textBaseline = 'middle'

      // Each cell breathes slowly. A character cell picks a new character
      // each time it comes round.
      if (sy < BAND) {
        for (const l of lit) {
          const k = ((t + l.phase) % l.period) / l.period
          const cycle = Math.floor((t + l.phase) / l.period)
          if (l.glyph && l.cycle !== cycle) {
            l.cycle = cycle
            l.ch = pick()
          }
          const x = l.c * PITCH + OFF
          const y = l.r * PITCH + OFF
          g.globalAlpha = l.a * (0.3 + 0.7 * Math.sin(k * Math.PI)) * (l.hot ? 0.9 : 0.42)
          g.fillStyle = l.hot ? color.accent : color.faint
          if (l.glyph) g.fillText(l.ch, x + 1.5, y + 1.5)
          else g.fillRect(x, y, CELL, CELL)
        }
      }

      // The lens: a few characters surface around the cursor and sink again.
      if (pointer) {
        const c0 = Math.floor((pointer.x - R) / PITCH)
        const c1 = Math.ceil((pointer.x + R) / PITCH)
        const r0 = Math.floor((pointer.y - R) / PITCH)
        const r1 = Math.ceil((pointer.y + R) / PITCH)
        g.fillStyle = color.faint
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const x = c * PITCH + OFF
            const y = r * PITCH + OFF
            const d = Math.hypot(x - pointer.x, y - pointer.y)
            if (d >= R) continue
            const swell = 0.5 + 0.5 * Math.sin(c * 0.33 + t * 0.012) * Math.cos(r * 0.42 - t * 0.008)
            g.globalAlpha = Math.pow(1 - d / R, 1.5) * 0.5
            g.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(swell * RAMP.length))], x + 1.5, y + 1.5)
          }
        }
      }
      g.restore()
    }

    const loop = () => {
      if (!still) t++
      draw()
      raf = requestAnimationFrame(loop)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || still) return
      pointer = { x: e.clientX, y: e.clientY + window.scrollY }
    }
    // The cursor stays put on screen while the page moves under it.
    const onLeave = () => {
      pointer = null
    }

    theme()
    resize()
    raf = requestAnimationFrame(loop)

    const themes = new MutationObserver(theme)
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onLeave, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      themes.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onLeave)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={ref} className="field" aria-hidden="true" />
}
