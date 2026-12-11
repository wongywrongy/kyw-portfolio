import type { MetadataRoute } from 'next'
import { site } from '@/content/site'
import { getPosts } from '@/lib/posts'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPosts()
  // The homepage and blog index change when a post is published, so they take
  // the newest post's date instead of the build time (which says nothing).
  const latest = posts[0] ? new Date(`${posts[0].date}T00:00:00Z`) : undefined
  return [
    { url: site.url, lastModified: latest, changeFrequency: 'monthly', priority: 1 },
    ...(posts.length > 0 ? [{ url: `${site.url}/blog`, lastModified: latest, changeFrequency: 'weekly' as const, priority: 0.8 }] : []),
    ...posts.map((p) => ({
      url: `${site.url}/blog/${p.slug}`,
      lastModified: new Date(`${p.date}T00:00:00Z`),
      priority: 0.6,
    })),
  ]
}
