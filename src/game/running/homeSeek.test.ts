/** 2026-12-29: a coaster laid piece by piece came to a point from which no way home was left; the hand lit rings on, and said so only as he pressed "Finish the track". */
import { expect, it } from 'vitest'
import { homeward, wayHome } from '../../core/frontback/coasterWay.ts'
import { stationSpots } from '../../core/frontback/lineAct.ts'
import type { CoasterStation, TrackNode } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { playRunning } from '../../core/running/play.ts'
import { NO_COASTER, groundOf, halfOf, nextFor, type CoasterHold } from '../../core/view/coasterView.ts'
import { createHomeSeek } from './homeSeek.ts'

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
      for (let n = 0; is === null && n < 400; n++) { said.frames++; is = seek.look(on.park, half, add) }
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
