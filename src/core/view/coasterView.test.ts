import { describe, expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { drawingsLeft, setDown, stood } from '../frontback/coasterAct.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { comesHome, homeward, wayHome, wholeOf } from '../frontback/coasterWay.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { xOf, yOf, type CoasterStation, type TrackNode } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { playRunning } from '../running/play.ts'
import { NO_COASTER, aimCoaster, coasterSays, coasterSentence, groundOf, litForCoaster, type CoasterHold } from './coasterView.ts'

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

/** day-1, step 719: "Nothing spoils it" stood under a strip with the keepers' lane crossed out on it, for a dull stretch was worse. */
it('names the works its riders look at, though a dull stretch be worse', () => {
  const { park } = playRunning(5, 'careful', { days: 9, coasters: 'good', leaves: true }).run, [r] = [...readCoasters(park).values()]
  expect(r!.worst!.mark).toBe('dull')
  expect(r!.marks.some((m) => m.mark === 'works')).toBe(true)
  expect(coasterSentence(park, r!)).toContain('in plain sight')
}, 120_000)

/** day-2, 2026-12-24: his own coaster set down on the island, joined up as the button offered, read "$12.9M in all, +0 guests" wherever he tried it: the track offered was one the click refuses. */
it('offers no way home that cannot be built', () => {
  const { park: zoo } = playRunning(5, 'careful', { days: 9, coasters: 'good', leaves: true }).run, [drawing] = drawingsLeft(zoo), park = { ...zoo, cashM: 1000, coasters: [], drawings: [drawing!] }, rng = createRng(7), spots = stationSpots(park)
  let joined = 0
  for (let k = 0; k < 160; k++) {
    const { post } = spots[rng.int(spots.length)]!, station = { corner: post.corner, turn: post.turn, door: post.door, flip: rng.next() < 0.5 }, on = stood(park, station)
    if ('code' in on) continue
    const { before, after, wrong } = setDown(park, drawing!, station), half = { station, before, after, of: on.id }, way = wrong.length ? homeward(on.park, half) : null
    if (!way) continue
    const now = { ...half, before: way.before, after: way.after }, out = act(park, { type: 'coaster', do: 'lay', id: null, station, track: wholeOf(now, wayHome(on.park, now)!)!, paper: drawing!.id })
    expect(out.ok ? 'built' : out.refusal, `spot ${k}`).toBe('built')
    joined++
  }
  expect(joined).toBeGreaterThan(10)
}, 120_000)
