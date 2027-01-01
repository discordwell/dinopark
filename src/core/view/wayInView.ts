/** R402: an area's own way down to its keepers' hall (data/waysIn.ts, breach/wayIn.ts) as it is seen and heard: the way itself, who sleeps along it, who walks on its boards; and from its gate on, its board and its sound. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { gustAt } from '../breach/wayIn.ts'
import { nestAt, onTheWay, openSide, ownWay, sleeperAt, wayBays, wayMouth, waySpots } from '../breach/wayPlaces.ts'
import { tunnelLegs } from '../breach/roomPlace.ts'
import { alongTunnel, tunnelMetres } from '../breach/tunnelHappens.ts'
import { YOUNG_OF, type Grown } from '../data/halls.ts'
import { HALL_SOUND } from '../data/hallSound.ts'
import { WARNING } from '../data/look.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { HOIST, NEST, NETS, WAY_IDS, WAY_LAID, WAY_SHAPE, WAY_SIGN, type WayIn } from '../data/waysIn.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { COMFORT } from './comfort.ts'
import { entity, v3 } from './parkPlan.ts'

const FLOOR_Y = -ROOM.floorDepthMetres
/** The pieces of keeper.way.bay past its kinds, and what is added where its lamps are out. */
const PIECE = { left: 4, right: 5, foot: 6, beyond: 7 } as const, OUT = 100
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const zOf = (facing: number): Vec2 => ({ x: exact.sin(facing), z: exact.cos(facing) })
const variantOf = (way: WayIn, piece: number): number => 10 * WAY_IDS.indexOf(way) + piece
const ago = (b: Pick<BreachState, 'tick'>, t: number | null | undefined): number => (t == null ? Infinity : (b.tick - t) / TICK_HZ)

/** The way itself, that stands still: its bays from the hall's door outward, the square where it turns, its outer end; along the nets, what lies past them. */
export function wayPieces(h: HallWay, key: string): EntityView[] {
  const way = h.own!, out: EntityView[] = [], legs = tunnelLegs(h), dirs = legs.map(([a, b]) => { const d = Math.max(1e-6, distance(a, b)); return { x: (b.x - a.x) / d, z: (b.z - a.z) / d } })
  /** Laid along its leg, its open side to the outside of the turn. */
  const facingOn = (leg: number): number => { const f = spanAlong(dirs[leg]!), z = zOf(f), o = openSide(h, leg); return way === 'nets' && z.x * o.x + z.z * o.z < 0 ? f + Math.PI : f }
  wayBays(h).forEach((bay, i) => {
    const { at } = alongTunnel(h, bay.metres), facing = facingOn(bay.leg), at3 = v3(at.x, FLOOR_Y, at.z)
    out.push(entity(`${key}:way:${i}`, 'keeper.way.bay', at3, { facing, length: bay.long, variant: variantOf(way, bay.kind), clip: 'idle', clipTime: 0 }))
    if (way === 'nets') out.push(entity(`${key}:beyond:${i}`, 'keeper.way.bay', at3, { facing, length: bay.long, variant: variantOf(way, PIECE.beyond), clip: 'idle', clipTime: 0 }))
  })
  if (h.bend !== undefined) {
    // Come into along its +X from the hall; for the nets its rock is on the inside of the turn as it is drawn.
    const f = spanAlong(dirs[0]!), z = zOf(f)
    out.push(entity(`${key}:turn`, 'keeper.way.bay', v3(h.bend.x, FLOOR_Y, h.bend.z), { facing: f, variant: variantOf(way, dirs[1]!.x * z.x + dirs[1]!.z * z.z > 0 ? PIECE.left : PIECE.right), clip: 'idle', clipTime: 0 }))
  }
  out.push(footOf(h, key))
  return out
}
/** Its outer end with the well over it, up to the ground at `top`. */
export function footOf(h: HallWay, key: string, top = 0): EntityView {
  const [a, b] = tunnelLegs(h).at(-1)!
  return entity(`${key}:foot`, 'keeper.way.bay', v3(h.at.x, top + FLOOR_Y, h.at.z), { facing: exact.atan2(a.x - b.x, a.z - b.z), variant: variantOf(h.own!, PIECE.foot), clip: 'idle', clipTime: 0 })
}
/** Its mouth in the place of a hatch, and what hangs at its hall's end in the place of a door. */
export const mouthVariant = (h: HallWay): number => variantOf(h.own!, 0)

