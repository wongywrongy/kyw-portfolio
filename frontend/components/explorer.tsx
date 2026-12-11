'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Decode } from '@/components/decode'
import type { Job } from '@/content/work'
import type { Folder } from '@/content/projects'

/** What the reader pane shows for one entry. */
type Detail = {
  path: string
  title: string
  rows: { key: string; value: string; tone?: 'accent' | 'warm' }[]
  body?: string
  href?: string
  cta?: string
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Work and Experience as file trees. Folders open and close; every entry
 * opens the same reader pane.
 */
export function Explorer({ work, folders }: { work: Job[]; folders: Folder[] }) {
  // The first two folders start open, the rest closed.
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(folders.map((f, i) => [f.name, i < 2])),
  )
  const [detail, setDetail] = useState<Detail | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const show = (d: Detail) => (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget
    setDetail(d)
  }
  const close = useCallback(() => {
    setDetail(null)
    opener.current?.focus()
  }, [])

  const allOpen = folders.every((f) => open[f.name])
  const count = folders.reduce((n, f) => n + f.items.length, 0)

  return (
    <>
      <section>
        <div className="section-head">
          <span className="section-mark" style={{ background: 'var(--accent)' }} />
          <h2>
            <Decode text="Work" load delay={480} />
          </h2>
          <span className="section-rule" />
        </div>
        <div className="tree">
          <div className="tree-root">
            <span style={{ color: 'var(--accent-text)' }}>~</span>/work
          </div>
          {work.map((job, i) => (
            <button
              key={job.company}
              type="button"
              className="leaf leaf-work"
              onClick={show({
                path: `/work/${slug(job.company)}`,
                title: job.company,
                rows: [
                  { key: 'role', value: job.role, tone: 'accent' },
                  ...(job.period ? [{ key: 'when', value: job.period }] : []),
                ],
                body: job.description,
                href: job.href,
                cta: 'Visit ↗',
              })}
            >
              <span className="pfx pfx-tall" aria-hidden="true">
                {i === work.length - 1 ? '└── ' : '├── '}
                {i < work.length - 1 && <span className="pfx-below">{'│\n│\n│'}</span>}
              </span>
              <span className="leaf-line">
                <span className="leaf-name">
                  <Decode text={job.company} />
                </span>
                <span className="leaf-role">{job.role}</span>
                {job.period && <span className="leaf-when">{job.period}</span>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="section-head">
          <span className="section-mark" style={{ background: 'var(--warm)', animationDelay: '1.3s' }} />
          <h2>
            <Decode text="Experience" load delay={660} />
          </h2>
          <span className="section-rule" />
          <button
            type="button"
            className="tree-toggle"
            onClick={() => setOpen(Object.fromEntries(folders.map((f) => [f.name, !allOpen])))}
          >
            {allOpen ? 'collapse all' : 'expand all'}
          </button>
        </div>
        <div className="tree">
          <div className="tree-root">
            <span style={{ color: 'var(--warm-text)' }}>~</span>/experience
          </div>
          {folders.map((folder, fi) => {
            const lastFolder = fi === folders.length - 1
            const bar = lastFolder ? '    ' : '│   '
            const isOpen = open[folder.name]
            return (
              <div key={folder.name}>
                <button
                  type="button"
                  className="folder"
                  aria-expanded={isOpen}
                  onClick={() => setOpen({ ...open, [folder.name]: !isOpen })}
                >
                  <span className="pfx" aria-hidden="true">
                    {lastFolder ? '└── ' : '├── '}
                  </span>
                  <span className="folder-caret" aria-hidden="true">
                    {isOpen ? '[-]' : '[+]'}
                  </span>
                  <span className="folder-name">
                    <Decode text={folder.name} />/
                  </span>
                  <span className="folder-count">[{folder.items.length}]</span>
                  <span className="folder-dots" aria-hidden="true" />
                </button>
                {/* Closed folders stay in the page, hidden, so search engines and
                    find-in-page still get every project. */}
                <div hidden={!isOpen}>
                  {folder.items.map((p, pi) => {
                    const lastItem = pi === folder.items.length - 1
                    // Bars that carry the tree's lines down past a wrapped description.
                    const below = Array(12).fill(bar + (lastItem ? '    ' : '│   ')).join('\n')
                    return (
                      <button
                        key={p.name}
                        type="button"
                        className="leaf leaf-project"
                        style={{ animationDelay: `${pi * 45}ms` }}
                        onClick={show({
                          path: `/experience/${folder.name}/${slug(p.name)}`,
                          title: p.name,
                          rows: [
                            { key: 'info', value: folder.name, tone: 'accent' },
                            ...p.awards.map((a) => ({ key: 'award', value: `★ ${a}`, tone: 'warm' as const })),
                            ...(p.stack.length ? [{ key: 'tags', value: p.stack.join(', ') }] : []),
                          ],
                          body: p.description,
                          href: p.href,
                          cta: 'Open project ↗',
                        })}
                      >
                        <span className="pfx pfx-tall" aria-hidden="true">
                          {bar + (lastItem ? '└── ' : '├── ')}
                          <span className="pfx-below">{below}</span>
                        </span>
                        <span className="leaf-body">
                          <span className="leaf-top">
                            <span className="leaf-name">
                              <Decode text={p.name} />
                            </span>
                            {p.awards[0] && <span className="leaf-award">★ {p.awards[0].split(',')[0]}</span>}
                            <span className="leaf-go" aria-hidden="true">
                              details →
                            </span>
                          </span>
                          <span className="leaf-desc">{p.description}</span>
                          {p.stack.length > 0 && <span className="leaf-stack">{p.stack.join(', ')}</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
          <div className="tree-summary">
            {folders.length} directories, {count} projects
          </div>
        </div>
      </section>

      {detail && <Reader detail={detail} onClose={close} />}
    </>
  )
}

/**
 * The reader pane: one entry opened like a file in a terminal, sliding in
 * from the right. Esc, the [esc] button or a click outside closes it.
 */
function Reader({ detail, onClose }: { detail: Detail; onClose: () => void }) {
  const pane = useRef<HTMLDivElement>(null)

  useEffect(() => {
    pane.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return onClose()
    if (e.key !== 'Tab' || !pane.current) return
    // Keep Tab inside the pane while it is open.
    const stops = pane.current.querySelectorAll<HTMLElement>('a[href], button')
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (!first) return e.preventDefault()
    const at = document.activeElement
    if (e.shiftKey && (at === first || at === pane.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && at === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const external = detail.href?.startsWith('https://')
  let line = detail.rows.length + 1

  return createPortal(
    <div className="veil" onClick={onClose}>
      <div
        ref={pane}
        className="pane"
        role="dialog"
        aria-modal="true"
        aria-label={detail.title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="pane-head">
          <span className="pane-path">
            <span style={{ color: 'var(--accent-text)' }}>$</span> cat ~{detail.path}
            <span className="pane-cursor" aria-hidden="true">
              ▍
            </span>
          </span>
          <button type="button" className="pane-close" onClick={onClose} aria-label="Close">
            [esc]
          </button>
        </div>
        <div className="pane-body">
          <div className="pane-line">
            <span className="pane-n pane-n-title" aria-hidden="true">
              01
            </span>
            <h3 className="pane-title">
              <Decode key={detail.path} text={detail.title} reveal />
            </h3>
          </div>
          <div className="pane-rows">
            {detail.rows.map((row, i) => (
              <div key={`${row.key}-${row.value}`} className="pane-line pane-row" style={{ animationDelay: `${60 + i * 40}ms` }}>
                <span className="pane-n" aria-hidden="true">
                  {pad(i + 2)}
                </span>
                <span className="pane-key">{row.key}</span>
                <span style={row.tone ? { color: `var(--${row.tone}-text)` } : undefined}>{row.value}</span>
              </div>
            ))}
          </div>
          {detail.body && (
            <div className="pane-line pane-text" style={{ animationDelay: '220ms' }}>
              <span className="pane-n pane-n-text" aria-hidden="true">
                {pad(++line)}
              </span>
              <p>{detail.body}</p>
            </div>
          )}
          {detail.href && (
            <div className="pane-line pane-link" style={{ animationDelay: '300ms' }}>
              <span className="pane-n pane-n-link" aria-hidden="true">
                {pad(++line)}
              </span>
              <a href={detail.href} className="pane-go" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                <span className="pane-arrow" aria-hidden="true">
                  ──▸
                </span>
                <span className="pane-go-label">{detail.cta}</span>
              </a>
            </div>
          )}
        </div>
        <div className="pane-foot">
          <span>
            <span style={{ color: 'var(--accent)' }}>■</span> {detail.path.split('/')[1]}
          </span>
          <span>read-only · esc to close</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
