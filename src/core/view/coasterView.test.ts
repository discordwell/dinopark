import { describe, expect, it } from 'vitest'
import { readCoasters } from '../frontback/coasterRead.ts'
import { comesHome } from '../frontback/coasterWay.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { xOf, yOf, type CoasterStation, type TrackNode } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { playRunning } from '../running/play.ts'
import { NO_COASTER, aimCoaster, coasterSays, coasterSentence, groundOf, litForCoaster, type CoasterHold } from './coasterView.ts'
import { COASTER_SAYS } from './coasterWords.ts'

const middle = (n: Pick<TrackNode, 'cell'>): { x: number; y: number } => ({ x: xOf(n.cell) + 0.5, y: yOf(n.cell) + 0.5 })

/** The first fresh player of the coaster stood twice before "No piece fits from here", at every height, for forty steps, and was not told why (docs/play/coaster-1). */
describe('laying a coaster never ends in a silence', () => {
  it('whoever clicks rings always has a ring to click, and a place where nothing could follow says why', () => {
    const park = { ...playRunning(5, 'careful', { days: 8, leaves: true }).run.park, cashM: 1000 }, rng = createRng(3)
    const stations = stationSpots(park).flatMap((s): CoasterStation[] => (s.post.what === 'station' && s.wayM < 0.5 ? [{ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: rng.next() < 0.5 }] : [])).filter((s) => comesHome(park, s))
    let ends = 0
    for (let k = 0; k < 25; k++) {
      let hold: CoasterHold = { ...NO_COASTER, station: stations[rng.int(stations.length)]!, wish: 2 + rng.int(6) }
      for (let i = 0; i < 10; i++) {
        const on = groundOf(park, hold)!, lit = litForCoaster(park, hold)
        expect(lit.length, `track ${k}, piece ${i}`).toBeGreaterThan(0)
        const aim = aimCoaster(park, hold, middle({ cell: lit[rng.int(lit.length)]! }))!
        if (aim.fault) {
          // Two pieces may end in one square, one of them for good.
          ends++
          expect(coasterSays(park, hold, aim, on, null, null, { guests: 0, loses: [] }, 1000)[0]!.text).toMatch(/follow/)
          break
        }
        if (aim.closes) break
        hold = { ...hold, before: [...(aim.back?.before ?? hold.before), ...aim.add], wish: 1 + rng.int(9) }
      }
    }
    expect(ends).toBeLessThan(5)
  }, 60_000)
})

/** day-1, step 719: "Nothing spoils it" stood under a strip with the keepers' lane crossed out on it. */
it('says "Nothing spoils it" of no coaster whose riders look at works', () => {
  let works = 0
  for (const seed of [3, 5, 6]) {
    const { run } = playRunning(seed, 'careful', { days: 12, coasters: 'good', leaves: true }), { park } = run
    for (const r of readCoasters(park).values()) {
      if (!r.marks.some((m) => m.mark === 'works') || !r.top) continue
      works++
      expect(coasterSentence(park, r)).not.toContain(COASTER_SAYS.clean)
    }
  }
  expect(works).toBeGreaterThan(0)
}, 60_000)
