/**
 * R445, "The map must match the park", and R452: what he built stands by night where it stood by day, and what the land had stands there too. Before (playtest day-6, 2026-12-27) his nights had 31 km of ways and
 * 43 guards' huts he had never built, while his riders' trail, his yards and his gardens' trees were not there.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { isleWith } from '../testing/isleWith.ts'
import { dayHouses } from './night.ts'
import { matchesOf, type Matched } from './matches.ts'
import { playIsle } from './play.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const laidOn = (isle: Isle, n: number): { readonly id: string; readonly all: readonly Matched[] } => {
  const j = startJourney(isle), id = j.areas[n]!, { level, park } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
  return { id, all: matchesOf(isle.areas.find((a) => a.id === id)!, { level, park }) }
}
/** What of his may give way to what is dug, bridged or run through there: the small things along a walk, a tree by a lane or under his rails. */
const SMALL = /^(prop\.|tree|walk lamp|clump)/

// Not from the seventh on: in its stables a lane of one square, from a house's door to a crossing, is not laid by night (204,420; the same on 303 with a smaller purse, home/answers, 2026-12-29).
describe('an area by night is the area he built', () => {
  const isle = isleWith((i) => { const j = startJourney(i); return j.areas.length >= 3 && i.areas.some((a) => (a.ride?.length ?? 0) > 4) && i.areas.some((a) => dayHouses(a).filter((h) => h.what === 'yard').length > 1) }, 14, 8)
  const j = startJourney(isle), trail = j.areas.findIndex((id) => (isle.areas.find((a) => a.id === id)!.ride?.length ?? 0) > 4)
  it.each([...new Set([0, 1, Math.max(2, trail)])])('leg %i', (n) => {
    const { id, all } = laidOn(isle, n), day = all.filter((m) => m.how !== 'added'), off = day.filter((m) => m.how !== 'same')
    expect(day.length, id).toBeGreaterThan(60)
    // Every house, pen, way, garden piece and ride of his stands where it stood.
    expect(off.filter((m) => !SMALL.test(m.kind)).map((m) => `${m.how} ${m.kind} ${Math.round(m.at.x)},${Math.round(m.at.z)}`), id).toEqual([])
    // Nothing is moved; and of the small things nine in ten are there.
    expect(off.filter((m) => m.how === 'moved'), id).toEqual([])
    const small = day.filter((m) => SMALL.test(m.kind))
    expect(small.filter((m) => m.how === 'same').length, id).toBeGreaterThan(small.length * 0.9)
    // And he has no way, hut, yard or hedge there that he never made.
    expect(all.filter((m) => m.how === 'added' && ((m.from === 'his' && m.kind !== 'walk lamp') || ['walk he never laid', 'pit', 'hedge', 'slip', 'chute', 'rail', 'crates', 'stack', 'skip', 'shed', 'tank', 'mark', 'slab', 'seat'].includes(m.kind))).map((m) => m.kind), id).toEqual([])
  })
})

// Until the horror level has the tunnels themselves they lie there as staff paths, wherever one finds a way (frontback/night.ts onGround, 2026-12-29).
it('an area with tunnels has their staff paths by night, and all else that he built', () => {
  const isle = playIsle(5, landingZoo(5), 'sensible', 12, { keepers: 'tunnel' }).isle, j = startJourney(isle)
  let below = 0
  for (const n of [0, 1]) {
    const { id, all } = laidOn(isle, n)
    below += isle.areas.find((a) => a.id === id)!.site.pens.filter((p) => p.tunnel).length
    expect(all.filter((m) => m.how !== 'added' && m.how !== 'same' && !SMALL.test(m.kind)).map((m) => `${m.how} ${m.kind} ${Math.round(m.at.x)},${Math.round(m.at.z)}`), id).toEqual([])
  }
  expect(j.areas.length).toBeGreaterThan(1)
  expect(below).toBeGreaterThan(2)
}, 240_000)

/**
 * 2026-12-29: by one player with one purse every way of his lay there; of 1332 zones of four players with 0.8, 1 and 1.3 times the money 72 lacked a square of his lanes and 28 squares of his walks (tools/areas/nightGround.ts counts them).
 * On each of these islands one zone had such squares: a yard's doorstep, a ring of walk round the nursery, a walk that stopped short of the gate that stands on it.
 */
describe('every square of his ways lies there by night, whoever built it and with however much money', () => {
  it.each([[4, 'sensible', 0.8, 14, 'safari1@0,1'], [31, 'hasty', 0.8, 22, 'hatchery1@1,6'], [32, 'squares', 0.8, 22, 'stables1@0,1'], [57, 'breeder', 1.3, 18, 'hatchery1@1,5']] as const)('island %i, %s with %f times the money', (seed, player, purse, days, lacked) => {
    const zoo = landingZoo(seed), isle = playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, days, { desk: 'good' }).isle, j = startJourney(isle), paved: string[] = []
    for (const [n, area] of j.areas.entries()) {
      const leg = (laidBy?: 2): BreachAct => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area, ...(laidBy === undefined ? {} : { laidBy }) } }), act = leg()
      const ways = matchesOf(isle.areas.find((a) => a.id === area)!, act).filter((m) => ['walk', 'lane', 'trail'].includes(m.kind))
      expect(ways.filter((m) => m.how !== 'same').map((m) => `${m.how} ${m.kind} ${m.at.x},${m.at.z}`), area).toEqual([])
      if (act.level.land!.ways.every((w) => w.rest !== true)) continue
      paved.push(area)
      // What was chosen for the night without them has its place with them: where one hides, what lies about, who is there and where the hunters stop on their rounds.
      const was = leg(2), chosen = ({ level, breach }: BreachAct): object => ({ stands: level.land!.stands, things: level.land!.things, loose: level.loose, who: breach.actors.map((a) => [a.kind, a.at]), rounds: level.prowl!.rounds.map((r) => [r.pack, r.habit, r.metres, [r.home, ...r.ring, ...r.places.map((p) => p.at)].map((p) => [p.x, p.z])]) })
      expect(chosen(act), area).toEqual(chosen(was))
    }
    expect(paved).toContain(lacked)
  }, 240_000)
})
