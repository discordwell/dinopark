/**
 * "It's like rollercoaster tycoon, they don't show you the individual day!" (the owner, 2026-12-27; R441). What he reads by day names a month and a year, and no day, hour or time of day.
 * Said all the same: the night the animals got out, what an evening he has called is called, and the page of before the clock ran, which no player meets.
 */
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { dayLines } from './dayWords.ts'

const DAY = /\b(days?|today|tonight|tomorrow|yesterday|mornings?|noon|afternoons?|nights?|dawn|dusk|hours?|weeks?|o.clock)\b|\d:\d\d|\{\}:\d\d/i
const BEFORE = /fbWords\.ts$/
/** The great night; and the names of the evenings. */
const NIGHT = /\b(the|that( whole)?|at) night\b|through the night|by lamplight|^ONE NIGHT ONLY$|^\{\}(’s)? night (is|\{\})|came on \{\} night|^They come for \{\}/i
const ELSE: Readonly<Record<string, string>> = { 'last day': 'src/game/running/runGame.ts', 'To the morning': 'src/game/app/cards.ts', 'The island, by night': 'src/game/front/titleWords.ts', 'Demo day': 'src/game/app/hooks.ts',
  // What he chooses over the sign to walk, after his night and never before (home/walk, 2026-12-28).
  'In park hours': 'src/core/view/seatWords.ts' }

it('nothing he reads names a day', () => {
  const lines = dayLines(join(import.meta.dirname, '..')).filter((l) => !BEFORE.test(l.file) && DAY.test(l.text) && !NIGHT.test(l.text) && ELSE[l.text] !== l.file)
  expect(lines.map((l) => `${l.file}:${l.line} ${l.text}`)).toEqual([])
})
