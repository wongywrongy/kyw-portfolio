import { Decode } from '@/components/decode'

export type SocialLink = { label: string; href: string }

/** The profile links as plain words in square brackets: [ github ] [ linkedin ]. */
export function SocialLinks({ links }: { links: SocialLink[] }) {
  if (links.length === 0) return null
  return (
    <nav aria-label="Links" className="socials">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          className="bracket"
          {...(l.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        >
          <span className="bracket-mark" aria-hidden="true">
            [
          </span>
          <Decode text={l.label.toLowerCase()} />
          <span className="bracket-mark" aria-hidden="true">
            ]
          </span>
        </a>
      ))}
    </nav>
  )
}
