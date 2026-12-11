'use client'

import { useEffect, useRef } from 'react'

const NOISE = '/\\|-_=+<>'
const WINDOW = 3
const TICK = 42
const COOLDOWN = 1400

/**
 * Text with a short window of random characters that sweeps across it once and
 * leaves it settled. Runs when the nearest link, button or heading is hovered,
 * and with `load` once when the page opens (after `delay` ms). With `reveal`
 * the text starts empty and appears behind the window.
 *
 * The real text is always in the markup; the sweep only swaps characters for
 * a few hundred milliseconds, at a fixed width so nothing around it shifts.
 */
export function Decode({
  text,
  load = false,
  reveal = false,
  delay = 0,
  className,
}: {
  text: string
  load?: boolean
  reveal?: boolean
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0
    let last = 0

    const settle = () => {
      clearInterval(timer)
      el.textContent = text
      el.style.width = ''
      el.style.display = ''
      el.style.whiteSpace = ''
    }
    const run = (hide: boolean) => {
      const now = Date.now()
      if (now - last < COOLDOWN) return
      last = now
      settle()
      // On one line, hold the width so swapped characters can't nudge the layout.
      if (getComputedStyle(el).display === 'inline' && el.getClientRects().length === 1) {
        el.style.width = `${el.getBoundingClientRect().width}px`
        el.style.display = 'inline-block'
        el.style.whiteSpace = 'pre'
      }
      const per = Math.max(1, Math.ceil(text.length / 16))
      let done = -WINDOW
      timer = window.setInterval(() => {
        done += per
        if (done >= text.length) return settle()
        let out = ''
        for (let i = 0; i < text.length; i++) {
          if (text[i] === ' ' || i < done) out += text[i]
          else if (i < done + WINDOW) out += NOISE[Math.floor(Math.random() * NOISE.length)]
          else out += hide ? ' ' : text[i]
        }
        el.textContent = out
      }, TICK)
    }

    let wait = 0
    if (load || reveal) {
      if (reveal) el.textContent = ''
      wait = window.setTimeout(() => run(reveal), delay)
    }
    const host = el.closest('a, button, h2') ?? el
    const onEnter = (e: Event) => {
      if ((e as PointerEvent).pointerType === 'mouse') run(false)
    }
    host.addEventListener('pointerenter', onEnter)
    return () => {
      clearTimeout(wait)
      settle()
      host.removeEventListener('pointerenter', onEnter)
    }
  }, [text, load, reveal, delay])

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}
