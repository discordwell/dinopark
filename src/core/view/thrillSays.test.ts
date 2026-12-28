/** What a ride's Thrill is made of, and whom it pleases, is said truly (day-1, 2026-12-23: "What Thrill is made of is not said", and a second line drawn into the gap between families and the bold). */
import { expect, it } from 'vitest'
import { COASTER_CROWDS } from '../data/coaster.ts'
import { RIDE_CROWDS } from '../data/gondola.ts'
import { coasterTaste } from '../frontback/coasterRead.ts'
import { readLine, tasteOf } from '../frontback/line.ts'
import { playRunning } from '../running/play.ts'
import { crowdOf, lineSays, readDrawn, thrillMade } from './lineView.ts'
import { LINE_CARD } from './lineWords.ts'

it('names each thing that adds to a line’s Thrill with what it adds, and they come to the number on the card', () => {
  let read = 0
  for (const seed of [2, 4]) {
    const { run } = playRunning(seed, 'optimiser', { lines: 'good' })
    for (const line of run.park.lines ?? []) {
      const r = readLine(run.park, line), says = thrillMade(run.park, r, line.cabin)
      expect([...says.matchAll(/(?:Base Thrill |\+)(\d+\.\d)(?:, (\d+) times)?/g)].reduce((n, m) => n + Number(m[1]) * Number(m[2] ?? 1), 0)).toBeCloseTo(r.thrill, 1)
      expect(says).not.toMatch(/undefined|NaN/)
      read++
    }
  }
  expect(read).toBeGreaterThan(1)
}, 60_000)

it('says beside the hand what the next post brings the riders to scream at, as it is drawn', () => {
  let said = 0
  for (const seed of [2, 4]) {
    const { run } = playRunning(seed, 'optimiser', { lines: 'good' })
    for (const { posts } of run.park.lines ?? []) for (let k = 1; k < posts.length; k++) {
      const before = readDrawn(run.park, posts.slice(0, k), false), after = readDrawn(run.park, posts.slice(0, k + 1), false)!
      const more = after.thrills.some((t) => t.why !== 'cabin' && t.at > (before?.long ?? 0) + 1e-6)
      const rows = lineSays(run.park, { posts: posts.slice(0, k), next: 'low' }, { add: [posts[k]!], closes: null, fault: null, station: false }, after, before, { guests: 0, loses: [] }, 100)
      expect(rows.some((r) => /Thrill \+\d/.test(r.text))).toBe(more)
      if (more) said++
    }
  }
  expect(said).toBeGreaterThan(1)
}, 60_000)

it('says on which side of the gap more would ride, and they would', () => {
  const { families, bold } = RIDE_CROWDS, gap = Math.min(...Array.from({ length: 10 }, (_, i) => tasteOf(families + ((bold - families) * i) / 9)))
  expect(tasteOf(families)).toBeGreaterThan(gap * 1.5)
  expect(tasteOf(bold)).toBeGreaterThan(gap)
  // A coaster's gap is no gap: families leave as the bold come, and the card says only that.
  expect(coasterTaste(COASTER_CROWDS.families)).toBeGreaterThan(coasterTaste(COASTER_CROWDS.bold))
  expect(crowdOf(4.5)).toBe(LINE_CARD.between)
})
