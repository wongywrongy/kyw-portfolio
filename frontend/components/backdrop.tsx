import { FlickerBand } from '@/components/flicker-band'
import { Flock } from '@/components/flock'

/**
 * The dot field and flicker band behind every page. Goes first inside `.page`.
 * With `flock` (the homepage) pixel creatures fly across the band.
 */
export function Backdrop({ flock = false }: { flock?: boolean }) {
  return (
    <>
      {/* Dots come first so the band paints over them where the two cross-fade. */}
      <div className="dots" aria-hidden="true" />
      <FlickerBand />
      {flock && <Flock />}
    </>
  )
}
