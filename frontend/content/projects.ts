import data from './projects.json'
import { validateHrefs } from '@/lib/href'

export type Project = {
  name: string
  /** The folder it is listed under on the homepage. */
  category: string
  /** Where it was built, e.g. a hackathon. When set, the row leads with this
   *  and the project itself is shown in the card that opens. */
  event: string
  description: string
  awards: string[]
  stack: string[]
  /** Who put the event on or backed it. Shown in the card. */
  sponsors: string[]
  href?: string
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const list = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : [])

// Edit projects.json (or in Pages CMS). Read loosely so an empty field saved
// as null or left out never breaks the build.
export const projects: Project[] = (data as Record<string, unknown>[]).map((p) => ({
  name: str(p.name),
  category: str(p.category).trim().toLowerCase().replace(/\s+/g, ' ') || 'misc',
  event: str(p.event).trim(),
  description: str(p.description),
  awards: list(p.awards),
  href: str(p.href),
  stack: list(p.stack),
  sponsors: list(p.sponsors),
}))

validateHrefs('content/projects.json', projects)

export type Folder = { name: string; items: Project[] }

/** Projects grouped by folder, folders in the order they first appear. */
export const folders: Folder[] = projects.reduce<Folder[]>((out, p) => {
  const folder = out.find((f) => f.name === p.category)
  if (folder) folder.items.push(p)
  else out.push({ name: p.category, items: [p] })
  return out
}, [])
