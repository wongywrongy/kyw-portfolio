import Link from 'next/link'
import { formatShortDate, type Post } from '@/lib/posts'
import { PostArt } from '@/components/post-art'
import { Decode } from '@/components/decode'
import { PhotoFrame } from '@/components/photo-frame'

const COLUMN_SHOWN = 2

/** One post as a card: same-size image, date, title, optional summary. */
export function PostCard({ post, summary }: { post: Post; summary: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className="post-card">
      <PhotoFrame>
        <PostArt slug={post.slug} cover={post.image} cols={25} rows={17} count={30} className="art-card" />
        {post.image && <span className="grain" aria-hidden="true" />}
      </PhotoFrame>
      <span className="card-meta">
        {formatShortDate(post.date)} · {post.readingTime} min read
      </span>
      <span className="post-title">{post.title}</span>
      {summary && post.summary && <span className="post-summary">{post.summary}</span>}
    </Link>
  )
}

/**
 * The homepage writing section: the newest posts, each a photo with its title
 * and date, and a link to the rest.
 */
export function BlogColumn({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null

  return (
    <section className="block" aria-label="Writing">
      <div className="block-head">
        <h2 className="block-label">writing</h2>
        <Link href="/blog" className="block-more">
          <Decode text="all posts →" />
        </Link>
      </div>
      <ul className="covers">
        {posts.slice(0, COLUMN_SHOWN).map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="cover">
              <PhotoFrame>
                <PostArt slug={post.slug} cover={post.image} cols={30} rows={20} count={36} className="cover-art" />
                {post.image && <span className="grain" aria-hidden="true" />}
              </PhotoFrame>
              <span className="cover-title">{post.title}</span>
              {post.summary && <span className="cover-summary">{post.summary}</span>}
              <span className="cover-meta">
                {formatShortDate(post.date)} · {post.readingTime} min read
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
