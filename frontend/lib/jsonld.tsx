import { site } from '@/content/site'

/** Structured data for search engines. Rendered as a plain script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // `<` is escaped so a title can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export const sameAs = [site.links.github, site.links.linkedin].filter(Boolean)

export const person = {
  '@type': 'Person',
  '@id': `${site.url}/#person`,
  name: site.name,
  url: site.url,
  jobTitle: 'Software Engineer',
  ...(site.avatar ? { image: `${site.url}${site.avatar}` } : {}),
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'San José State University' },
  sameAs,
}
