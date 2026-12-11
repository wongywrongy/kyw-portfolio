'use client'

import { useEffect, useRef } from 'react'

/**
 * Everything that moves on the page grid, drawn on one canvas the size of the
 * window: lit cells breathing in the band, a few in the page margins, a lens
 * that turns dots into characters under the cursor and wraps buttons and
 * links, and (with `wave`) a slow diagonal wave of scattered characters.
 * The grid itself (dots and the band's dark cells) is CSS, see globals.css.
 */

const PITCH = 10 // grid spacing, shared with .dots and .band
const CELL = 4
const OFF = 6 // where a cell starts inside its 10px tile
const BAND = 240 // height of .band
const SOLID = 72 // the band is fully opaque down to here, then fades out
const R = 84 // lens radius
const HALO = 36 // how far the lens reaches around a button
const SLOPE = 0.6 // the wave leans this much
const TRAIL = 340
const AHEAD = 160
const WOBBLE = 110
const CONTENT = 1040 // widest content column; margin cells stay outside it
const ALPHAS = [0.2, 0.333, 0.533, 0.733]
const RAMP = '.:-=+*#%@'
const BITS = '01<>/\\{}[]#*+=~^%$&@?!;:'

type Lit = { c: number; r: number; warm: boolean; a: number; period: number; phase: number; glyph: boolean; ch: string; cycle: number }
type Side = { c: number; r: number; warm: boolean; a: number; period: number; phase: number }

const pick = () => BITS[Math.floor(Math.random() * BITS.length)]

/**
 * The box around what is actually drawn inside an element: its text and
 * icons, not its full width. A row button spans the whole column, so its own
 * box would put the halo far past where the words end.
 */
function inkBox(el: Element) {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  const add = (r: DOMRect) => {
    if (r.width === 0 || r.height === 0) return
    left = Math.min(left, r.left)
    top = Math.min(top, r.top)
    right = Math.max(right, r.right)
    bottom = Math.max(bottom, r.bottom)
  }
  const range = document.createRange()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    // Skip decoration: tree lines, hover hints and other hidden text.
    if (!node.nodeValue?.trim() || node.parentElement?.closest('[aria-hidden="true"]')) continue
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) add(r)
  }
  for (const media of el.querySelectorAll('svg, img')) add(media.getBoundingClientRect())
  return left === Infinity ? el.getBoundingClientRect() : { left, top, right, bottom }
}

