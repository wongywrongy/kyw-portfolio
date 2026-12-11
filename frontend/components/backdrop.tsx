import { Field } from '@/components/field'

/**
 * The space at the top of every page and the faint grid drawn in it. Goes
 * first inside `.page`.
 */
export function Backdrop() {
  return (
    <>
      <div className="band" aria-hidden="true" />
      <Field />
    </>
  )
}