/** Far off over the gorge the sky lights up by itself now and then, and says nothing: 0 to 1. */
export function flashAt(seed: number, tick: number): number {
  const every = 15.5, t = (tick / TICK_HZ + (seed % 53) * 0.7) % every
  return COMFORT.flash * FLASH.reduce((most, [at, how, fades]) => Math.max(most, t < at || t > at + fades ? 0 : how * (1 - (t - at) / fades)), 0)
}
const FLASH = [[3, 0.55, 0.12], [3.16, 1, 0.5], [9.4, 0.7, 0.35]] as const
/** Whether she has the lamps out now, stamping over him. */
const herDark = (b: Pick<BreachState, 'rooms' | 'tick'>): boolean => ago(b, b.rooms?.way?.mother) < NEST.dark

/** A still piece of the way as it is this tick: its lamps out, or the sky over it. */
export function wayLit(level: Pick<BreachLevel, 'seed'>, b: Pick<BreachState, 'rooms' | 'tick'>, e: EntityView): EntityView {
  if (e.asset !== 'keeper.way.bay') return e
  const way = WAY_IDS[Math.floor(e.variant! / 10) % 10]
  if (way === 'nest' && herDark(b)) return { ...e, variant: e.variant! + OUT }
  if (way === 'nets') { const flash = flashAt(level.seed, b.tick); return flash > 0.02 ? { ...e, clip: 'on', clipTime: flash } : { ...e, clipTime: (b.tick / TICK_HZ) % 600 } }
  return { ...e, clipTime: (b.tick / TICK_HZ) % 600 }
}

/**
 * What of all that lies under this ground is there for him along the nets: his own way, and the hall at its end from its last steps on. The other tunnels and the hall lie across the gorge as the rules have them, and their steel
 * stood there past the net (seen on the page, 2026-12-27).
 */
export function pastTheNet(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms'>, key: string, all: readonly EntityView[]): readonly EntityView[] {
  const here = onTheWay(level, b.player)
  if (here?.way !== 'nets') return all
  const own = `${key}:tunnel:${here.n}:`, door = `${key}:door:${here.n}`, hall = here.metres < NEAR_HALL || (b.rooms?.doors?.[here.n] ?? 0) > 0
  return all.filter((e) => e.key.startsWith(own) || e.key === door || e.asset.startsWith('keeper.way.') || (hall && !e.key.startsWith(`${key}:tunnel:`)))
}
const NEAR_HALL = 5

/** Which heap lies in the nest: the young of the large kind there is most of in the hall's pens. */
function heapKind(level: Pick<BreachLevel, 'animals'>, room: ZoneRoom): number {
  const kinds: readonly Grown[] = ['triceratops', 'stegosaurus', 'diplodocus', 'gallimimus'], count = kinds.map((k) => room.pens.filter((h) => { const s = level.animals.find((a) => a.pen === h.pen)?.species; return s !== undefined && YOUNG_OF[s] === k }).length)
  return Math.max(0, count.indexOf(Math.max(...count)))
}
const YOUNG_SCALE = [0.24, 0.23, 0.11, 0.33] as const, KINDS = ['triceratops', 'stegosaurus', 'diplodocus', 'gallimimus'] as const
/** The boards a hunter walks on over the feed's way, over its floor; and how it stands with its head in at a hole: back from it, and nose down. */
const BOARDS = 2.4, HEAD = { back: { velociraptor: 1.6, dilophosaurus: 3 }, tilt: -1.12, down: 0.3 } as const

