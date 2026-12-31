/** Five teams sent, and STUN stood where LETHAL had been (2026-12-31): what the bar's things are sized by has no words in it, and all of them have their place at once. */
import { expect, it } from 'vitest'
import { BAR, barSize } from './barSize.ts'

it('has room for up to six teams and both buttons in any window, at any size of words, with no card narrower than its lines', () => {
  for (const [w, h] of [[1280, 720], [1024, 768], [1920, 1080], [844, 390]] as const) for (const words of [1, 1.25, 1.5]) for (let teams = 1; teams <= 6; teams++) {
    const u = Math.max(0.6, Math.min(w / 1280, h / 760)) * words, bar = barSize(w, u, teams)
    const all = (2 * BAR.pad + teams * (bar.card + BAR.gap) + 2 * BAR.gun + 2 + BAR.gap + BAR.clear) * bar.u
    expect(all, `${w} wide, words ${words}, ${teams} teams`).toBeLessThanOrEqual(w + 0.01)
    expect(bar.card).toBeGreaterThanOrEqual(BAR.card.least - 0.01)
    expect(bar.u).toBeLessThanOrEqual(u)
  }
  // Two lines have their place between a team's name and its number: the upper one had been cut off under the name.
  expect(BAR.high - 1 - 2 * BAR.over - 2 - 2 * BAR.card.free - BAR.card.name - BAR.card.number).toBeGreaterThanOrEqual(2 * BAR.card.line)
  // Its letters are as large as the rest of the screen's in the window it is made for, also with five.
  expect(barSize(1280, 720 / 760, 5).u).toBeCloseTo(720 / 760)
})
