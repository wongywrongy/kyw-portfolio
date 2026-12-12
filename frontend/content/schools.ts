import data from './schools.json'
import { validateHrefs } from '@/lib/href'

/** `featured` classes show straight away; the rest sit behind "+ N more". */
export type SchoolClass = { code: string; name: string; featured: boolean }
export type School = {
  name: string
  /** The words in the bio that open this school's card. */
  match: string
  what: string
  when: string
  href: string
  classes: SchoolClass[]
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

// Edit schools.json (or in Pages CMS). Read loosely so an empty field saved as
// null or left out never breaks the build.
export const schools: School[] = (data as Record<string, unknown>[])
  .map((s) => ({
    name: str(s.name),
    match: str(s.match) || str(s.name),
    what: str(s.what),
    when: str(s.when),
    href: str(s.href),
    classes: (Array.isArray(s.classes) ? (s.classes as Record<string, unknown>[]) : [])
      .map((c) => ({ code: str(c?.code), name: str(c?.name), featured: c?.featured === true }))
      .filter((c) => c.code || c.name),
  }))
  .filter((s) => s.name)

validateHrefs('content/schools.json', schools)
