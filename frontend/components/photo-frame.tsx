'use client'

/**
 * Wraps a blog photo, on covers and inside posts. The film look itself is
 * CSS (see "Photo finish" in globals.css). Under the cursor a faint holographic wash crosses the
 * picture; nothing moves. The cursor position goes straight into CSS
 * variables, so hovering never re-renders.
 */
export function PhotoFrame({ className = '', children }: { className?: string; children: React.ReactNode }) {
  const onMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--x', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--y', `${(y * 100).toFixed(1)}%`)
    el.style.setProperty('--ang', `${Math.round(x * 30 + y * 20)}deg`)
    el.style.setProperty('--holo', '1')
  }
  return (
    <span className={`print-photo ${className}`} onPointerMove={onMove} onPointerLeave={(e) => e.currentTarget.style.setProperty('--holo', '0')}>
      {children}
      <span className="film" aria-hidden="true" />
      <span className="holo" aria-hidden="true" />
      <span className="holo-sparkle" aria-hidden="true" />
    </span>
  )
}