/** What lives in it, or is after him out of it, while he is below. */
export function wayThings(level: BreachLevel, b: BreachState, room: ZoneRoom, key: string): EntityView[] {
  const own = room.ways.find((h) => h.own !== undefined), n = b.rooms?.way
  if (own === undefined) return []
  const seconds = b.tick / TICK_HZ, spots = waySpots(own), out: EntityView[] = [], way = own.own!, legOf = (m: number): number => (own.bend === undefined || m < distance(own.mouth, own.bend) ? 0 : 1)
  if (way !== 'feed') spots.forEach((m, i) => {
    const { at, dir } = sleeperAt(own, i), stir = n?.stirs[i] ?? 0, up = ago(b, n?.woke[i]), hold = stir > 0.02 ? { clip: 'hold' as const, clipTime: HELD * (b.tick as number) + stir } : { clip: 'idle' as const, clipTime: (seconds + i * 1.7) % 600 }
    // They look the way he is.
    const toHim = alongOf(own, b.player.at) >= m ? 1 : -1
    if (way === 'nest') {
      const f = spanAlong(dir), lies = nestAt(own, i)
      if (lies === 'none') return
      // 515: what is left in the next two, always with the same side to the way.
      if (lies !== 'asleep') { out.push(entity(`${key}:left:${i}`, 'keeper.way.sleeper', v3(at.x, FLOOR_Y + 0.06, at.z), { facing: f, variant: lies === 'broken' ? 4 : 5 })); return }
      out.push(entity(`${key}:heap:${i}`, 'keeper.way.sleeper', v3(at.x, FLOOR_Y + 0.06, at.z), { facing: toHim > 0 ? f : f + Math.PI, variant: heapKind(level, room), ...hold }))
      return
    }
    const f = spanAlong(dir) + (toHim > 0 ? 0 : Math.PI)
    if (up === Infinity) { out.push(entity(`${key}:hangs:${i}`, 'keeper.way.sleeper', v3(at.x, FLOOR_Y + WAY_SHAPE.nets.high, at.z), { facing: f, variant: 9, ...hold })); return }
    // It lets go, drops to a man's height, beats by him and out through the torn place at the end of its beam.
    if (up > NETS.goes) return
    const goes = toHim * Math.max(0, up - 0.35) * 8.5, on = alongTunnel(own, Math.max(0, Math.min(tunnelMetres(own), m + goes))), side = openSide(own, legOf(m)), aside = Math.max(0, up - 1.5) * 5
    out.push(entity(`${key}:hangs:${i}`, 'keeper.way.sleeper', v3(on.at.x + side.x * aside, FLOOR_Y + WAY_SHAPE.nets.high - 0.5 * Math.min(1, up / 0.35) + 0.12 * exact.sin(up * 23), on.at.z + side.z * aside), { facing: f, tilt: Math.min(1.35, up * 3.4), variant: 9, clip: 'hold', clipTime: 1 }))
  })
  const o = n?.over
  if (way === 'feed' && o !== undefined && o.does !== 'gone') {
    const { at, dir } = alongTunnel(own, o.metres), ahead = { x: dir.x * o.goes, z: dir.z * o.goes }, head = o.does === 'head', back = head ? HEAD.back[o.kind as keyof typeof HEAD.back] ?? 1.2 : 0, in_ = head ? Math.min(1, ago(b, o.since) / 0.45) : 0
    out.push(entity(`${key}:boards`, `animal.${o.kind}`, v3(at.x - ahead.x * back, FLOOR_Y + BOARDS - HEAD.down * in_, at.z - ahead.z * back), { facing: exact.atan2(ahead.x, ahead.z), ...(head ? { tilt: HEAD.tilt * in_ } : {}), clip: head ? 'warn' : o.does === 'runs' ? 'run' : 'walk', clipTime: head ? ago(b, o.since) % 1.6 : seconds * (o.does === 'runs' ? 1.4 : 1) }))
  }
  // Out of the nest after him, up to the hall's door and two steps in, where it sits down and looks.
  const after = ago(b, n?.after)
  if (after !== Infinity) {
    const from = Math.min(12, spots.at(-1) ?? 6), m = Math.max(-1.8, from - 1.25 * after), { at, dir } = alongTunnel(own, Math.max(0, m)), p = m >= 0 ? at : { x: at.x + dir.x * m, z: at.z + dir.z * m }, kind = heapKind(level, room), stays = m <= -1.8
    out.push(entity(`${key}:after`, `animal.${KINDS[kind]!}`, v3(p.x, FLOOR_Y + 0.02, p.z), { facing: stays ? exact.atan2(b.player.at.x - p.x, b.player.at.z - p.z) : exact.atan2(-dir.x, -dir.z), scale: YOUNG_SCALE[kind]!, clip: stays ? 'idle' : 'walk', clipTime: stays ? seconds : seconds * 2 }))
  }
  return out
}
/** 514 (far-10: "they hold quite still for seconds, a bit like toys"): how far one is from sleep, and the tick with it, so that what is awake lives (assets/keeper.way.sleeper.ts reads both out of one number). */
const HELD = 2
/** How far along it `p` is, by the nearest of its legs. */
function alongOf(h: HallWay, p: Vec2): number {
  let best = { off: Infinity, metres: 0 }, before = 0
  for (const [a, b] of tunnelLegs(h)) { const long = Math.max(1e-6, distance(a, b)), t = Math.max(0, Math.min(long, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / long)), off = distance(p, { x: a.x + ((b.x - a.x) * t) / long, z: a.z + ((b.z - a.z) * t) / long }); if (off < best.off) best = { off, metres: before + t }; before += long }
  return best.metres
}

