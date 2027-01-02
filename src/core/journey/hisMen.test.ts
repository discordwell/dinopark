/** His men in the night across the island as it is laid, and none put in by hand: who is with him from the guard post on, whom the card calls alive, and what a night from before has of them. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { firstOf, type Isle } from '../areas/state.ts'
import { endingCard } from '../breach/ending.ts'
import { manNear } from '../breach/hits.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { act as does } from '../frontback/actions.ts'
import { buildingsOf, H, TURNS, W } from '../frontback/park.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { atTheDoor } from '../testing/cut.ts'
import { isleWith } from '../testing/isleWith.ts'
import { cutJourney, layingOf, onToLeg } from './legs.ts'

const stationsOn = (i: Isle): number => buildingsOf(firstOf(i, 'landing')!.site, 'station').length
/** The same island with a guards' station on its landing, by the game's own rules. */
function withStation(isle: Isle): Isle {
  const [land, ...rest] = isle.areas
  for (let corner = 0; corner < W * H; corner++) for (const turn of TURNS) {
    const built = does({ ...land!.site, cashM: 1e5 }, { type: 'building', kind: 'station', corner, turn })
    if (built.ok) return { ...isle, areas: [{ ...land!, site: { ...built.park, cashM: land!.site.cashM } }, ...rest] }
  }
  throw new Error(`no station stands on the landing of island ${isle.seed}`)
}
/** The night from the tunnel's door until the guard post is behind him. */
function begun(isle: Isle): BreachAct {
  const cut = cutJourney(isle)!
  let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  for (let i = 0; i < 90 * TICK_HZ && act.breach.opening !== null; i++) {
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the opening left the night')
    act = r.state
  }
  expect(act.breach.opening).toBeNull()
  return act
}
const livesOf = ({ level: { detail }, park }: BreachAct): number[] => park.detail.map((m) => m.id as number).filter((m) => !detail.culled.some((c) => c === m) && !detail.injured.some((c) => c === m))

// Newcomers B, C and D, 2027-01-02: nobody under the town's lamp, and four seconds later the card said that four of his men were alive. They came into the night out of a guards' station on the landing alone, and
// since 2026-12-27 none stands there that he did not build.
describe('his men', () => {
  const bare = isleWith((i) => i.areas.length >= 3 && stationsOn(i) === 0)

  it('are with him from the guard post on, whether or not he built a station on his landing, and the night stands none for them', () => {
    for (const [isle, huts] of [[bare, 0], [withStation(bare), 1]] as const) {
      const act = begun(isle)
      expect(act.level.stations.length).toBe(huts)
      expect([...act.breach.withYou].sort()).toEqual(livesOf(act))
      expect(act.breach.withYou.length).toBeGreaterThanOrEqual(3)
      expect(act.level.rollCall.filter((l) => l.endsWith(', with you.')).length).toBe(act.breach.withYou.length)
      // R413: and from there they know their own animals by night.
      expect([act.breach.theirs?.said, act.level.kept?.length! > 0]).toEqual([[], true])
      // R372: one of them is near, on the landing and in the next area; on the road between nobody is.
      const [road, area] = [onToLeg(isle, act, 1), onToLeg(isle, act, 2)]
      expect([manNear(act.level, act.breach), manNear(road.level, road.breach), manNear(area.level, area.breach)].map((m) => m !== undefined)).toEqual([true, false, true])
    }
  }, 180_000)

  it('stand in the town as the card names them: whoever it calls alive is there, and nobody else', () => {
    let act = onToLeg(bare, begun(bare), 1)
    for (let n = 0; n < 12 && act.level.road?.town === undefined; n++) act = onToLeg(bare, act, 1)
    for (const fell of [[], act.breach.withYou.slice(0, 2)]) {
      const b = act.breach, { fates, there } = endingCard({ ...act, breach: { ...b, withYou: b.withYou.filter((m) => !fell.includes(m)), dead: fell, ending: { kind: 'escape', tick: b.tick as Tick } as never } })
      expect(there!.length).toBe(livesOf(act).length - fell.length)
      expect(fates.filter((f) => f.fate === 'survived').map((f) => f.member)).toEqual(there)
    }
  }, 180_000)

  it('are back in a night that was begun without them, but for who has fallen in it', () => {
    const act = begun(bare), { breach: b } = act, fell = b.withYou[1]!, none = { withYou: [], dead: [fell] }
    const was = encodeNight({ ...act, breach: { ...b, ...none, save: { ...b.save, snapshot: { ...b.save.snapshot, ...none } } } }, 0), opened = openNight(was, act)!
    expect([...opened.breach.withYou].sort()).toEqual(livesOf(act).filter((m) => m !== fell))
    expect([...opened.breach.save.snapshot.withYou].sort()).toEqual(livesOf(act).filter((m) => m !== fell))
  }, 120_000)
})
