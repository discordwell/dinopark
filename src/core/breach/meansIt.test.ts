/** 422 (playtest far-8, the last road): "it shoved me on seventeen times in thirty-five seconds ... it had taught me that it was harmless", and then it was gored. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { MEANS_IT } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, onToLeg } from '../journey/legs.ts'
import { pointAlong } from '../journey/roadLine.ts'

const isle = playIsle(3, landingZoo(3), 'sensible', 14, { desk: 'good' }).isle
/** The road to the town, with a triceratops of his on it that charges him where he stands on the open road, from fourteen metres; he is well and alone. */
const met = ((): BreachAct => {
  const j = { ...startJourney(isle), big: { species: 'triceratops' as const } }, first = layLeg(isle, j)
  for (let n = 1; n < 12; n += 2) {
    const act = onToLeg(isle, first, n)
    if (act.level.road?.town === undefined) continue
    const { level, breach: b } = act, line = level.road!.lines[0]!, { at, along } = pointAlong(line, 120), from = add(at, scale(along, 14)), tick = (90 * TICK_HZ) as Tick
    return { ...act, breach: { ...b, tick, withYou: [], opening: null, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(level, at), yaw: Math.atan2(-along.x, -along.z), underground: null, inside: null },
      headline: { ...b.headline, phase: 'striking', at: from, feet: groundAt(level, from), facing: Math.atan2(along.x, along.z), unseenFor: 0, hits: 0, hunt: { ...b.headline.hunt!, leg: 'comes' } } } }
  }
  throw new Error('no road goes to the town')
})()

interface Told { readonly shoves: number; readonly bites: number; readonly seconds: number | null; readonly toWarning: number | null; readonly warned: number | null }
function runs(how: (a: BreachAct, t: number) => Partial<FirstPersonInput>): Told {
  let act = met, shoves = 0, bites = 0, over: number | null = null, reared: number | null = null, bit: number | null = null
  for (let t = 0; t < 45 * TICK_HZ; t++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, ...how(act, t) })
    if (!r.ok || r.state.act !== 'breach') break
    act = r.state
    for (const e of r.events as readonly GameEvent[]) { if (e.kind === 'shouldered') shoves++; if (e.kind === 'hurt') { bites++; bit ??= t } }
    if (act.breach.headline.means === true) reared ??= t
    if (over === null && act.breach.headline.phase !== 'striking') over = t / TICK_HZ
  }
  return { shoves, bites, seconds: over, toWarning: reared === null ? null : reared / TICK_HZ, warned: reared === null || bit === null ? null : (bit - reared) / TICK_HZ }
}
const awayFrom = (a: BreachAct): Partial<FirstPersonInput> => { const { at, yaw } = a.breach.player, h = a.breach.headline.at, turn = Math.atan2(h.x - at.x, h.z - at.z) - yaw; return { moveZ: 1, yawDelta: Math.max(-0.3, Math.min(0.3, Math.atan2(Math.sin(turn), Math.cos(turn)))) } }

describe('422: the big one that puts him aside', () => {
  it('is a triceratops on the road to the town', () => { expect(met.level.bigOne?.species).toBe('triceratops'); expect(distance(met.breach.headline.at, met.breach.player.at)).toBeCloseTo(14, 0); expect(forward(0).z).toBe(-1) })
  it.each([['stands', () => ({}), 1], ['walks away', awayFrom, 0], ['runs away', (a: BreachAct) => ({ ...awayFrom(a), sprint: true }), 0]] as const)('one who %s: shoved no more than so often, warned as no shove warns, and then it has whoever still stands there and nobody else', (_name, how, bites) => {
    const w = runs(how)
    expect(w.shoves).toBeLessThanOrEqual(MEANS_IT.shoves)
    expect(w.bites).toBe(bites)
    expect(w.seconds, 'it is over').not.toBeNull()
    expect(w.seconds!).toBeLessThan(25)
    if (w.warned !== null) expect(w.warned).toBeGreaterThanOrEqual(MEANS_IT.warns - 0.1)
  }, 60_000)
})
