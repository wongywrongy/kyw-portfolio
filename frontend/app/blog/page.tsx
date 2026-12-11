import type { Metadata } from 'next'
import Link from 'next/link'
import { getPosts } from '@/lib/posts'
import { PostCard } from '@/components/blog-rail'
import { Backdrop } from '@/components/backdrop'
import { site } from '@/content/site'
import { JsonLd, person } from '@/lib/jsonld'

const description = `Notes from ${site.name}: hackathon recaps, Bay Area tech events, and what I learned building things.`

export const metadata: Metadata = {
  title: 'Blog',
  description,
  alternates: {
    canonical: '/blog',
    types: { 'application/rss+xml': [{ url: '/feed.xml', title: `${site.name} · Blog` }] },
  },
  openGraph: { title: `Blog · ${site.name}`, description, url: '/blog', type: 'website' },
  twitter: { card: 'summary_large_image', title: `Blog · ${site.name}`, description },
}

/** Every published post. The homepage rail shows the newest five and links here. */
export default function BlogIndex() {
  const posts = getPosts()

  return (
    <div className="page">
      <Backdrop />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: `${site.name} · Blog`,
          url: `${site.url}/blog`,
          author: { '@id': person['@id'] },
          blogPost: posts.map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            url: `${site.url}/blog/${p.slug}`,
            datePublished: p.date,
          })),
        }}
      />
      <div className="reading reading-wide">
        <Link href="/" className="link text-[13px] text-text-2">
          ← Back
        </Link>
        <h1 className="post-h1 fade-up mt-10">Blog</h1>
        {posts.length > 0 ? (
          <ul className="post-grid fade-up mt-10" style={{ '--i': 1 } as React.CSSProperties}>
            {posts.map((post) => (
              <li key={post.slug}>
                <PostCard post={post} summary />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 text-text-2">No posts yet.</p>
        )}
      </div>
    </div>
  )
}
