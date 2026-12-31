/**
 * R182 (2), "vague, never wrong", on the nights that are laid now: every zone of a scripted island, come into as he comes into it, its map read every second (vagueNeverWrong.ts), and what is printed on it held against the ground.
 * Till 2026-12-31 this was asked of 60 parks of the first builder's rules on a night with sensors, which no page lays any more: it was red over their jobs, and said nothing of the halls that are ringed today.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { PaperPen } from '../../contract/paper.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, stepInto } from '../journey/legs.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { firstWith } from './isleWith.ts'
import { readTheNight, type Lies } from './vagueNeverWrong.ts'

/** The landing's night with the map and the pistol in his hands. */
function armed(landing: BreachAct): BreachAct {
  let act = landing
  for (let t = 0; act.breach.opening !== null || act.breach.mapNight?.armedAt === undefined; t++) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (t > 120 * 30 || !next.ok || next.state.act !== 'breach') throw new Error('he never had his map')
    act = next.state
  }
  return act
}
interface Night { readonly name: string; readonly act: BreachAct }
let nights: readonly Night[] = []
/** Of the first island with a hall under four zones at the least. */
beforeAll(() => {
  nights = firstWith(5, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }), j = startJourney(isle)
    if (j.areas.length < 5) return null
    const landing = layLeg(isle, { ...j, seen: ['landing'], done: [], leg: { kind: 'area', area: 'landing' } }), from = armed(landing)
    const all = j.areas.slice(1).map((area, k): Night => ({ name: `${n} ${area}`, act: stepInto({ ...from, journey: { ...j, done: j.areas.slice(0, k + 1) } }, layLeg(isle, { ...j, seen: j.areas.slice(0, k + 2), done: j.areas.slice(0, k + 1), leg: { kind: 'area', area } })) }))
    return all.filter(({ act }) => (act.level.rooms?.length ?? 0) > 0).length > 3 ? [{ name: `${n} landing`, act: landing }, ...all] : null
  })
}, 600_000)

describe('his map in the zones of an island', () => {
  it('rings what it rings where that is, and never moves it; he is always inside his own circle', () => {
    const read = nights.map(({ name, act }): Lies & { readonly name: string } => ({ name, ...readTheNight({ name, act, today: act }, 30, false) }))
    expect(read.flatMap(({ name, lies }) => lies.map((l) => `${name}: ${l}`))).toEqual([])
    expect(read.filter((r) => r.rings > 0 && r.seconds > 20).length, 'zones with a ring').toBeGreaterThan(3)
  }, 300_000)

  it('has every gate and every round door where the night has it, in the fence of its pen', () => {
    let gates = 0, doors = 0
    for (const { name, act: { level } } of nights) {
      const { pens } = level.paper!, m = level.cellWorldMetres, inIt = (p: PaperPen, at: Vec2, by: number, out: Vec2): boolean => p.cells.some((c) => { const [x, z] = [at.x + out.x * by, at.z + out.z * by]; return x > c.x && x < c.x + m && z > c.z && z < c.z + m })
      for (const p of pens) for (const g of p.gates) { gates++; expect([inIt(p, g.at, -2, g.out), inIt(p, g.at, 2, g.out)], `${name}: a gate of ${p.name}`).toEqual([true, false]) }
      const printed = pens.filter((p) => p.kind === 'pen').flatMap((p) => p.gates)
      for (const q of level.way!.named.filter((x) => x.kind === 'penGate')) expect(printed.some((g) => distance(g.at, q.at) < 0.01), `${name}: the gate at ${q.at.x},${q.at.z}`).toBe(true)
      const its = (level.rooms ?? []).flatMap((r) => r.pens).filter((h) => h.comesUp === true)
      expect(pens.filter((p) => p.hatch !== null).map((p) => [p.id, p.hatch]), name).toEqual(expect.arrayContaining(its.map((h) => [h.pen, h.gate.at])))
      expect(pens.filter((p) => p.hatch !== null).length, name).toBe(its.length)
      doors += its.length
    }
    expect(gates).toBeGreaterThan(15)
    expect(doors).toBeGreaterThan(8)
  })
})
