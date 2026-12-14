'use client'

import { useEffect, useRef, useState } from 'react'
import { Decode } from '@/components/decode'
import type { Job } from '@/content/work'
import type { Folder } from '@/content/projects'

type Row = { key: string; value: string; accent?: boolean; list?: string[] }

/** A folder longer than this shows its first few entries and a "+ N more". */
const FOLDER_SHOWN = 4
/** A long list in a card (sponsors) shows this many names, then "+ N more". */
const LIST_SHOWN = 8

/**
 * Work and Experience as plain lists. Experience is grouped into folders that
 * open and close. An entry with more to say lifts off the page and opens up.
 */
export function Explorer({ work, folders }: { work: Job[]; folders: Folder[] }) {
  // The first two folders start open, the rest closed.
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(folders.map((f, i) => [f.name, i < 2])),
  )
  // Folders showing every entry, past the first few.
  const [all, setAll] = useState<Record<string, boolean>>({})
  // The entry whose note card is out, if any.
  const [note, setNote] = useState<string | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  // A click anywhere else, or Esc, puts the card back.
  useEffect(() => {
    if (!note) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.entry-wrap')) setNote(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setNote(null)
      opener.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [note])

  const toggle = (id: string) => (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget
    setNote(note === id ? null : id)
  }

  return (
    <>
      <section className="block">
        <h2 className="block-label">work</h2>
        {work.map((job) => {
          const id = `work/${job.company}`
          const line = (
            <>
              <span className="entry-name">
                <Decode text={job.company} />
              </span>
              <span className="job-role">{job.role}</span>
              {job.period && <span className="job-when">{job.period}</span>}
            </>
          )
          // A role with nothing more to say is a plain row, not a button.
          if (!job.description && !job.href) {
            return (
              <div key={job.company} className="job">
                {line}
              </div>
            )
          }
          return (
            <div key={job.company} className={`entry-wrap${note === id ? ' on' : ''}`}>
              <button type="button" className="entry job" aria-expanded={note === id} onClick={toggle(id)}>
                {line}
              </button>
              <Note open={note === id} text={job.description} rows={[]} href={job.href} onClose={() => setNote(null)} />
            </div>
          )
        })}
      </section>

      <section className="block">
        <h2 className="block-label">experience</h2>
        {folders.map((folder) => {
          const isOpen = open[folder.name]
          // One entry over the limit isn't worth a "+ 1 more".
          const shown = folder.items.length > FOLDER_SHOWN + 1 ? FOLDER_SHOWN : folder.items.length
          const rest = folder.items.length - shown
          const showAll = all[folder.name] ?? false
          return (
            <div key={folder.name}>
              <button
                type="button"
                className="folder"
                aria-expanded={isOpen}
                onClick={() => setOpen({ ...open, [folder.name]: !isOpen })}
              >
                <span className="folder-caret" aria-hidden="true">
                  {isOpen ? '–' : '+'}
                </span>
                <span className="folder-name">{folder.name}</span>
                <span className="folder-count">{folder.items.length}</span>
              </button>
              {/* Closed folders stay in the page, hidden, so search engines and
                  find-in-page still get every entry. */}
              <div className="folder-items" hidden={!isOpen}>
                {folder.items.map((p, pi) => {
                  const id = `${folder.name}/${p.name}`
                  const rows: Row[] = [
                    ...p.awards.map((a, i) => ({
                      key: i > 0 ? '' : p.awards.length > 1 ? 'awards' : 'award',
                      value: a,
                      accent: true,
                    })),
                    ...(p.stack.length ? [{ key: 'built with', value: p.stack.join(', ') }] : []),
                    ...(p.sponsors.length ? [{ key: 'sponsors', value: p.sponsors.join(', '), list: p.sponsors }] : []),
                  ]
                  const body = (
                    <>
                      <span className="entry-top">
                        <span className="entry-name">
                          <Decode text={p.event || p.name} />
                        </span>
                        {p.awards[0] && !p.event && (
                          // "2nd place in Mixed Doubles, 2024 …" shows as "2nd place".
                          // A row listed by its event keeps awards for the card.
                          <span className="entry-award">{p.awards[0].split(',')[0].split(' in ')[0].toLowerCase()}</span>
                        )}
                        {/* The same + and – the folders use, so a row that opens says so,
                            on a touch screen too. */}
                        {(rows.length > 0 || p.href || p.event || p.details) && (
                          <span className="entry-go" aria-hidden="true">
                            {note === id ? '–' : '+'}
                          </span>
                        )}
                      </span>
                      {p.date && <span className="entry-date">{p.date}</span>}
                      {/* An entry listed by its event keeps the project for the card. */}
                      {!p.event && <span className="entry-desc">{p.description}</span>}
                    </>
                  )
                  // Entries past the first few stay in the page, hidden, until asked for.
                  // They come in one after another, quickly enough that a long list
                  // never keeps you waiting.
                  const tucked = pi >= shown
                  const step = tucked ? pi - shown : pi
                  const style = { animationDelay: `${Math.min(step * 35, 280)}ms` }
                  const hide = tucked && !showAll
                  if (rows.length === 0 && !p.href && !p.event && !p.details) {
                    return (
                      <div key={p.name} className="project" style={style} hidden={hide}>
                        {body}
                      </div>
                    )
                  }
                  return (
                    <div key={p.name} className={`entry-wrap${note === id ? ' on' : ''}`} hidden={hide}>
                      <button type="button" className="entry project" style={style} aria-expanded={note === id} onClick={toggle(id)}>
                        {body}
                      </button>
                      <Note
                        open={note === id}
                        title={p.event && p.event !== p.name ? p.name : undefined}
                        text={p.event ? p.description : undefined}
                        details={p.details}
                        rows={rows}
                        href={p.href}
                        onClose={() => setNote(null)}
                      />
                    </div>
                  )
                })}
                {rest > 0 && (
                  <button
                    type="button"
                    className="folder-more"
                    aria-expanded={showAll}
                    onClick={() => {
                      // Put away a card that is about to be hidden with its row.
                      if (showAll && note?.startsWith(`${folder.name}/`)) setNote(null)
                      setAll({ ...all, [folder.name]: !showAll })
                    }}
                  >
                    <span className="folder-caret" aria-hidden="true">
                      {showAll ? '–' : '+'}
                    </span>
                    {showAll ? 'show fewer' : `${rest} more`}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </section>
    </>
  )
}

/**
 * The rest of an entry, inside the same raised card: it unfolds under the
 * entry and the list makes room. It stays in the page while closed so its
 * text is still there for search, but out of reach of the keyboard.
 */
function Note({
  open,
  title,
  text,
  details,
  rows,
  href,
  onClose,
}: {
  open: boolean
  title?: string
  text?: string
  details?: string
  rows: Row[]
  href?: string
  onClose: () => void
}) {
  const external = href?.startsWith('https://')
  return (
    <div className="note" inert={!open}>
      <div className="note-clip">
        <div className="note-in">
          {title && <p className="note-title">{title}</p>}
          {text && <p className="note-text">{text}</p>}
          {details && <p className="note-text">{details}</p>}
          {rows.map((row) => (
            <div key={row.value} className="note-row">
              <span className="note-key">{row.key}</span>
              {row.list && row.list.length > LIST_SHOWN + 2 ? (
                <LongList items={row.list} />
              ) : (
                <span className={row.accent ? 'note-accent' : undefined}>{row.value}</span>
              )}
            </div>
          ))}
          <div className="note-foot">
            {href ? (
              <a href={href} className="ink-link" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                Visit ↗
              </a>
            ) : (
              <span />
            )}
            <button type="button" className="note-close" onClick={onClose}>
              close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** A long run of names: the first few, then the rest on request. */
function LongList({ items }: { items: string[] }) {
  const [all, setAll] = useState(false)
  const rest = items.length - LIST_SHOWN
  return (
    <span>
      {items.slice(0, LIST_SHOWN).join(', ')}
      {/* The rest stay in the page, hidden, for search and find-in-page. */}
      <span hidden={!all}>, {items.slice(LIST_SHOWN).join(', ')}</span>{' '}
      <button type="button" className="note-more" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? 'show fewer' : `+ ${rest} more`}
      </button>
    </span>
  )
}
