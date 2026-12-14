'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import type { School } from '@/content/schools'

type Part = string | School

/** Cut a paragraph at each school's name, keeping the schools as their own parts. */
function split(text: string, schools: School[]): Part[] {
  let parts: Part[] = [text]
  for (const school of schools) {
    parts = parts.flatMap((part) => {
      if (typeof part !== 'string') return [part]
      const at = part.indexOf(school.match)
      if (at < 0) return [part]
      return [part.slice(0, at), school, part.slice(at + school.match.length)].filter((p) => p !== '')
    })
  }
  return parts
}

/**
 * The bio. A school named in it is a button: its card, with the classes
 * taken there, lifts out under the paragraph the same way an entry does.
 */
export function Bio({ paragraphs, schools }: { paragraphs: string[]; schools: School[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  // A click anywhere else, or Esc, puts the card back.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.school, .school-card')) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(null)
      opener.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="bio">
      {paragraphs.map((text) => {
        const parts = split(text, schools)
        const named = parts.filter((p): p is School => typeof p !== 'string')
        return (
          <div key={text}>
            <p>
              {parts.map((part, i) =>
                typeof part === 'string' ? (
                  <Fragment key={i}>{part}</Fragment>
                ) : (
                  <button
                    key={i}
                    type="button"
                    className={`school ink-link${open === part.name ? ' on' : ''}`}
                    aria-expanded={open === part.name}
                    onClick={(e) => {
                      opener.current = e.currentTarget
                      setOpen(open === part.name ? null : part.name)
                    }}
                  >
                    {part.match}
                  </button>
                ),
              )}
            </p>
            {named.map((school) => (
              <SchoolCard key={school.name} school={school} open={open === school.name} onClose={() => setOpen(null)} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

function SchoolCard({ school, open, onClose }: { school: School; open: boolean; onClose: () => void }) {
  const [all, setAll] = useState(false)
  // Featured classes show first. With none marked, every class shows.
  const featured = school.classes.filter((c) => c.featured)
  const shown = featured.length > 0 ? featured : school.classes
  const rest = featured.length > 0 ? school.classes.filter((c) => !c.featured) : []
  const row = (c: School['classes'][number]) => (
    <li key={`${c.code} ${c.name}`}>
      <span className="school-code">{c.code}</span>
      <span>
        {c.href ? (
          <a href={c.href} className="ink-link" target="_blank" rel="noopener noreferrer">
            {c.name}
          </a>
        ) : (
          c.name
        )}
        {c.about && <span className="school-about">{c.about}</span>}
      </span>
    </li>
  )
  return (
    <div className={`entry-wrap school-card${open ? ' on' : ''}`}>
      <div className="note" inert={!open}>
        <div className="note-clip">
          <div className="school-in">
            <div className="school-top">
              <span className="school-name">{school.name}</span>
              {school.when && <span className="school-when">{school.when}</span>}
            </div>
            {school.what && <p className="school-what">{school.what}</p>}
            {school.classes.length > 0 && (
              <>
                <h3 className="school-label">classes</h3>
                <ul className="school-classes">{shown.map(row)}</ul>
                {rest.length > 0 && (
                  <>
                    {/* The rest stay in the page, hidden, so search engines and
                        find-in-page still get every class. */}
                    <ul className="school-classes" hidden={!all}>
                      {rest.map(row)}
                    </ul>
                    <button type="button" className="school-more" aria-expanded={all} onClick={() => setAll(!all)}>
                      {all ? 'show fewer' : `+ ${rest.length} more`}
                    </button>
                  </>
                )}
              </>
            )}
            <div className="note-foot">
              <span />
              <button type="button" className="note-close" onClick={onClose}>
                close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
