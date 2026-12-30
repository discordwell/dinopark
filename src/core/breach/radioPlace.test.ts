/**
 * The exchange at the airfield's radio is the owner's own (R178), and on 2026-12-30 it could not be had on 4 landings of 400: a rock or a trunk of his land lay on the radio; nor on some zoos by themselves, where it stood in the dome of the
 * room he wakes in, or behind the town's shut gate. On one of those he woke inside that dome himself. `tools/play/radios.ts` asks it of hundreds; here of one night of each kind, found by what lies there.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { buildingDoor } from '../../level/geometry.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { partsOfGrowth } from '../frontback/growth.ts'
import { nightOf } from '../frontback/night.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { nodeCentre, netOf } from '../ground/ways.ts'
import { cellCentreWorld } from '../ids.ts'
import { cutJourney, layingOf } from '../journey/legs.ts'
import { playRunning } from '../running/play.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { firstWith } from '../testing/isleWith.ts'
import { withOneNight } from './oneNight.ts'
import { usableOf } from './usable.ts'
import { shutOff, walksOf } from './wayThrough.ts'

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
/** Where the radio stood till then: two metres past the step's middle, whatever was there. */
const blindly = ({ level: l }: Pick<BreachAct, 'level'>): Vec2 => { const [pad, step] = [l.strongpoint, l.strongpointStep].map((c) => cellCentreWorld(c, l.cellWorldMetres)) as [Vec2, Vec2]; return add(step, scale(forward(yawTo(step, pad)), -MAP_LIE.radioOutMetres)) }

/** The night with paper and pistol in his hands and nothing else alive. */
function armed(laid: BreachAct): BreachAct {
  let act = laid
  for (let t = 0; t < 120 * 30 && (act.breach.opening !== null || act.breach.map === null || act.breach.mapNight!.armedAt === undefined); t++) { const n = advanceBreach(act, nextOpeningInput(act)); if (!n.ok || n.state.act !== 'breach') throw new Error('over'); act = n.state }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...act.breach.headline, phase: 'away' } } }
}

/** What of a night is amiss: ground that holds him, places he is sent to and does not come to, and the radio, if his hand does not press it. */
function amiss(laid: BreachAct): readonly string[] {
  const { level } = laid, radio = level.way!.airfield.radio, shut = shutOff(level), net = netOf(level), { seen } = walksOf(level), out = [...shut.held.map((h) => `holds him: ${h.square.toFixed(1)} m2 at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)}`), ...shut.lost.map((g) => `not come to: ${g.name}`)]
  if (out.length > 0) return out
  const act = armed(laid)
  for (let n = 0; n < seen.length; n++) {
    const at = nodeCentre(net, n)
    if (seen[n] !== 1 || distance(at, radio) > 1.7 || distance(at, radio) < 1.1) continue
    let now: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: at.x, z: at.z }, feet: groundAt(level, at), yaw: yawTo(at, radio), pitch: 0, underground: null, inside: null, stance: 'walk' } } }
    if (usableOf(level, now.breach)?.kind !== 'radio') continue
    for (const use of [false, true]) { const r = advanceBreach(now, { ...IDLE_INPUT, use }); if (!r.ok || r.state.act !== 'breach') return ['over']; if (r.events.some((e) => e.kind === 'radio' && e.at === radio)) return []; now = r.state }
  }
  return ['the radio is not pressed']
}

const zoo = (seed: number, player: 'careful' | 'optimiser', lines: boolean): BreachAct => nightOf(playRunning(seed, player, { days: 9, leaves: true, ...(lines ? { lines: 'good' as const, answers: 'closed' as const } : {}) }).run.park, seed as Seed).act
const laidOn = (cut: BreachAct): BreachAct => withOneNight(atTheDoor(cut))

it('a zoo whose airfield has its step under the dome of the room he wakes in', () => {
  const cut = firstWith(263, (n) => { const act = zoo(n, 'optimiser', true), dome = act.level.geometry.colliders.find((c) => c.id === 'bunker:dome')!; return signedDistance(dome.shape, blindly(act)).distance < 0 ? act : null })
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

it('one whose airfield has its step on the town’s own gate', () => {
  const cut = firstWith(130, (n) => { const act = zoo(n, 'optimiser', false); return act.level.strongpointStep === buildingDoor(act.park, 'visitorCenter', act.park.visitorCenter).outside ? act : null })
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

it('one whose night had to supply a hut near the room he wakes in: the dome of that is behind his door, and no hut in it', () => {
  const cut = firstWith(70, (n) => { const act = zoo(n, 'careful', true), { level, park } = act; return level.stations.some((s) => !park.stations.includes(s.cell) && distance(cellCentreWorld(s.cell, level.cellWorldMetres), cellCentreWorld(level.bunker, level.cellWorldMetres)) < 60) ? act : null })
  const dome = cut.level.geometry.colliders.find((c) => c.id === 'bunker:dome')!.shape as { readonly center: Vec2 }, { door, outward } = cut.level.opening, d = sub(dome.center, door), f = forward(outward)
  expect(d.x * f.x + d.z * f.z, 'metres before his door').toBeLessThan(-20)
  expect(Math.abs(d.x * f.z - d.z * f.x), 'metres off its line').toBeLessThan(1)
  for (const s of cut.level.stations) expect(distance(cellCentreWorld(s.cell, cut.level.cellWorldMetres), dome.center), `hut ${s.cell} from the middle of the dome`).toBeGreaterThan(12)
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

it('the landing of an island where a rock or a trunk of his land lies where it stood', () => {
  const act = firstWith(32, (n) => {
    const zoo = landingZoo(n), { isle } = playIsle(n, { ...zoo, cashM: zoo.cashM * 1.3 }, 'zoos', 6, { desk: 'good' }), cut = cutJourney(isle)
    if (cut === null || !(cut.act.park.laid?.growth ?? []).flatMap(partsOfGrowth).some((p) => p.kind === 'rock' && distance(p, blindly(cut.act)) < p.radius)) return null
    return { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  })
  // By the step still, and not on the other side of the field.
  expect(distance(act.level.way!.airfield.radio, blindly(act))).toBeLessThan(16)
  expect(amiss(act)).toEqual([])
}, 600_000)