export function Field({ wave = false }: { wave?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let pageH = 0
    let cols = 0
    let rows = 0
    let lit: Lit[] = []
    let sides: Side[] = []
    let stamp = new Uint32Array(0)
    let t = 0 // animation clock; stands still with reduced motion
    let frame = 0
    let raf = 0
    let pointer: { x: number; y: number } | null = null
    let target: Element | null = null
    let wrap = 0 // 0 = lens follows the cursor, 1 = it wraps `target`
    let focus: { x0: number; y0: number; x1: number; y1: number } | null = null
    let front = -1e6
    const color = { bg: '#0a0a0a', accent: '#6ea8ff', warm: '#e8b46a', glyph: '#9a9a9a' }
    let font = '500 10px ui-monospace, monospace'

    const theme = () => {
      const css = getComputedStyle(document.documentElement)
      const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
      color.bg = v('--bg', color.bg)
      color.accent = v('--accent', color.accent)
      color.warm = v('--warm', color.warm)
      color.glyph = v('--text-3', color.glyph)
      font = `500 10px ${v('--font-geist-mono', 'ui-monospace')}, ui-monospace, monospace`
    }

    const seed = () => {
      lit = []
      for (let r = 0; r < BAND / PITCH; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() >= 0.08) continue
          lit.push({
            c,
            r,
            warm: Math.random() < 0.18,
            a: ALPHAS[Math.floor(Math.random() * 4)],
            period: 420 + Math.random() * 700,
            phase: Math.random() * 1200,
            glyph: Math.random() < 0.45,
            ch: pick(),
            cycle: -1,
          })
        }
      }
    }

    // A few cells in the page margins beside the content, all the way down.
    const seedSides = () => {
      sides = []
      const edge = Math.max(0, (w - CONTENT) / 2 - 20)
      if (edge < 60) return
      const n = Math.round((pageH - BAND) / 9)
      for (let i = 0; i < n; i++) {
        const x = Math.random() < 0.5 ? Math.random() * edge : w - Math.random() * edge
        const c = Math.floor(x / PITCH)
        const r = BAND / PITCH + Math.floor(Math.random() * (rows - BAND / PITCH))
        // Fewer and fainter toward the content, so the middle stays calm.
        const near = Math.abs(c * PITCH - w / 2) / (w / 2)
        sides.push({
          c,
          r,
          warm: Math.random() < 0.18,
          a: ALPHAS[Math.floor(Math.random() * 3)] * near * near,
          period: 420 + Math.random() * 600,
          phase: Math.random() * 1000,
        })
      }
    }

    const resize = () => {
      const nw = window.innerWidth
      const nh = window.innerHeight
      const nPage = Math.max(document.documentElement.scrollHeight, nh)
      if (nw === w && nh === h && nPage === pageH) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const widthChanged = Math.ceil(nw / PITCH) !== cols
      w = nw
      h = nh
      pageH = nPage
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / PITCH)
      rows = Math.ceil(pageH / PITCH)
      stamp = new Uint32Array(cols * rows)
      if (widthChanged) seed()
      seedSides()
    }

    /** Draws the lens, halo or wave character for one cell, at most once a frame. */
    const cell = (c: number, r: number) => {
      const i = r * cols + c
      if (c < 0 || r < 0 || c >= cols || r >= rows || stamp[i] === frame) return
      stamp[i] = frame
      const x = c * PITCH + OFF
      const y = r * PITCH + OFF
      const inBand = y < BAND
      let glyph = 0
      if (pointer && wrap < 1) {
        const d = Math.hypot(x - pointer.x, y - pointer.y)
        if (d < R) glyph = (1 - d / R) * (1 - wrap)
      }
      // Over a button or link the lens lets go of the cursor and wraps the
      // element instead: characters run around its edge and stay off its text.
      if (focus && wrap > 0) {
        const dx = Math.max(focus.x0 - x, 0, x - focus.x1)
        const dy = Math.max(focus.y0 - y, 0, y - focus.y1)
        const d = Math.hypot(dx, dy)
        if (d === 0) glyph = 0
        else if (d < HALO) glyph = Math.max(glyph, (1 - d / HALO) * wrap * (0.55 + 0.45 * Math.sin((x - y) * 0.09 - t * 0.05)))
      }
      // The wave: its edge wobbles, a few strays run ahead of it, and cells
      // drop in and out, thinning to nothing behind it.
      let stray = -1
      const wd = x + y * SLOPE - front + 70 * Math.sin(y * 0.011 + t * 0.004) + 40 * Math.sin(x * 0.017 - t * 0.003)
      if (wd < AHEAD && wd > -TRAIL) {
        const lead = wd >= 0 ? 1 - wd / AHEAD : 1 + wd / TRAIL
        const hsh = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1
        const on = Math.sin(hsh * 400 + t * (0.02 + hsh * 0.03)) > -0.2
        const dens = wd >= 0 ? lead * lead * lead * 0.22 : lead * lead * 0.3
        if (on && hsh < dens && glyph < 0.05) {
          glyph = lead * (0.12 + 0.5 * (hsh / dens)) * (inBand ? 0.7 : 1)
          stray = hsh
        }
      }
      if (glyph <= 0.04) return
      // Cover the grid's own dot, then draw a character.
      g.globalAlpha = 1
      g.fillStyle = color.bg
      g.fillRect(x - 3, y - 3, PITCH, PITCH)
      const swell = 0.5 + 0.5 * Math.sin(c * 0.33 + t * 0.012) * Math.cos(r * 0.42 - t * 0.008)
      const ch =
        stray >= 0
          ? BITS[Math.floor(stray * 977 + t / 26) % BITS.length]
          : RAMP[Math.min(RAMP.length - 1, Math.floor(swell * 0.75 * RAMP.length))]
      // Quieter below the band, where it sits behind the text.
      g.globalAlpha = Math.min(1, 0.15 + glyph * 0.9) * (inBand ? 1 : 0.5)
      g.fillStyle = color.glyph
      g.fillText(ch, x + 2, y + 2)
    }

    const draw = () => {
      const sy = window.scrollY
      g.clearRect(0, 0, w, h)
      g.save()
      g.translate(0, -sy)
      g.font = font
      g.textAlign = 'center'
      g.textBaseline = 'middle'

      // Ease between following the cursor and wrapping an element.
      if (target && !target.isConnected) target = null
      wrap += ((target && pointer ? 1 : 0) - wrap) * 0.14
      if (wrap < 0.01) {
        wrap = 0
        if (!target) focus = null
      }
      if (target) {
        const b = inkBox(target)
        focus = { x0: b.left - 6, y0: b.top + sy - 6, x1: b.right + 6, y1: b.bottom + sy + 6 }
      }
      if (wave && !still) {
        const span = w + pageH * SLOPE + TRAIL + AHEAD + 2 * WOBBLE
        front = ((t * 0.8 + 620) % (span + 500)) - AHEAD - WOBBLE
      }

      const top = Math.floor(sy / PITCH)
      const bottom = Math.min(rows - 1, Math.ceil((sy + h) / PITCH))

      if (wave && !still) {
        for (let r = top; r <= bottom; r++) {
          const base = front - (r * PITCH + OFF) * SLOPE - OFF
          const c0 = Math.max(0, Math.floor((base - TRAIL - WOBBLE) / PITCH))
          const c1 = Math.min(cols - 1, Math.ceil((base + AHEAD + WOBBLE) / PITCH))
          for (let c = c0; c <= c1; c++) cell(c, r)
        }
      }
      const box = (x0: number, y0: number, x1: number, y1: number) => {
        const r0 = Math.max(top, Math.floor(y0 / PITCH))
        const r1 = Math.min(bottom, Math.ceil(y1 / PITCH))
        for (let r = r0; r <= r1; r++) for (let c = Math.floor(x0 / PITCH); c <= Math.ceil(x1 / PITCH); c++) cell(c, r)
      }
      if (pointer && wrap < 1) box(pointer.x - R, pointer.y - R, pointer.x + R, pointer.y + R)
      if (pointer && focus && wrap > 0) box(focus.x0 - HALO, focus.y0 - HALO, focus.x1 + HALO, focus.y1 + HALO)

      // Lit cells in the band. Each breathes slowly; a character cell picks a
      // new character while it is dim, shuffling through a few before it settles.
      if (sy < BAND) {
        for (const l of lit) {
          if (stamp[l.r * cols + l.c] === frame) continue
          const x = l.c * PITCH + OFF
          const y = l.r * PITCH + OFF
          const fade = y < SOLID ? 1 : Math.max(0, 1 - (y - SOLID) / (BAND - SOLID))
          const k = ((t + l.phase) % l.period) / l.period
          const cycle = Math.floor((t + l.phase) / l.period)
          if (l.glyph && (l.cycle !== cycle || (k < 0.07 && t % 7 === 0))) {
            l.cycle = cycle
            l.ch = pick()
          }
          const a = l.a * (0.25 + 0.75 * Math.sin(k * Math.PI)) * fade
          if (a <= 0.02) continue
          if (l.glyph) {
            g.globalAlpha = 1
            g.fillStyle = color.bg
            g.fillRect(x - 3, y - 3, PITCH, PITCH)
          }
          g.fillStyle = l.warm ? color.warm : color.accent
          if (l.glyph) {
            g.globalAlpha = Math.min(1, a * 1.5)
            g.fillText(l.ch, x + 2, y + 2)
          } else {
            g.globalAlpha = a
            g.fillRect(x, y, CELL, CELL)
          }
        }
      }
      for (const s of sides) {
        if (s.r < top || s.r > bottom || stamp[s.r * cols + s.c] === frame) continue
        const k = ((t + s.phase) % s.period) / s.period
        g.globalAlpha = s.a * (0.35 + 0.65 * Math.abs(Math.sin(k * Math.PI)))
        g.fillStyle = s.warm ? color.warm : color.accent
        g.fillRect(s.c * PITCH + OFF, s.r * PITCH + OFF, CELL, CELL)
      }
      g.restore()
    }

    const loop = () => {
      if (!still) t++
      frame++
      draw()
      raf = requestAnimationFrame(loop)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || still) return
      pointer = { x: e.clientX, y: e.clientY + window.scrollY }
      const hit = e.target instanceof Element ? e.target.closest('a, button') : null
      // Not inside the reader pane or the theme toggle, which sit above the page.
      target = hit && !hit.closest('[role="dialog"], .theme-toggle') ? hit : null
    }
    const onScroll = () => {
      // The cursor stays put on screen while the page moves under it.
      if (pointer) pointer = null
      target = null
    }
    const onLeave = () => {
      pointer = null
      target = null
    }

    theme()
    resize()
    raf = requestAnimationFrame(loop)

    const sizes = new ResizeObserver(resize)
    sizes.observe(document.body)
    const themes = new MutationObserver(theme)
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      sizes.disconnect()
      themes.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [wave])

  return <canvas ref={ref} className="field" aria-hidden="true" />
}