/** What of it is heard now, each sound once (OpeningMoment): in it, its own air and who is there; and above ground its sound from the house, as far as the gate, till its sensor is out. */
export function wayMoments(level: BreachLevel, b: BreachState, seconds: number, below: boolean): OpeningMoment[] {
  const out: OpeningMoment[] = [], own = wayMouth(level)
  if (own === null || b.rooms === undefined) return out
  const every = (name: string, period: number, offset: number, cue: () => SoundCue): void => { const n = Math.floor((seconds + offset) / period); if (seconds + offset - n * period < WARNING.momentWindow) out.push({ key: `way:${name}:${n}`, cue: cue() }) }
  const night: ZoneNight = b.rooms.zones[own.zone]!
  if (!below) {
    const off = distance(own.at, b.player.at)
    // 647: the hoist is heard from where it hangs, and as it goes.
    const hoist = hoistAt(level)
    if (hoist !== null) {
      const t = b.tick / TICK_HZ, n = Math.floor(t / HOIST.every)
      if (night.thrownAt === undefined && off < (n % 2 === 0 ? CARRIES.to : HOIST.near) && t - n * HOIST.every < WARNING.momentWindow) out.push({ key: `way:calls:${n}`, cue: { sound: 'way.hoist', at: v3(hoist.at.x, hoist.at.y + HOIST.wheel, hoist.at.z), volume: 1 } })
    } else if (night.thrownAt === undefined && off < CARRIES.to) every('calls', CARRIES.every, 2, () => ({ sound: CARRIES.sound[own.way], at: v3(own.at.x, groundAt(level, own.at) + CARRIES.high[own.way], own.at.z), volume: 1 }))
    return out
  }
  const here = onTheWay(level, b.player), n = b.rooms.way
  if (here === null) return out
  const p = b.player.at, at = (m: number, high: number): SoundCue['at'] => { const q = alongTunnel(here.h, m).at; return v3(q.x, FLOOR_Y + high, q.z) }
  const B = HALL_SOUND.beds
  if (here.way === 'feed') every('bed', B.grain.every, 0, () => ({ sound: 'hall.grain', at: v3(p.x, FLOOR_Y + 1, p.z), volume: 0.45 }))
  else if (here.way === 'nest') every('bed', B.warm.every, 0, () => ({ sound: 'hall.warm', at: v3(p.x, FLOOR_Y + 1, p.z), volume: 0.5 }))
  else {
    every('bed', B.sea.every, 0, () => ({ sound: 'hall.sea', at: v3(p.x, FLOOR_Y, p.z), volume: 0.8 }))
    // As it comes up, and not before: he goes by it.
    const now = gustAt(level.seed, b.tick), was = gustAt(level.seed, b.tick - 1)
    if (now > 0 && was === 0) out.push({ key: `way:gust:${b.tick}`, cue: { sound: 'way.gust', at: null, volume: 0.9 } })
  }
  if (n === undefined) return out
  // Each foot of it on the boards, by the way it has gone.
  const o = n.over
  if (o !== undefined && (o.does === 'walks' || o.does === 'runs')) { const stride = o.does === 'runs' ? 1.15 : 0.75, k = Math.floor(o.metres / stride); if (Math.abs(o.metres / stride - k) < 0.35) out.push({ key: `way:claw:${o.goes}:${k}:${Math.floor(o.here / 4)}`, cue: { sound: 'way.claw', at: at(o.metres, BOARDS), volume: o.does === 'runs' ? 1.2 : 0.75 } }) }
  if (o?.does === 'head') { const t = ago(b, o.since); for (const [k, when] of [0.05, 2.1, 4.2, 6.3, 8.4].entries()) if (t >= when && t < when + WARNING.momentWindow) out.push({ key: `way:head:${o.since}:${k}`, cue: k === 0 ? { sound: 'animal.growl', at: at(waySpots(here.h)[o.spot!]!, 1.9), volume: 1 } : { sound: 'animal.breath', at: at(waySpots(here.h)[o.spot!]!, 1.8), volume: 1 } }) }
  if (here.way === 'nest') {
    const k = Math.floor(b.player.walkedMetres / 0.9)
    if (b.player.walkedMetres - k * 0.9 < 0.4 && k > 0) out.push({ key: `way:straw:${k}`, cue: { sound: 'way.straw', at: null, volume: 1 } })
    waySpots(here.h).forEach((m, i) => { const t = ago(b, n.woke[i]); if (t < NEST.cries) every(`cry:${i}`, 1.15, i * 0.37, () => ({ sound: 'hall.peep', at: at(m, 0.4), volume: 1 })) })
    const t = ago(b, n.mother)
    NEST.treads.forEach((when, k_) => { if (t >= when && t < when + WARNING.momentWindow) out.push({ key: `way:treads:${n.mother}:${k_}`, cue: { sound: 'way.treads', at: v3(p.x, FLOOR_Y + 1.6, p.z), volume: 0.8 + 0.2 * k_ } }) })
    if (t >= 3.3 && t < 3.3 + WARNING.momentWindow) out.push({ key: `way:calls:${n.mother}`, cue: { sound: 'over.mother', at: v3(p.x, 0, p.z), volume: 1.2, over: 3 } })
  }
  return out
}
/** How far its sound carries over the ground, how often it comes, and what it is. */
const CARRIES = { to: 520, every: 9, sound: { feed: 'way.hoist', nest: 'way.brood', nets: 'way.bells', cable: 'lift.wheel' } as Readonly<Record<WayIn, SoundCue['sound']>>, /** So high over the ground it comes from. */ high: { feed: 2, nest: 2, nets: 2, cable: 8 } as Readonly<Record<WayIn, number>> } as const

