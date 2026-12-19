/**
 * The round-seven strangers heard two members die for them and saw neither. Round eight (R132 (2)) turned your own look
 * to a man who fell off the middle of the frame. The owner, 2026-12-19 (Addendum 14, after four strangers at a real frame
 * rate, one of whom took the turn for their own death): "Game should not cut to each guard." Nothing turns the view.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { WITNESS } from '../../core/data/look.ts'
import { fallShare } from './witness.ts'

describe('a man spent for you', () => {
  // The owner, 2026-12-19: the view never turns or cuts to a man. Only the player's own input turns the look: no screen
  // file asks the rules for a turn (a `yawDelta` or `pitchDelta`) but the input's own (src/game/tech/input.ts).
  it('never has the look turned to him: nothing on the screen feeds the rules a turn but your own input', () => {
    const root = join(import.meta.dirname, '..')
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : d.name.endsWith('.ts') && !d.name.endsWith('.test.ts') ? [join(dir, d.name)] : []))
    const turning = files(root).filter((f) => !f.endsWith(join('tech', 'input.ts')) && /\b(yawDelta|pitchDelta)\b/.test(readFileSync(f, 'utf8')))
    expect(turning).toEqual([])
  })

  it('goes down across his scene: in by the blow, standing under it, down by its end', () => {
    expect(fallShare(0)).toBe(0)
    expect(fallShare(1)).toBeLessThan(0.4)
    expect(fallShare(WITNESS.holdUntilSeconds)).toBe(1)
    expect(fallShare(9)).toBe(1)
  })
})
