import { Field } from '@/components/field'

/**
 * The dot field and grid band behind every page. Goes first inside `.page`.
 * With `wave` (the homepage) a slow diagonal wave of characters crosses the page.
 */
export function Backdrop({ wave = false }: { wave?: boolean }) {
  return (
    <>
      {/* Dots come first so the band paints over them where the two cross-fade. */}
      <div className="dots" aria-hidden="true" />
      <div className="band" aria-hidden="true" />
      <Field wave={wave} />
    </>
  )
}
