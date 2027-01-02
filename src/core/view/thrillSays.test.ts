/** What a ride's Thrill is made of, and whom it pleases, is said truly (day-1, 2026-12-23: "What Thrill is made of is not said", and a second line drawn into the gap between families and the bold). */
import { expect, it } from 'vitest'
import { COASTER_CROWDS } from '../data/coaster.ts'
import { RIDE_CROWDS } from '../data/gondola.ts'
import { coasterTaste } from '../frontback/coasterRead.ts'
import { readLine, tasteOf } from '../frontback/line.ts'
import { playRunning } from '../running/play.ts'
import { untilSeen } from '../testing/isleWith.ts'
import { lineSays, readDrawn, thrillMade } from './lineView.ts'
import { act } from '../frontback/actions.ts'
import { readCoaster } from '../frontback/coasterRead.ts'
import { coasterDoes, lifted, liftedTo } from './coasterView.ts'
import { COASTER_CARD } from './coasterWords.ts'
import { LINE_CARD } from './lineWords.ts'

it('names each thing that adds to a line’s Thrill with what it adds, and they come to the number on the card', () => {
  let read = 0
  untilSeen(2, (seed) => {
    const { run } = playRunning(seed, 'optimiser', { lines: 'good' })
    for (const line of run.park.lines ?? []) {
      const r = readLine(run.park, line), says = thrillMade(run.park, r, line.cabin)
      expect([...says.matchAll(/(?:Base Thrill |\+)(\d+\.\d)(?:, (\d+) times)?/g)].reduce((n, m) => n + Number(m[1]) * Number(m[2] ?? 1), 0)).toBeCloseTo(r.thrill, 1)
      expect(says).not.toMatch(/undefined|NaN/)
      read++
    }
  }, () => read > 1, 'two gondolas')
}, 240_000)

it('says beside the hand what the next post brings the riders to scream at, as it is drawn', () => {
  let said = 0
  untilSeen(2, (seed) => {
    const { run } = playRunning(seed, 'optimiser', { lines: 'good' })
    for (const { posts } of run.park.lines ?? []) for (let k = 1; k < posts.length; k++) {
      const before = readDrawn(run.park, posts.slice(0, k), false), after = readDrawn(run.park, posts.slice(0, k + 1), false)!
      const more = after.thrills.some((t) => t.why !== 'cabin' && t.at > (before?.long ?? 0) + 1e-6)
      const rows = lineSays(run.park, { posts: posts.slice(0, k), next: 'low' }, { add: [posts[k]!], closes: null, fault: null, station: false }, after, before, { guests: 0, loses: [] }, 100)
      expect(rows.some((r) => /Thrill \+\d/.test(r.text))).toBe(more)
      if (more) said++
    }
  }, () => said > 1, 'two posts of a gondola that bring its riders something to scream at')
}, 240_000)

it('says on which side of the gap more would ride, and they would', () => {
  const { families, bold } = RIDE_CROWDS, gap = Math.min(...Array.from({ length: 10 }, (_, i) => tasteOf(families + ((bold - families) * i) / 9)))
  expect(tasteOf(families)).toBeGreaterThan(gap * 1.5)
  expect(tasteOf(bold)).toBeGreaterThan(gap)
  // A coaster's gap is no gap: families leave as the bold come, and the card says only that.
  expect(coasterTaste(COASTER_CROWDS.families)).toBeGreaterThan(coasterTaste(COASTER_CROWDS.bold))
  // Both limits are said, of any Thrill: under the lower one the card had said that it was too tame, and not for what.
  for (const [says, of] of [[LINE_CARD.crowd, RIDE_CROWDS], [COASTER_CARD.crowd, COASTER_CROWDS]] as const) { expect(says).toContain(`under ${of.families}`); expect(says).toContain(`over ${of.bold}`) }
})

// A newcomer of 2027-01-01 took his from Thrill 3.8 to 6.1 for $26M and had 171 guests, then 196, then 155: longer and higher it goes fewer times a month, and more want to ride than it has seats.
it('says before it is paid that a higher piece brings fewer guests, and of a ride that it has no seat free', () => {
  const has = { more: 0, fewer: 0, full: 0 }
  untilSeen(3, (seed) => {
    const { run } = playRunning(seed, 'careful', { days: 10, coasters: 'good', answers: 'closed', post: 'opens' })
    let park = { ...run.park, cashM: 1e5 }
    if (!park.coasters?.length) return
    for (let n = 0; n < 5; n++) {
      const c = park.coasters![0]!, now = readCoaster(park, c)!
      if (now.full) has.full++
      // The piece that adds most Thrill, as he looked for it.
      const top = c.track.flatMap((_, i) => { const to = lifted(park, c, i, 1); return to.track ? [{ i, r: readCoaster(park, { ...c, track: to.track })! }] : [] }).sort((a, b) => b.r.thrill - a.r.thrill)[0]
      // As high as it goes, or as adds any.
      if (!top || top.r.thrill < now.thrill) return
      const lay = liftedTo(c, top.i, 1)!, said = coasterDoes(park, lay).guests, out = act(park, lay)
      if (!out.ok) throw new Error(JSON.stringify(out.refusal))
      park = { ...out.park, cashM: 1e5 }
      const is = readCoaster(park, park.coasters![0]!)!
      // Two guests, or an eighth of what it is: on zoo 7 it said -47, and they were 52 fewer.
      expect(Math.abs(said - (is.guests - now.guests))).toBeLessThanOrEqual(Math.max(2, Math.abs(is.guests - now.guests) / 8))
      if (said < 0) has.fewer++; else has.more++
    }
  }, () => has.more > 0 && has.fewer > 0 && has.full > 0, 'a coaster that more ride as it goes higher, one that fewer do, and one with no seat free')
}, 240_000)
