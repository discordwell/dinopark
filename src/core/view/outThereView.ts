/**
 * Unit `fp-view`. R446: the man who is eaten before the tunnel's door, as he sees and hears it (the rules: src/core/breach/outThere.ts; the numbers and the owner's ruling:
 * src/core/data/openingNight.ts). A guard beyond a walk lamp, his own lamp in his hand, his radio talking; he lifts it, calls, and comes to him; it has him on the way, lifts him,
 * and he is gone; it noses what he dropped, lifts its head, listens, and goes. His lamp lies there burning for the rest of the night. Pure: a frame is a function of the
 * breach's state.
 */
import { NIGHT_PRINT } from '../data/look.ts'
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import type { BreachState, OpeningState } from '../../contract/breach.ts'
import type { OpeningOut, OutNight } from '../../contract/openingNight.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { eaterAt, manAt, sinceHad, sinceOver, REACHES } from '../breach/outThere.ts'
import { EATS, OUT_THERE as O } from '../data/openingNight.ts'
import { SPECIES } from '../data/species.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, forward, lerp, right, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { lampBurns } from './landView.ts'
import { crownOf, headAt, mixed, plus, unit, v3 } from './headAt.ts'
import { SET } from './openingSet.ts'

const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const smooth = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const entity = (key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView => ({ key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more })
const facingOfYaw = (yaw: number): number => { const f = forward(yaw); return exact.atan2(f.x, f.z) }

/**
 * Its head, mark by mark, from the moment it has him: `ahead` of where its mouth is over him, metres, `up` over the ground, both of its own size; the way its nose points: ahead
 * and up, and round to its left; its mouth.
 */
interface Mark { readonly t: number; readonly ahead: number; readonly up: number; readonly nose: readonly [ahead: number, up: number, left: number]; readonly gape: number; /** It worries him: how hard. */ readonly shakes?: number }
const HEADS: Readonly<Record<'swallows' | 'carries', readonly Mark[]>> = {
  swallows: [
    { t: -0.42, ahead: -0.3, up: 3.1, nose: [0.9, -0.42, 0], gape: 0.9 },
    { t: 0, ahead: 0, up: 1.1, nose: [0.7, -0.72, 0], gape: 0.95 },
    { t: 0.14, ahead: 0, up: 1.05, nose: [0.7, -0.72, 0], gape: 0.16 },
    { t: O.lifts, ahead: -0.7, up: 4.3, nose: [0.95, 0.12, 0], gape: 0.16, shakes: 1 },
    { t: 1.2, ahead: -0.9, up: 4.9, nose: [0.9, 0.3, 0.1], gape: 0.18, shakes: 0.8 },
    // Up with its head, open, and he goes down.
    { t: 1.5, ahead: -1.7, up: 6.4, nose: [0.42, 0.95, 0], gape: 0.7 },
    { t: 1.72, ahead: -1.6, up: 6.1, nose: [0.5, 0.88, 0], gape: 0.25 },
    { t: 2.05, ahead: -1.7, up: 6.5, nose: [0.4, 0.96, 0], gape: 0.62 },
    { t: 2.32, ahead: -1.5, up: 5.9, nose: [0.6, 0.8, 0], gape: 0.06 },
    { t: O.gone + 0.3, ahead: -0.6, up: 4.7, nose: [0.98, 0.1, 0], gape: 0.05 },
    { t: O.sniffs, ahead: 0.1, up: 1.1, nose: [0.5, -0.86, 0], gape: 0.02 },
    { t: O.sniffs + 0.9, ahead: 0.35, up: 0.75, nose: [0.55, -0.82, 0.15], gape: 0.02 },
    { t: O.listens, ahead: -0.7, up: 5, nose: [0.98, 0.14, 0.2], gape: 0.02 },
  ],
  carries: [
    { t: -0.42, ahead: -0.2, up: 2, nose: [0.95, -0.3, 0], gape: 0.8 },
    { t: 0, ahead: 0, up: 1.2, nose: [0.85, -0.5, 0], gape: 0.9 },
    { t: 0.12, ahead: 0, up: 1.2, nose: [0.85, -0.5, 0], gape: 0.3 },
    { t: O.lifts, ahead: -0.3, up: 2.35, nose: [0.97, 0.2, 0], gape: 0.3, shakes: 1.6 },
    { t: 1.7, ahead: -0.35, up: 2.45, nose: [0.97, 0.22, 0], gape: 0.3, shakes: 1.5 },
    { t: 2.1, ahead: -0.25, up: 2.2, nose: [1, 0.05, 0], gape: 0.3 },
    { t: O.gone, ahead: -0.45, up: 2.6, nose: [0.8, 0.6, 0], gape: 0.42 },
    { t: O.gone + 0.35, ahead: -0.3, up: 2.3, nose: [1, 0.05, 0], gape: 0.3 },
    { t: O.sniffs, ahead: 0, up: 1.35, nose: [0.9, -0.44, 0], gape: 0.3 },
    { t: O.sniffs + 0.9, ahead: 0.05, up: 1.2, nose: [0.88, -0.48, 0.15], gape: 0.3 },
    { t: O.listens, ahead: -0.4, up: 2.55, nose: [0.99, 0.12, 0.2], gape: 0.3 },
  ],
}
/** A raptor is no taller than the man: what it lifts of him is his chest. */
const LOW = 0.5

interface Head { readonly mouth: Vec3; readonly nose: Vec3; readonly gape: number; readonly roll: number }
/** Its head as the scene has it; null: as its clip has it. */
function headOf(level: BreachLevel, out: OpeningOut, n: OutNight, you: Vec2): Head | null {
  const kind = out.eater.species, how = EATS[kind], a = eaterAt(out, n), t = sinceHad(n)
  if (a === null || n.comes !== undefined) return null
  const f = forward(a.facing), left = right(a.facing + Math.PI), y0 = groundAt(level, a.at), size = kind === 'velociraptor' ? LOW : 1
  const at = (ahead: number, up: number, side = 0): Vec3 => v3(a.at.x + f.x * (REACHES[kind] + ahead) + left.x * side, y0 + up, a.at.z + f.z * (REACHES[kind] + ahead) + left.z * side)
  const way = (ahead: number, up: number, side: number): Vec3 => unit(v3(f.x * ahead + left.x * side, up, f.z * ahead + left.z * side))
  // Round to where he stands, as far as its neck goes: on past him, or, where it has heard him run, at him and no farther.
  const to = { x: you.x - a.at.x, z: you.z - a.at.z }, off = exact.atan2(to.x * left.x + to.z * left.z, to.x * f.x + to.z * f.z)
  const looks = n.still !== undefined ? Math.max(-1.25, Math.min(1.25, off)) : Math.max(-1.15, Math.min(1.15, off * 1.3)) * smooth((t - O.listens - 0.25) / 1.1) * (1 - smooth((t - O.goes + 0.9) / 0.8))
  if (how === 'runsDown') {
    if (t < 1.25) return null
    const down = smooth((t - O.sniffs + 0.8) / 0.8) * (1 - smooth((t - O.listens + 0.6) / 0.6)), up = mix(2, 0.9, down), nose = way(exact.cos(looks), mix(-0.1, -0.6, down), exact.sin(looks))
    return { mouth: at(-0.35, up, 0.6 * exact.sin(looks)), nose, gape: 0, roll: 0 }
  }
  const marks = HEADS[how]
  if (t < marks[0]!.t) return null
  const i = Math.max(1, marks.findIndex((m) => m.t >= t)), last = t >= marks.at(-1)!.t, [p, q] = last ? [marks.at(-1)!, marks.at(-1)!] : [marks[i - 1]!, marks[i]!], k = last ? 1 : smooth((t - p.t) / (q.t - p.t))
  const shakes = mix(p.shakes ?? 0, q.shakes ?? 0, k) * exact.sin(23 * t), breath = 0.04 * exact.sin(1.9 * t), ahead = mix(p.ahead, q.ahead, k) * size, up = (mix(p.up, q.up, k) + (last ? breath : 0)) * size
  const turned = looks + 0.42 * shakes, [na, nu, nl] = [mix(p.nose[0], q.nose[0], k), mix(p.nose[1], q.nose[1], k), mix(p.nose[2], q.nose[2], k)]
  const swing = REACHES[kind] * 0.62
  return {
    // Its head goes round on its neck, and its mouth with it.
    mouth: at(ahead - swing * (1 - exact.cos(turned)), up, swing * exact.sin(turned)), nose: way(na * exact.cos(turned), nu, na * exact.sin(turned) + nl), gape: mix(p.gape, q.gape, k), roll: 0.35 * shakes,
  }
}

// ---------------------------------------------------------------- the man and what he drops

/** Where his lamp and his radio come to lie. */
function liesThere(level: BreachLevel, out: OpeningOut): { readonly lamp: Vec3; readonly radio: Vec3; readonly facing: number } {
  const l = distance(out.mark, out.stands), run = { x: (out.mark.x - out.stands.x) / l, z: (out.mark.z - out.stands.z) / l }, off = right(exact.atan2(-run.x, -run.z))
  const at = (along: number, side: number): Vec3 => { const p = { x: out.mark.x + run.x * along + off.x * side, z: out.mark.z + run.z * along + off.z * side }; return { ...p, y: groundAt(level, p) } }
  // His lamp rolls on the way he was going, to the side it did not come from, and shines up on them.
  const from = (out.from.x - out.mark.x) * off.x + (out.from.z - out.mark.z) * off.z > 0 ? 1 : -1
  return { lamp: at(1.5, -0.9 * from), radio: at(-0.6, -0.5 * from), facing: exact.atan2(run.x, run.z) }
}
/** How long his clips are, seconds (looks/brochure/staff.ts `lengths`). */
const CLIPS = { run: 0.645, wave: 1.69 } as const
/** How quickly his arms and legs go as he comes, radians a second. */
const RUNS = 8.4
/** Its size in a hand: the one of the tracks is a crate of a thing. */
const LAMP = 0.62
/** The lamp as he has it in his hand, and from when it falls out of it. */
function lampAt(level: BreachLevel, out: OpeningOut, n: OutNight): { readonly at: Vec3; readonly facing: number; readonly tilt: number } {
  const t = sinceHad(n), man = manAt(out, n), lies = liesThere(level, out)
  // In his right hand: up beside his head, waved a little; low, and swinging, as he comes.
  const up = man.lamp, swings = mix(man.runs === null ? 0.1 * exact.sin(2.3 * n.seconds) : 0.8 * exact.sin(RUNS * man.runs), 0.35 * exact.sin(7 * n.seconds), up), yaw = man.yaw + 0.4 * swings, f = forward(man.yaw), r = right(man.yaw)
  const ahead = mix(0.12 + (man.runs === null ? 0 : 0.3 * exact.sin(RUNS * man.runs)), 0.22, up), aside = mix(0.3, 0.42 + 0.1 * swings, up)
  const hand: Vec3 = { x: man.at.x + f.x * ahead + r.x * aside, y: groundAt(level, man.at) + mix(0.5, 1.5, up), z: man.at.z + f.z * ahead + r.z * aside }
  if (t < 0) return { at: hand, facing: facingOfYaw(yaw), tilt: -0.15 + 0.3 * swings }
  const k = clamp(t / 0.5), roll = 1 - exact.dies(4 * Math.max(0, t - 0.5))
  const down = { ...mixed(hand, lies.lamp, k), y: mix(hand.y, lies.lamp.y, k * k) + 0.7 * k * (1 - k) }
  return { at: down, facing: mix(facingOfYaw(yaw), lies.facing + 0.5, k) + 0.6 * roll, tilt: 5 * k * (1 - k) }
}

/** A guard, or with none left at the desk a last visitor; both in a rain coat, or he is not seen at all (person.coat.ts). */
const coatOf = (out: OpeningOut): { readonly variant: number } => ({ variant: out.man === null ? 1 : 0 })

/** How far up him it has him, metres: by an arm over his head, so that all of him hangs clear of its jaws. By the shoulders he lay along its muzzle, and by one lamp that was one pale thing (2026-12-27). */
const HELD = 1.9
/** His body, up to where it is gone: standing, running, in its jaws, and down. */
function manEntity(level: BreachLevel, out: OpeningOut, n: OutNight, head: Head | null, you: Vec2): EntityView | null {
  const t = sinceHad(n), how = EATS[out.eater.species], man = manAt(out, n), asset: AssetName = 'person.coat', own = coatOf(out)
  const stands = (clip: ClipName, clipTime: number): EntityView => entity('opening:man', asset, { ...man.at, y: groundAt(level, man.at) }, { facing: facingOfYaw(man.yaw), clip, clipTime, ...own })
  // His arm goes up, and stays there: the middle of its wave.
  if (t < 0) return man.runs !== null ? stands('run', (man.runs * RUNS * CLIPS.run) / (2 * Math.PI)) : man.lamp > 0 ? stands('wave', (CLIPS.wave / 2) * man.lamp) : stands('idle', n.seconds)
  if (how === 'runsDown' || head === null) {
    if (how !== 'runsDown') return null
    // Thrown the way it ran, and he lies there.
    const come = { x: out.from.x - out.mark.x, z: out.from.z - out.mark.z }, l = exact.hypot2(come.x, come.z), k = 1 - exact.square(1 - clamp(t / 0.7)), p = { x: out.mark.x + (come.x / l) * -1.6 * k, z: out.mark.z + (come.z / l) * -1.6 * k }
    return entity('opening:man', asset, { ...p, y: groundAt(level, p) + 2.2 * clamp(t / 0.7) * (1 - clamp(t / 0.7)) }, { facing: facingOfYaw(man.yaw) + 1.2 * k, clip: 'death', clipTime: 0.35 + t, ...own })
  }
  // It has him by the shoulders, and the rest of him hangs from its jaws, where all of him is seen; his legs kick, and stop.
  const f = forward(eaterAt(out, n)!.facing), kicks = clamp(1 - (t - 0.9) / 0.6), across = facingOfYaw(eaterAt(out, n)!.facing) + Math.PI / 2, clip: ClipName = 'run', clipTime = 0.2 * kicks * exact.sin(9 * t) + 0.16
  const goes = how === 'swallows' ? smooth((t - 1.36) / 0.3) : 0, in_ = how === 'swallows' ? clamp((t - 1.62) / 0.62) : 0, ground = groundAt(level, out.mark) + 0.04
  if (in_ >= 1) return null
  // How far he swings; where its head is lower than he is long, his boots are on the ground and drag.
  const swings = 0.3 * exact.sin(5 * t) * kicks - 0.9 * head.roll + 0.1 * exact.sin(2.2 * t), room = clamp((head.mouth.y - ground) / HELD), drags = exact.atan2(Math.sqrt(Math.max(0, 1 - room * room)), room), a = Math.abs(swings) > drags ? swings : drags
  const hangs = v3(f.x * exact.sin(a), exact.cos(a), f.z * exact.sin(a)), inTo = v3(-head.nose.x, -head.nose.y, -head.nose.z), up = unit(mixed(hangs, inTo, goes))
  // On the side of its jaws that he who watches sees; then he is turned head down into it, his boots last.
  const beside = right(eaterAt(out, n)!.facing), near = (you.x - out.mark.x) * beside.x + (you.z - out.mark.z) * beside.z > 0 ? 1 : -1, off = near * (out.eater.species === 'tyrannosaurus' ? 0.52 : 0.13) * (1 - goes)
  const feet = plus(plus(plus(head.mouth, head.nose, 0.1 * (1 - goes)), v3(beside.x, 0, beside.z), off), up, mix(-HELD, mix(-1.55, 0.35, in_), goes))
  // As an entity is turned: about the way it faces, then raised, then leant.
  const roll = exact.atan2(-(up.x * exact.cos(across) - up.z * exact.sin(across)), exact.hypot2(up.y, up.x * exact.sin(across) + up.z * exact.cos(across))), tilt = -exact.atan2(up.x * exact.sin(across) + up.z * exact.cos(across), up.y)
  return entity('opening:man', asset, feet, { facing: across, tilt, roll, clip, clipTime, ...own })
}

/** Whatever waits its turn is there from the night's first picture, under the ground: made in the picture that first shows it, it would hold that picture up. */
const WAITS = -44
/** The scene's animal, its man, his lamp and his radio, the walk lamp over them. */
export function outEntities(level: BreachLevel, b: BreachState, o: OpeningState): EntityView[] {
  const { out } = level.opening, n = o.out
  if (out === undefined) return []
  const under = { ...level.opening.door, y: WAITS }, kind = SPECIES[out.eater.species].asset, waits = (key: string, asset: AssetName, more: Partial<EntityView> = {}): EntityView => entity(key, asset, under, more)
  const list = [entity('opening:post', 'prop.lamp', { ...out.lamp.at, y: groundAt(level, out.lamp.at) }, { facing: out.lamp.facing, clip: 'on' })]
  const his = waits('opening:man', 'person.coat', { clip: 'idle', ...coatOf(out) })
  if (n === undefined) return [...list, waits('opening:eater', kind, { clip: 'idle' }), his, waits('opening:lamp', 'prop.handlamp'), waits('opening:radio', 'prop.radio')]
  const a = eaterAt(out, n), head = headOf(level, out, n, b.player.at), man = manEntity(level, out, n, head, b.player.at), lamp = lampAt(level, out, n), t = sinceHad(n)
  if (a !== null) {
    const crown = head === null ? null : crownOf(head.nose, head.roll)
    list.push(entity('opening:eater', SPECIES[a.kind as keyof typeof SPECIES].asset, { ...a.at, y: groundAt(level, a.at) }, { facing: facingOfYaw(a.facing), clip: a.clip, clipTime: a.clipSeconds, ...(head === null ? {} : { over: headAt(out.eater.species, head.mouth, head.nose, crown!, head.gape, clamp(0.9 - (head.mouth.y - groundAt(level, a.at)) / 4)) }) }))
  }
  else list.push(waits('opening:eater', kind, { clip: 'idle' }))
  list.push(man ?? his)
  list.push(entity('opening:lamp', 'prop.handlamp', lamp.at, { facing: lamp.facing, tilt: lamp.tilt, scale: LAMP }))
  list.push(t > 0.35 ? entity('opening:radio', 'prop.radio', liesThere(level, out).radio, { facing: liesThere(level, out).facing + 0.9 }) : waits('opening:radio', 'prop.radio'))
  return list
}

const HIS = { colour: 0xffe2b0, power: 5 } as const
const burning = (at: Vec3, power: number): LampView => ({ key: 'lamp:his', at, lightY: at.y + 0.35, colour: HIS.colour, on: true, far: true, light: { power, pool: 'sodium' } })
export function outLamps(level: BreachLevel, o: OpeningState): LampView[] {
  const { out } = level.opening
  if (out === undefined || o.out === undefined) return []
  const y = groundAt(level, out.lamp.at) + NIGHT_PRINT.lampHeight + 0.2, power = O.lamp * (1 - smooth(sinceOver(o.out) / O.over_.goes))
  return [burning(lampAt(level, out, o.out).at, HIS.power), ...(power > 0 ? [{ key: 'lamp:over', at: { ...out.lamp.at, y }, lightY: y - 0.2, colour: 0xffd7a0, on: true, far: true as const, light: { power } }] : [])]
}

/** How much farther one sees over the open ground while it plays (OUT_THERE.over_). */
export function outAir(o: OpeningState): number {
  const n = o.out
  return n === undefined ? 0 : O.over_.most * smooth((n.seconds + 0.3) / O.over_.comes) * (1 - smooth(sinceOver(n) / O.over_.goes))
}

/** What is left there for the rest of the night: the lamp over it, his own, burning, his radio; and he, where it eats no meat. */
export function outLeft(level: BreachLevel, b: BreachState): { readonly entities: EntityView[]; readonly lamps: LampView[] } {
  const { out } = level.opening
  if (out === undefined || level.land === undefined || b.player.underground !== null) return { entities: [], lamps: [] }
  const i = level.land.lamps.findIndex((l) => l.bite === true), swings = 0.022 * exact.sin((2 * Math.PI * b.tick) / (3.7 * TICK_HZ)) * (0.7 + 0.3 * exact.sin(b.tick / 97)), lies = liesThere(level, out)
  const entities = [entity('opening:post', 'prop.lamp', { ...out.lamp.at, y: groundAt(level, out.lamp.at) }, { facing: out.lamp.facing, clip: i < 0 || lampBurns(level, b, i) ? 'on' : 'dead', roll: swings })]
  if (distance(b.player.at, out.mark) > 60) return { entities, lamps: [] }
  entities.push(entity('opening:lamp', 'prop.handlamp', lies.lamp, { facing: lies.facing + 1.1, scale: LAMP }), entity('opening:radio', 'prop.radio', lies.radio, { facing: lies.facing + 0.9 }))
  const man = EATS[out.eater.species] === 'runsDown' ? manEntity(level, out, { seconds: 60, has: 0, sure: 0, deaths: 0 }, null, b.player.at) : null
  // His battery is not what it was.
  return { entities: man === null ? entities : [...entities, man], lamps: [burning(lies.lamp, HIS.power * (0.75 + 0.1 * exact.sin(b.tick / 41)))] }
}

// ---------------------------------------------------------------- what is heard

export function outMoments(level: BreachLevel, o: OpeningState): OpeningMoment[] {
  const n = o.out, { out } = level.opening
  if (n === undefined || out === undefined) return []
  const list: OpeningMoment[] = [], t = sinceHad(n), kind = out.eater.species, how = EATS[kind], window = SET.momentWindow, big = kind === 'tyrannosaurus' || how === 'runsDown'
  const at = (p: Vec2, y = 1): Vec3 => ({ ...p, y: groundAt(level, p) + y }), its = (sound: SoundName, volume: number, where: Vec3): SoundCue => ({ sound, at: where, volume, by: kind })
  const push = (name: string, then: number, cues: readonly SoundCue[], now = t): void => { if (now >= then && now - then < window) cues.forEach((c, i) => list.push({ key: `out:${n.deaths}:${name}:${i}`, cue: c })) }
  const where = (u: number): Vec2 => (eaterAt(out, { ...n, seconds: n.has + u }) ?? { at: out.from }).at
  const step: SoundName = big ? 'felt.tread' : 'animal.step'
  if (n.comes === undefined) {
    // His own breath stands still while it is there.
    push('held', O.turns + O.holds.from, [{ sound: 'breath.held', at: null, volume: 1 }], n.seconds)
    push('let', O.over - O.holds.lets, [{ sound: 'breath.let', at: null, volume: 1 }])
    // His radio, to which nobody listens.
    push('radio', 0.5, [{ sound: 'radio.chatter', at: at(out.stands, 1.3), volume: 0.8 }], n.seconds)
    push('radio2', 2.7, [{ sound: 'radio.static', at: at(out.stands, 1.3), volume: 0.7 }], n.seconds)
    // It is heard before it is seen: come round the house, or out of the dark.
    if (out.eater.round === true) for (let k = 0; k < 6; k++) push(`round${k}`, -5.4 + k * 0.56, [its('felt.tread', 0.55 + 0.07 * k, at(lerp(level.opening.door, out.from, 0.35 + 0.12 * k), 0))])
    for (let k = 0; k < 9; k++) { const u = -O.comes - 0.4 + k * (big ? 0.3 : 0.25); if (u < -0.05) push(`runs${k}`, u, [its(step, 1, at(where(u), 0))]) }
    push('calls', O.man.calls, [{ sound: 'member.shout', at: at(out.stands, 1.6), volume: 1 }], n.seconds)
    for (let k = 0; k < 9; k++) { const u = -O.man.before + 0.2 + (k * Math.PI) / RUNS; if (u < -O.man.hears) push(`feet${k}`, u, [{ sound: 'member.step', at: at(manAt(out, { ...n, seconds: n.has + u }).at, 0), volume: 1 }]) }
    push('has', 0.02, [its('eat.takes', 1.1, at(out.mark, 1.2)), { sound: 'member.die', at: at(out.mark, 1.4), volume: 0.9 }])
    push('lamp', 0.5, [{ sound: 'lamp.falls', at: liesThere(level, out).lamp, volume: 0.9 }])
    if (how === 'swallows') { push('gulp', 1.68, [its('eat.swallows', 1, at(out.mark, 5))]); push('gulp2', 2.3, [its('eat.swallows', 0.85, at(out.mark, 5))]) }
    if (how === 'carries') for (const [k, u] of [0.66, 0.94, 1.22, 1.5].entries()) push(`shakes${k}`, u, [its('eat.shakes', 0.9 - 0.12 * k, at(out.mark, 2.2))])
    if (how === 'runsDown') push('over', 0.35, [its('felt.tread', 1.3, at(out.mark, 0))])
    push('sniffs', O.sniffs + 0.05, [its('animal.sniff', 1.4, liesThere(level, out).lamp)])
    push('sniffs2', O.sniffs + 0.62, [its('animal.sniff', 1.2, liesThere(level, out).radio)])
    push('static', O.sniffs + 2.6, [{ sound: 'radio.static', at: liesThere(level, out).radio, volume: 0.6 }])
    push('breath', O.listens + 0.9, [its('animal.breath', 1.3, at(where(O.listens), big ? 4 : 2))])
    for (let k = 0; k < 14; k++) { const u = O.goes + 0.35 + k * (big ? 0.92 : 0.62); push(`goes${k}`, u, [its(step, big ? 0.9 : 0.7, at(where(u), 0))]) }
  } else {
    const s = n.comes.seconds
    push('roars', 0, [its('animal.roar', 1.4, at(n.comes.at, 3))], s)
    for (let k = 0; k < 14; k++) push(`after${k}`, 0.2 + k * 0.27, [its(step, 1.2, at(n.comes.at, 0))], s)
  }
  if (n.still !== undefined && n.comes === undefined) list.push({ key: `out:${n.deaths}:heard:${Math.floor(n.has * 10)}`, cue: its('animal.huh', 1.2, at(where(O.listens), big ? 4 : 2)) })
  return list
}
