/** R389, 332: what he did in the night for an animal is in the morning after, and is so a week later: whoever knows him, the one under the lamp, the small ones who stayed. Nothing says it. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard } from '../../contract/game.ts'
import type { PackId, Tick } from '../../contract/ids.ts'
import type { Journey } from '../../contract/journey.ts'
import { morningAfterBig } from '../areas/bigOne.ts'
import { playIsle } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { oneNight } from '../testing/oneNight.ts'
import { knowHim } from './gates.ts'
import { morningsOf } from './morning.ts'

it('whoever bit him and was let live knows him; whoever he shot does not', () => {
  const laid = oneNight('compact'), pens = pensOfPacks(laid.level), pack = laid.level.packs.find((p) => pens.get(p.id) != null && laid.breach.actors.filter((a) => a.pack === p.id).length > 1)!.id as PackId, pen = pens.get(pack)!
  const level = { ...laid.level, loved: laid.level.animals.map((a) => ({ pen: a.pen, species: a.species, name: 'Stab' })) }, its = laid.breach.actors.filter((a) => a.pack === pack)
  const bit = { tick: 90 as Tick, cause: { kind: 'scatter' }, takenBy: 'player', died: false, by: its[0]!.id } as unknown as BreachState['hits'][number]
  expect(knowHim(level, laid.breach)).toEqual([])
  expect(knowHim(level, { ...laid.breach, hits: [bit] })).toEqual([pen])
  expect(knowHim(level, { ...laid.breach, hits: [bit], actors: laid.breach.actors.map((a) => (a.pack === pack ? { ...a, mode: 'dead' as const } : a)) })).toEqual([])
  // One he stood by at its fence, which came to him.
  const home = level.animals.find((a) => a.pen !== pen)!.pen
  expect(knowHim(level, { ...laid.breach, homes: [{ pen: home, still: 8, does: 'quiet', since: 0 as Tick, came: 60 as Tick }] })).toEqual([home])
})

it('is on the island in the morning, and still there once it was kept and opened', () => {
  const { isle } = playIsle(5, landingZoo(5), 'sensible', 12), r = startIsle(isle), landing = areaOf(isle, 'landing')!, known = landing.site.pens[0]!.id
  r.cut = true
  const hatchery = areaOf(isle, 'hatchery')
  const journey = { past: [{ area: 'landing', broken: [], dead: [], fallen: [], knows: [known] }, ...(hatchery ? [{ area: 'hatchery', broken: [], dead: [], fallen: [] }] : [])], did: [{ area: 'landing', what: 'sling' }, ...(hatchery ? [{ area: 'hatchery', what: 'lamp' }] : [])] } as unknown as Journey
  const [first, ...others] = morningsOf(isle, journey, { ending: 'escape', there: [], hits: [], reloads: 0, fates: [] } as unknown as EndingCard)
  expect(morningAfterBig(r, first!.report, others)).toBe(true)
  for (const now of [r.isle, openIsle(encodeIsle({ run: r }, 0))!.run.isle]) {
    const a = areaOf(now, 'landing')!
    expect(a.site.pens.filter((p) => p.knows).map((p) => p.id)).toEqual([known])
    expect(a.small).toEqual(['sling'])
    if (hatchery) expect(areaOf(now, 'hatchery')!.brood!.lamp).toBeDefined()
  }
  expect(landing.small).toBeUndefined()
})
