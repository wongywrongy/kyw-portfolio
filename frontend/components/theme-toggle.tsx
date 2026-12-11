'use client'

import { useEffect } from 'react'

// The browser chrome / status bar colour follows the page background.
const THEME_COLOR = { dark: '#1b1917', light: '#f6f3ec' }

function syncThemeColor() {
  const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

export function ThemeToggle() {
  // The meta tag is rendered for dark; fix it up if the visitor saved light.
  useEffect(syncThemeColor, [])

  function toggle() {
    const root = document.documentElement
    const next = root.classList.contains('dark') ? 'light' : 'dark'
    // Switch everything in one frame: transitions off, flip, flush, back on.
    root.classList.add('theme-switching')
    root.classList.toggle('dark', next === 'dark')
    syncThemeColor()
    void window.getComputedStyle(root).opacity
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
    try {
      localStorage.setItem('theme', next)
    } catch {}
  }

  // The label switches on the `dark` class in CSS, so server and client markup
  // match and there is no state to hydrate.
  return (
    <button type="button" onClick={toggle} aria-label="Toggle theme" className="theme-toggle bracket">
      <span className="bracket-mark" aria-hidden="true">
        [
      </span>
      <span className="dark:hidden">dark</span>
      <span className="hidden dark:inline">light</span>
      <span className="bracket-mark" aria-hidden="true">
        ]
      </span>
    </button>
  )
}
