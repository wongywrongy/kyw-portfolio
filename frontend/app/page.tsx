import Link from 'next/link'
import { site } from '@/content/site'
import { work } from '@/content/work'
import { folders } from '@/content/projects'
import { getPosts } from '@/lib/posts'
import { schools } from '@/content/schools'
import { Bio } from '@/components/bio'
import { Backdrop } from '@/components/backdrop'
import { BlogColumn } from '@/components/blog-rail'
import { Decode } from '@/components/decode'
import { Explorer } from '@/components/explorer'
import { SocialLinks, type SocialLink } from '@/components/social-links'
import { JsonLd, person } from '@/lib/jsonld'

export default function Home() {
  const posts = getPosts()
  const links: SocialLink[] = [
    ...(site.links.github ? [{ label: 'GitHub', href: site.links.github }] : []),
    ...(site.links.linkedin ? [{ label: 'LinkedIn', href: site.links.linkedin }] : []),
    ...(site.links.resume ? [{ label: 'Resume', href: site.links.resume }] : []),
    ...(site.links.email ? [{ label: 'Email', href: `mailto:${site.links.email}` }] : []),
  ]

  return (
    <div className="page">
      <Backdrop />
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
              <img src={site.avatar} alt="" width={44} height={44} className="avatar" />
            )}
            <div>
              <h1 className="name">
                <Decode text={site.name} load />
              </h1>
              <p className="role">{site.role}</p>
            </div>
          </div>
          <Bio paragraphs={site.bio} schools={schools} />
          <SocialLinks links={links} />
        </header>

        <div className="fade-up" style={{ '--i': 2 } as React.CSSProperties}>
          <Explorer work={work} folders={folders} />
        </div>
        <div className="fade-up" style={{ '--i': 4 } as React.CSSProperties}>
          <BlogColumn posts={posts} />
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
