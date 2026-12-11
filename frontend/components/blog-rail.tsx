import Link from 'next/link'
import { formatShortDate, type Post } from '@/lib/posts'
import { PostArt } from '@/components/post-art'
import { Decode } from '@/components/decode'
import { hash } from '@/lib/prng'

/** A made-up tracking readout for the hover frame, fixed per post: "07 +0.41 −0.12". */
function coord(slug: string): string {
  const h = hash(slug)
  const n = (shift: number) => {
    const v = (((h >>> shift) & 0xff) / 255) * 1.6 - 0.8
    return `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`
  }
  return `${String(h % 24).padStart(2, '0')} ${n(4)} ${n(12)}`
}

const COLUMN_SHOWN = 3

/** One post as a card: same-size image, date, title, optional summary. */
export function PostCard({ post, summary }: { post: Post; summary: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className="post-card">
      <span className="art-frame" data-coord={coord(post.slug)}>
        <PostArt slug={post.slug} cover={post.image} cols={25} rows={14} count={30} className="art-card" />
        {post.image && <span className="grain" aria-hidden="true" />}
      </span>
      <span className="card-meta">
        {formatShortDate(post.date)} · {post.readingTime} min read
      </span>
      <span className="post-title">{post.title}</span>
      {summary && post.summary && <span className="post-summary">{post.summary}</span>}
    </Link>
  )
}

/**
 * The homepage blog column: newest posts as a photo, date and title. Beside
 * Work and Experience on wide screens, a grid under them on narrow ones.
 */
export function BlogColumn({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null

  return (
    <section aria-label="Blog">
      <div className="section-head">
        <span className="section-rule section-rule-r" />
        <h2>
          <Decode text="Blog" load delay={840} />
        </h2>
        <span className="section-mark" style={{ background: 'var(--accent)' }} />
      </div>
      <ul className="covers">
        {posts.slice(0, COLUMN_SHOWN).map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="cover">
              <span className="cover-frame">
                <PostArt slug={post.slug} cover={post.image} cols={30} rows={17} count={36} className="cover-art" />
                {post.image && <span className="grain" aria-hidden="true" />}
                <span className="cover-marks" aria-hidden="true" />
              </span>
              <span className="cover-meta">
                {formatShortDate(post.date)} · {post.readingTime} min read
              </span>
              <span className="cover-title">
                <Decode text={post.title} />
              </span>
              {post.summary && <span className="cover-summary">{post.summary}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/blog" className="covers-all">
        <Decode text="All posts →" />
      </Link>
    </section>
  )
}
