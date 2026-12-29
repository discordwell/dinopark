/** The pages of the watch's log over a whole night (R339): none lies in two huts, whatever the areas and the roads ("the cold went out of it", playtest far-2, 750). */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { STATION_ROOM } from '../data/look.ts'
import { cellCentreWorld } from '../ids.ts'
import { breachView } from '../view/firstPersonView.ts'
import { goalsOf } from './areas.ts'
import { cutJourney, layLeg, legAfter } from './legs.ts'

/** The pages in the huts of a leg, each hut looked at from its door. */
const pagesOf = (act: BreachAct): number[] => {
  const at = act.level.stations[0] === undefined ? null : cellCentreWorld(act.level.stations[0].cell, act.level.cellWorldMetres)
  if (at === null) return []
  const { entities } = breachView({ ...act, breach: { ...act.breach, opening: null } }, [])
  return entities.filter((e) => e.asset === 'station.security').map((e) => Math.floor((e.variant ?? 0) / STATION_ROOM.log)).filter((k) => k >= 1 && k <= STATION_ROOM.logs)
}

it('lays no page of the watch’s log twice in a night, and one or two in every area and on every road with a hut, or, in a night of more than four areas, in one of so many', () => {
  const isle = playIsle(2, landingZoo(2), 'sensible', 9, { desk: 'good' }).isle
  const met: number[] = []
  let bare = 0
  for (let j = cutJourney(isle)!.act.journey!; ; ) {
    const act = layLeg(isle, j), pages = pagesOf(act)
    if (act.level.stations.some((s) => s.dark !== true)) {
      bare = pages.length > 0 ? 0 : bare + 1
      expect(bare, `${j.leg.kind} ${j.seen.length}: legs with a hut and no page, one after another`).toBeLessThanOrEqual(j.areas.length <= 4 ? 0 : Math.ceil(j.areas.length / 4))
    }
    met.push(...pages)
    // Four rounds in two areas was too few (the same player, 31): two huts he goes by hold six at the least.
    if (act.level.byRoad === true) expect(act.level.stations.filter((s) => s.rounds >= 3 && s.dark !== true).length, `huts with rounds, area ${j.seen.length}`).toBeGreaterThanOrEqual(Math.min(3, act.level.stations.length))
    if (j.leg.kind === 'area') j = legAfter(isle, { ...j, done: [...j.done, j.leg.area] }, 'road')
    else { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) }
  }
  // As many as he built huts for; an area where he built none has none (2026-12-27).
  expect(met.length).toBeGreaterThan(2)
  expect(new Set(met).size, 'each of them once').toBe(met.length)
}, 240_000)
