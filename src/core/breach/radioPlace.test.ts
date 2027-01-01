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
import { LOOKS } from '../data/growth.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { act } from '../frontback/actions.ts'
import { partsOfGrowth } from '../frontback/growth.ts'
import { nightOf } from '../frontback/night.ts'
import type { FbPark } from '../frontback/park.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { nodeCentre, netOf } from '../ground/ways.ts'
import { cellCentreWorld } from '../ids.ts'
import { cutJourney, layingOf } from '../journey/legs.ts'
import type { Laying } from '../../contract/journey.ts'
import { playRunning } from '../running/play.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { firstWith } from '../testing/isleWith.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint } from './opening.ts'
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

const played = (seed: number, player: 'careful' | 'optimiser', lines: boolean): FbPark => playRunning(seed, player, { days: 9, leaves: true, ...(lines ? { lines: 'good' as const, answers: 'closed' as const } : {}) }).run.park
const zoo = (seed: number, player: 'careful' | 'optimiser', lines: boolean): BreachAct => nightOf(played(seed, player, lines), seed as Seed).act
const laidOn = (cut: BreachAct): BreachAct => withOneNight(atTheDoor(cut))

it('a zoo whose airfield has its step under the dome of the room he wakes in', () => {
  const cut = firstWith(263, (n) => { const act = zoo(n, 'optimiser', true), dome = act.level.geometry.colliders.find((c) => c.id === 'bunker:dome')!; return signedDistance(dome.shape, blindly(act)).distance < 0 ? act : null }, 24, 'the step of its airfield under the dome of the room he wakes in')
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

it('one whose airfield has its step on the town’s own gate', () => {
  const cut = firstWith(130, (n) => { const act = zoo(n, 'optimiser', false); return act.level.strongpointStep === buildingDoor(act.park, 'visitorCenter', act.park.visitorCenter).outside ? act : null }, 24, 'the step of its airfield on the town’s own gate')
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

it('one whose night had to supply a hut near the room he wakes in: the dome of that is behind his door, and no hut in it', () => {
  // One zoo in 45 or fewer has such a hut (2026-12-31); with one of its pens sold, one in some twenty.
  const cut = firstWith(30, (n) => {
    const his = played(n, 'careful', true), less = his.pens.flatMap((p) => { const out = act(his, { type: 'sell', id: p.id }); return out.ok ? [out.park] : [] })
    for (const one of [his, ...less]) {
      const night = nightOf(one, n as Seed).act, { level, park } = night
      if (level.stations.some((s) => !park.stations.includes(s.cell) && distance(cellCentreWorld(s.cell, level.cellWorldMetres), cellCentreWorld(level.bunker, level.cellWorldMetres)) < 60)) return night
    }
    return null
  }, 48, 'a hut the night had to supply near the room he wakes in')
  const dome = { center: openingPoint(cut.level, { u: 0, v: OPENING_PLAN.tunnel.lengthMetres + OPENING_PLAN.domeRadiusMetres }) }, { door, outward } = cut.level.opening, d = sub(dome.center, door), f = forward(outward)
  expect(d.x * f.x + d.z * f.z, 'metres before his door').toBeLessThan(-20)
  expect(Math.abs(d.x * f.z - d.z * f.x), 'metres off its line').toBeLessThan(1)
  for (const s of cut.level.stations) expect(distance(cellCentreWorld(s.cell, cut.level.cellWorldMetres), dome.center), `hut ${s.cell} from the middle of the dome`).toBeGreaterThan(12)
  expect(amiss(laidOn(cut))).toEqual([])
}, 600_000)

/** The landing of an island, and how it is laid. */
type Landing = { readonly cut: NonNullable<ReturnType<typeof cutJourney>>; readonly how: Laying }
const landingWith = (from: number, has: (act: BreachAct) => boolean, most: number, what: string): Landing => firstWith(from, (n) => {
  const zoo = landingZoo(n), { isle } = playIsle(n, { ...zoo, cashM: zoo.cashM * 0.8 }, 'zoos', 6, { desk: 'good' }), cut = cutJourney(isle)
  return cut && (cut.act.park.laid?.growth.length ?? 0) > 0 && has(cut.act) ? { cut, how: layingOf(isle, cut.act.journey!) } : null
}, most, what)
let plain: Landing | undefined
const anIsland = (): Landing => (plain ??= landingWith(4, () => true, 24, 'a landing for the night'))
/** That landing with more growing on his land, as he could have found it: a rock lay on the radio on 4 landings of 400. Each belongs to a square that stays free beside the field and reaches over. */
function grown(look: number, at: readonly Vec2[]): Landing {
  const { cut, how } = anIsland(), { park, level } = cut.act, step = cellCentreWorld(level.strongpointStep, level.cellWorldMetres), has = park.laid!.growth, { cell } = has.reduce((a, b) => (distance(b.at, step) < distance(a.at, step) ? b : a))
  return { how, cut: { ...cut, act: { ...cut.act, park: { ...park, laid: { ...park.laid!, growth: [...has, ...at.map((a) => ({ cell, at: a, yaw: 0, look }))] } } } } }
}
const landing = ({ cut, how }: Landing, more: Partial<Laying> = {}): BreachAct => ({ ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: { ...how, ...more } }), journey: cut.act.journey! })

it('the landing of an island where a rock or a trunk of his land lies where it stood', () => {
  const act = landing(grown(LOOKS.rock[0]!, [blindly(anIsland().cut.act)]))
  expect(act.level.land!.stands.some((s) => s.kind === 'rock' && distance(s.at, blindly(act)) < s.radius), 'the rock lies there by night').toBe(true)
  // By the step still, and not on the other side of the field.
  expect(distance(act.level.way!.airfield.radio, blindly(act))).toBeLessThan(16)
  expect(amiss(act)).toEqual([])
}, 600_000)

/** From how many of seven places eight metres before it he sees it, on the side the step lies on from the pad, whence he comes: to either hand the wrecks stand. */
const seenFrom = ({ level }: BreachAct): number => {
  const { radio, at: pad } = level.way!.airfield, step = cellCentreWorld(level.strongpointStep, level.cellWorldMetres), out = Math.atan2(step.z - pad.z, step.x - pad.x)
  return [-45, -30, -15, 0, 15, 30, 45].map((a) => out + (a * Math.PI) / 180).filter((a) => openBetween(level, add(radio, { x: 8 * Math.cos(a), z: 8 * Math.sin(a) }), radio, 1)).length
}

// Decided 2026-12-30: he must see it. On 11 landings of 400 it stood in leaves higher than a man.
it('one where a thicket higher than a man stands on it: it stands beside the leaves, in sight; a night left there before has it where it was', () => {
  const leaves = landingWith(4, (one) => one.park.laid!.growth.flatMap(partsOfGrowth).some((p) => p.kind === 'thicket' && distance(p, blindly(one)) < p.radius - 1), 96, 'the step of its airfield in a thicket'), act = landing(leaves), before = landing(leaves, { laidBy: 6 })
  expect(before.level.way!.airfield.radio).toEqual(blindly(before))
  expect(seenFrom(before)).toBe(0)
  expect(seenFrom(act)).toBeGreaterThan(4)
  expect(distance(act.level.way!.airfield.radio, blindly(act))).toBeLessThan(12)
  // The thicket stands as by day.
  expect(act.level.land!.stands.filter((s) => s.kind === 'thicket').length).toBe(before.level.land!.stands.filter((s) => s.kind === 'thicket').length)
  expect(amiss(act)).toEqual([])
}, 600_000)

it('one where leaves stand all round the step: they give way to it', () => {
  const { level } = anIsland().cut.act, step = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
  const act = landing(grown(LOOKS.thicket[0]!, Array.from({ length: 81 }, (_, k) => add(step, { x: ((k % 9) - 4) * 8, z: (Math.floor(k / 9) - 4) * 8 })))), { airfield: { radio, bare } } = act.level.way!
  expect(bare).toBe(true)
  expect(act.level.land!.stands.filter((s) => s.kind === 'thicket' && distance(s.at, radio) < s.radius + 1)).toEqual([])
  expect(openBetween(act.level, step, radio, 1)).toBe(true)
  expect(amiss(act)).toEqual([])
}, 600_000)