/** 647: where the hoist over the feed's way hangs (HOIST), its foot on the barn's floor, and the way its front looks: up the aisle. Null: the way is another, or it opens in no barn. */
export function hoistAt(level: BreachLevel): { readonly at: Vec3; readonly facing: number } | null {
  const own = ownWay(level)
  const stall = level.rooms?.flatMap((r) => r.pens).find((h) => h.stall !== undefined)
  if (own === null || own.way !== 'feed' || stall === undefined) return null
  const { at, inside } = stall.gate, far = Math.max(1e-6, distance(at, inside)), into = { x: (inside.x - at.x) / far, z: (inside.z - at.z) / far }
  const p = { x: at.x + into.x * HOIST.inward, z: at.z + into.z * HOIST.inward }
  return { at: v3(p.x, groundAt(level, p), p.z), facing: exact.atan2(-into.x, -into.z) }
}
/** The bulb that hangs before it. */
export function hoistLamp(level: BreachLevel): LampView[] {
  const h = hoistAt(level), { x, y, z, power } = HOIST.lamp
  if (h === null) return []
  const [c, s] = [exact.cos(h.facing), exact.sin(h.facing)]
  return [{ key: 'way:hoist:lamp', at: v3(h.at.x + x * c + z * s, 0, h.at.z - x * s + z * c), lightY: h.at.y + y, colour: 0xffffff, on: true, light: { power, pool: 'hall' } }]
}
/** It as it is this tick; once the sensor of the hall under it is out, it has come to rest where it was. */
export function hoistNow(level: BreachLevel, b: Pick<BreachState, 'rooms' | 'tick'>, near: (p: Vec2) => boolean): EntityView[] {
  const h = hoistAt(level)
  if (h === null || b.rooms === undefined || !near(h.at)) return []
  const thrown = b.rooms.zones[ownWay(level)!.zone]!.thrownAt, t = b.tick / TICK_HZ, rest = thrown === undefined ? Infinity : (Math.floor(thrown / TICK_HZ / HOIST.every) + 1) * HOIST.every - 0.01
  return [entity('way:hoist', 'barn.hoist', h.at, { facing: h.facing, clip: 'on', clipTime: Math.min(t, rest) % (2 * HOIST.strokes * HOIST.every) })]
}

/** Its boards along the way from the gate, each on its two posts (journey/waySigns.ts lays them). */
export const waySigns = (level: BreachLevel, near: (p: Vec2) => boolean): EntityView[] => {
  const { waySigns: signs } = level, own = signs === undefined ? null : wayMouth(level)
  return own === null ? [] : signs!.filter((s) => near(s.at)).map((s, i) => entity(`way:sign:${i}`, 'keeper.way.sign', v3(s.at.x, groundAt(level, s.at), s.at.z), { facing: s.facing, scale: WAY_SIGN.scale, variant: variantOf(own.way, s.here === true ? 1 : 0) }))
}
/** Bays a way has; for the tools. */
export const wayLong = (h: HallWay): number => tunnelMetres(h) / WAY_LAID.bay
