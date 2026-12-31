/** 2026-12-29: a coaster laid piece by piece came to a point from which no way home was left; the hand lit rings on, and said so only as he pressed "Finish the track". */
import { expect, it } from 'vitest'
import { comesHome, homeward, wayHome } from '../../core/frontback/coasterWay.ts'
import { stationSpots } from '../../core/frontback/lineAct.ts'
import type { CoasterStation, TrackNode } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { playRunning } from '../../core/running/play.ts'
import { NO_COASTER, groundOf, halfOf, nextFor, type CoasterHold } from '../../core/view/coasterView.ts'
import type { HandRow } from '../../core/view/lineView.ts'
import { CANNOT_FINISH, NO_WHY } from '../../core/view/refusals.ts'
import { twoRows } from '../../core/view/twoRows.ts'
import { createHomeSeek, saysLost } from './homeSeek.ts'

/** 2026-12-30, seen on the page: with "Right click: undo." the sentence was too long to stand behind the height of the track, and was left out. */
it('has a place in the two rows beside the pointer, whatever else is said there', () => {
  const rows: readonly HandRow[] = [{ icon: null, text: '24 m high, 20 km/h', bad: false }, { icon: 'money', text: '$18.9M, not paid yet', bad: false }, { icon: null, text: 'Barney may escape sooner', bad: true }, { icon: 'paw', text: 'Ruby +12 guests', bad: false }]
  const shown = (comes: boolean | null, next: boolean | null): string[] => twoRows(saysLost(rows, comes, next)).rows.flat().map((l) => l.text)
  expect(shown(false, null)).toContain(NO_WHY.finish)
  expect(shown(false, false)).not.toContain(CANNOT_FINISH)
  expect(shown(true, false)).toContain(CANNOT_FINISH)
  for (const [comes, next] of [[true, true], [true, null], [null, null]] as const) expect(saysLost(rows, comes, next)).toEqual(rows)
  // The price stands as ever; the height does too, but for a second warning, which comes before it.
  expect(shown(false, null)).toEqual(expect.arrayContaining(['$18.9M, not paid yet', 'Barney may escape sooner']))
  expect(twoRows(saysLost(rows.filter((r) => !r.bad), false, null)).rows.flat().map((l) => l.text)).toContain('24 m high, 20 km/h')
})

it('knows of every piece whether the track comes home from it, as "Finish the track" does, a frame at a time', () => {
  const park = { ...playRunning(5, 'careful', { days: 8, leaves: true, answers: 'closed' }).run.park, cashM: 1000 }, rng = createRng(11)
  const stations = stationSpots(park).flatMap((s): CoasterStation[] => (s.post.what === 'station' ? [{ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: rng.next() < 0.5 }] : []))
  // By a clock that lets one search into each frame.
  let t = 0
  const seek = createHomeSeek(() => (t += 10)), said = { home: 0, lost: 0, frames: 0 }
  for (let k = 0; k < 14; k++) {
    let hold: CoasterHold = { ...NO_COASTER, station: stations[rng.int(stations.length)]! }
    for (let i = 0; i < 9; i++) {
      const on = groundOf(park, hold)
      if (!on) break
      const half = halfOf(hold, on), live = nextFor(hold, on).live.filter((n) => !n.closes)
      if (!live.length) break
      const add: readonly TrackNode[] = [live[rng.int(live.length)]!.to]
      let is = seek.look(on.park, half, add)
      for (let n = 0; is === null && n < 4000; n++) { said.frames++; is = seek.look(on.park, half, add) }
      const all = { ...half, before: [...half.before, ...add] }
      expect(is, `track ${k}, piece ${i}`).toBe(wayHome(on.park, all) !== null)
      // Known at once from then on, and of the piece laid as of the piece pointed at.
      hold = { ...hold, before: all.before }
      expect(seek.look(on.park, halfOf(hold, on), [])).toBe(is)
      if (is) said.home++
      else { said.lost++; expect(homeward(on.park, all)?.lost ?? 1).toBeGreaterThan(0); break }
    }
  }
  expect(Math.min(said.home, said.lost, said.frames), JSON.stringify(said)).toBeGreaterThan(2)
}, 240_000)

it('goes on where it was when another ring was asked about between, and keeps what it knows till the ground is another', () => {
  const park = { ...playRunning(5, 'careful', { days: 8, answers: 'closed' }).run.park, cashM: 1000 }
  const { on, half, rings } = stationSpots(park).flatMap(({ post }) => {
    if (post.what !== 'station') return []
    const hold: CoasterHold = { ...NO_COASTER, station: { corner: post.corner, turn: post.turn, door: post.door, flip: false } }, on = groundOf(park, hold)
    return on && comesHome(park, hold.station!) ? [{ on, half: halfOf(hold, on), rings: nextFor(hold, on).live.filter((n) => !n.closes).map((n) => n.to) }] : []
  }).find((s) => s.rings.length > 3)!
  let t = 0
  const alone = rings.map((n) => { const seek = createHomeSeek(() => (t += 10)); let frames = 1; while (seek.look(on.park, half, [n]) === null) frames++; return frames })
  // One after the other in turn takes no more frames than each by itself.
  const seek = createHomeSeek(() => (t += 10))
  let frames = 0
  for (let open = rings; open.length; ) open = open.filter((n) => { frames++; return seek.look(on.park, half, [n]) === null })
  expect(frames).toBe(alone.reduce((a, b) => a + b, 0))
  // Another day is the same ground; a square built on is not.
  const known = rings.map((n) => seek.knows(on.park, half, [n])), kind = on.park.kind.slice()
  expect(rings.map((n) => seek.look({ ...on.park, day: on.park.day + 1, kind }, half, [n]))).toEqual(known)
  const other = kind.slice()
  other[other.indexOf(0)] = 1
  expect(rings.map((n) => seek.knows({ ...on.park, kind: other }, half, [n]))).toEqual(rings.map(() => null))
}, 60_000)
