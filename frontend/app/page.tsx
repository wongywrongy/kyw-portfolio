import Link from 'next/link'
import { site } from '@/content/site'
import { work } from '@/content/work'
import { folders } from '@/content/projects'
import { getPosts } from '@/lib/posts'
import { Backdrop } from '@/components/backdrop'
import { BlogColumn } from '@/components/blog-rail'
import { Decode } from '@/components/decode'
import { Explorer } from '@/components/explorer'
import { SocialLinks, type SocialLink } from '@/components/social-links'
import { JsonLd, person } from '@/lib/jsonld'

export default function Home() {
  const posts = getPosts()
  // The last path segment of a profile URL is the handle shown beside its label.
  const handle = (url: string) => url.replace(/[?#].*$/, '').split('/').filter(Boolean).pop()
  const links: SocialLink[] = [
    ...(site.links.email ? [{ label: 'Email', href: `mailto:${site.links.email}`, handle: site.links.email }] : []),
    ...(site.links.github ? [{ label: 'GitHub', href: site.links.github, handle: handle(site.links.github) }] : []),
    ...(site.links.linkedin ? [{ label: 'LinkedIn', href: site.links.linkedin, handle: handle(site.links.linkedin) }] : []),
    ...(site.links.resume ? [{ label: 'Resume', href: site.links.resume, handle: 'PDF' }] : []),
  ]

  return (
    <div className="page">
      <Backdrop wave />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            { ...person, description: site.description },
            { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url, name: site.name, publisher: { '@id': person['@id'] } },
            {
              '@type': 'ProfilePage',
              url: site.url,
              name: site.title,
              mainEntity: { '@id': person['@id'] },
              isPartOf: { '@id': `${site.url}/#website` },
            },
          ],
        }}
      />

      <div className="col col-home">
        <header className="fade-up" style={{ '--i': 0 } as React.CSSProperties}>
          <div className="who">
            {site.avatar && (
              // eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized anyway
              <img src={site.avatar} alt="" width={64} height={64} className="avatar" />
            )}
            <div>
              <h1 className="name">
                <Decode text={site.name} load />
              </h1>
              <p className="role">
                <Decode text={site.role} load delay={300} />
              </p>
            </div>
          </div>
          <div className="bio">
            {site.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <SocialLinks links={links} />
        </header>

        <div className="split">
          <div className="split-main fade-up" style={{ '--i': 2 } as React.CSSProperties}>
            <Explorer work={work} folders={folders} />
          </div>
          <aside className="split-side fade-up" style={{ '--i': 4 } as React.CSSProperties}>
            <BlogColumn posts={posts} />
          </aside>
        </div>

        <footer className="footer fade-up" style={{ '--i': 5 } as React.CSSProperties}>
          <p>
            © {new Date().getFullYear()} {site.name}
          </p>
          <nav aria-label="Footer">
            {posts.length > 0 && <Link href="/blog">Blog</Link>}
            {links
              .filter((l) => !l.href.startsWith('mailto:'))
              .map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              ))}
          </nav>
        </footer>
      </div>
    </div>
  )
}
