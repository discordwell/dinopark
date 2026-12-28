/** day-6, 2026-12-26 (D266, D279): his long text lay over the foot of the map for six hundred steps, the game paused, and over the ground while it built. */
import { expect, it } from 'vitest'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { CLOSING_LINE, RUN_NEED } from '../../core/view/runWords.ts'
import { isFolded } from './advisor.ts'

it('a long line is one row once it can have been read, or while something is built; a short one never', () => {
  // Two facts at once, as a report of an escape has them: a single line is short enough by the rule (tools/dayWords.test.ts).
  const long = `${CLOSING_LINE} ${CLOSING_LINE} ${CLOSING_LINE}`
  expect(isFolded(long, 0, false)).toBe(false)
  expect(isFolded(long, long.length / FB_VIEW.readCharsPerSecond, false)).toBe(false)
  expect(isFolded(long, 60, false)).toBe(true)
  expect(isFolded(long, 0, true)).toBe(true)
  for (const builds of [false, true]) expect(isFolded(RUN_NEED.open!, 1e4, builds)).toBe(false)
})
