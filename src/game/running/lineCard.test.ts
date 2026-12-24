/** isle-4b, 2026-12-23: the hand said "+7 guests a day" of a gondola and its card "+0 guests a day"; seven came. On the island one guest stands for twenty of the zoo's, and the card had divided a count that was the island's own already. */
import { expect, it } from 'vitest'
import { PEN } from '../../core/data/areas.ts'
import { readLine } from '../../core/frontback/line.ts'
import { playRunning } from '../../core/running/play.ts'
import { write, type LineCardView } from './lineCard.ts'

it('says of a line that is only drawn what the hand said of it, on the island as in the zoo', () => {
  const { run } = playRunning(2, 'optimiser', { lines: 'good' }), line = run.park.lines![0]!
  for (const per of [1, PEN.per]) {
    const drawn = { line: null, reading: readLine(run.park, line), per, sentence: '', says: [], at: null, riding: false, before: null, told: true, crowd: '', gain: null, build: { priceM: 8, paid: true, guests: 7 }, backM: null, sellM: null, cashM: 20, tower: null, hint: false, onward: false, carries: null } as unknown as LineCardView
    expect(write(drawn, false)).toContain('+7 guests a day')
  }
}, 60_000)
