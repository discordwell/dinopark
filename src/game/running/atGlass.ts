/**
 * What an animal does while a ride goes through its home in glass (R351), drawn only: who comes, and what that is worth, is the rules'
 * (core/frontback/answers.ts `atTheGlass`), and this makes it seen. A raptor waits for it low, jumps on top and runs along over the
 * riders' heads; a dilophosaurus spits; a tyrannosaurus bends over it and bites; a triceratops puts its horns to it and pushes; a
 * stegosaurus brings its tail down; a diplodocus lowers its head and looks in; a gallimimus races it and hops over. One just fed lies
 * down by it and looks; one asleep sleeps against it; one that has had enough stands with its back to it.
 *
 * It also keeps an animal's own day off the glass: a tunnel parts its pen, and it lives on one side of it.
 */
import { whirlsAt } from '../../assets/looks/brochure/day-pen.ts'
import { animalRoom } from '../../assets/looks/brochure/day-pen.ts'
import type { ClipName } from '../../contract/asset-names.ts'
import type { SoundName } from '../../contract/view.ts'
import { TUNNEL, type GlassKind } from '../../core/data/tunnel.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import { turnsBack, type Tunnel } from '../../core/frontback/tunnel.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { Stands } from './besideTrain.ts'

/** Something that goes through a tunnel now: squares along its ride, squares a second of the zoo's life, and which way. */
export interface Passer { readonly key: string; readonly s: number; readonly v: number; readonly way: 1 | -1; /** The empty one, that goes by the page's own time. */ readonly test?: true }
/** A tunnel through a pen with what goes through it now. */
export interface GlassNow {
  readonly tunnel: Tunnel
  readonly does: GlassKind
  /** How worn it is by it; and nobody looks in or out today. */
  readonly worn: number
  readonly blinds: boolean
  /** Cabins, one after another all day: it does not come for each. */
  readonly cable: boolean
  readonly by: readonly Passer[]
}
/** A blow at the glass in this frame, for the ear and the eye. */
export interface Knock { readonly pen: number; readonly how: GlassKind; readonly x: number; readonly z: number; readonly y: number }
export type Mood = 'up' | 'fed' | 'asleep'
/** What each blow sounds like, and how heavy it is. */
export const KNOCKS: Readonly<Record<GlassKind, { readonly sound: SoundName; readonly heavy: number }>> = {
  leaps: { sound: 'glass.claws', heavy: 1 }, spits: { sound: 'glass.spit', heavy: 1 }, bites: { sound: 'glass.thud', heavy: 3 }, pushes: { sound: 'glass.thud', heavy: 2 }, thumps: { sound: 'glass.thud', heavy: 3 },
  stoops: { sound: 'glass.thud', heavy: 1 }, hops: { sound: 'glass.claws', heavy: 1 }, lands: { sound: 'glass.claws', heavy: 1 }, gathers: { sound: 'glass.thud', heavy: 1 },
}

/** Metres of the plan on the glass's roof, and how high one goes that hops over it. */
const ROOF = TUNNEL.topM + 0.2, HOP = TUNNEL.topM + 5
/** Seconds before a ride is there at which it sets off, seconds it looks after it; and of a cable's cabins, how long it lets them go by after one. */
const COMES = 2.6, AFTER = 1.5, LETS = [7, 9] as const
/** Metres a second at the plan's size: hurrying there, the most along the roof, and one that takes its time. */
const HURRIES = 34, ALONG = 62, STROLLS = 12
const LEGS = 0.6
/** Seconds up onto the glass, and down; and between two blows. */
const LEAP = 0.42, EVERY: Readonly<Partial<Record<GlassKind, number>>> = { bites: 1.15, pushes: 1.3, thumps: 1, spits: 1.6 }

interface Going { key: string; test: boolean; t: number; /** Seconds since it was gone by; null while it is not. */ past: number | null; up: number; blow: number; speed: number; /** Along the glass, metres from its first end. */ m: number; /** How far over the glass it is, 0 to 1 and on; and on its way home over it. */ hopped: number | null; home: number | null; from: 1 | -1; does: GlassKind }

/** The middle line of a tunnel in metres: its length, a place along it, and what is nearest to a point. */
export interface Line {
  readonly long: number
  at(m: number): { readonly x: number; readonly z: number; readonly dx: number; readonly dz: number; readonly h: number }
  near(x: number, z: number): { readonly m: number; readonly off: number }
}
const lines = new WeakMap<Tunnel, Line>()
export function lineOf(t: Tunnel): Line {
  let out = lines.get(t)
  if (out) return out
  const p = t.points.map((q) => ({ x: q.x * M, z: q.y * M, h: q.h })), s = [0]
  for (let i = 1; i < p.length; i++) s.push(s[i - 1]! + Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z))
  const long = s.at(-1)!
  out = {
    long,
    at(m) {
      const k = Math.min(long, Math.max(0, m))
      let i = 1
      while (i < p.length - 1 && s[i]! < k) i++
      const a = p[i - 1]!, b = p[i]!, l = Math.max(1e-6, s[i]! - s[i - 1]!), u = (k - s[i - 1]!) / l
      return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, h: a.h + (b.h - a.h) * u }
    },
    near(x, z) {
      let best = { m: 0, off: Infinity }
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1]!, b = p[i]!, ex = b.x - a.x, ez = b.z - a.z, l2 = Math.max(1e-9, ex * ex + ez * ez), u = Math.min(1, Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / l2)), ox = x - a.x - ex * u, oz = z - a.z - ez * u, d = Math.hypot(ox, oz)
        // Right of the way it goes is more than nothing.
        if (d < Math.abs(best.off)) best = { m: s[i - 1]! + (s[i]! - s[i - 1]!) * u, off: ex * oz - ez * ox >= 0 ? d : -d }
      }
      return best
    },
  }
  lines.set(t, out)
  return out
}

/** The side of a tunnel with more room for whoever lives there. */
const rooms = new WeakMap<Tunnel, 1 | -1>()
function roomySide(p: FbPen, t: Tunnel): 1 | -1 {
  let side = rooms.get(t)
  if (!side) {
    const line = lineOf(t), x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, span = sideOf(p) * M
    let sum = 0
    for (let i = 1; i < 8; i++) for (let k = 1; k < 8; k++) { const { off } = line.near(x0 + (span * i) / 8, z0 + (span * k) / 8); sum += Math.sign(off) * Math.min(20, Math.abs(off)) }
    rooms.set(t, (side = sum >= 0 ? 1 : -1))
  }
  return side
}

export interface AtGlass {
  /** The animal of a pen for this frame, moved and posed; null when nothing goes by and its own day goes on. */
  frame(p: FbPen, at: Stands, now: GlassNow, mood: Mood, life: number, page: number): AnimalPose | null
  /** A place its own day sends it to, brought to its own side of the glass and clear of it. */
  keeps(p: FbPen, t: Tunnel, to: { readonly x: number; readonly z: number }): { x: number; z: number }
  does(pen: number): GlassKind | null
  knocks(): readonly Knock[]
  begin(): void
  /** The pens that have glass in this frame: what it kept of any other is let go. */
  only(pens: ReadonlySet<number>): void
}

export function createAtGlass(): AtGlass {
  const all = new Map<number, Going>(), lets = new Map<number, number>()
  let knocks: Knock[] = [], turn = 0
  const clear = (p: FbPen, x: number, z: number, inset: number): { x: number; z: number } => {
    const x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, span = sideOf(p) * M, keep = (v: number, a: number): number => Math.min(a + span - inset, Math.max(a + inset, v))
    return { x: keep(x, x0), z: keep(z, z0) }
  }
  /** `off` metres to `side` of a place of the line. */
  const beside = (line: Line, m: number, side: number, off: number): { x: number; z: number } => { const q = line.at(m); return { x: q.x - q.dz * side * off, z: q.z + q.dx * side * off } }

  const keeps: AtGlass['keeps'] = (p, t, to) => {
    const line = lineOf(t), side = roomySide(p, t), [, wide] = animalRoom(p.species), least = TUNNEL.halfM + wide + 2, { m, off } = line.near(to.x, to.z), own = off * side
    if (own >= least) return { x: to.x, z: to.z }
    // From the other side, as far off on its own; from too near, a step away.
    const q = clear(p, ...((s) => [s.x, s.z] as const)(beside(line, m, side, Math.max(least, own < 0 ? -own : least))), wide + 2)
    return Math.abs(line.near(q.x, q.z).off) >= least - 4 ? q : clear(p, ...((s) => [s.x, s.z] as const)(beside(line, line.long / 2, side, least + 4)), wide + 2)
  }

  return {
    keeps,
    begin() { knocks = [] },
    only(pens) { for (const id of all.keys()) if (!pens.has(id)) all.delete(id); for (const id of lets.keys()) if (!pens.has(id)) lets.delete(id) },
    knocks: () => knocks,
    does: (pen) => all.get(pen)?.does ?? null,
    frame(p, at, now, mood, life, page) {
      const line = lineOf(now.tunnel), { from, to } = now.tunnel, squares = to - from, metres = (s: number): number => ((s - from) / Math.max(1e-6, squares)) * line.long
      const worn = turnsBack(now.worn), side = roomySide(p, now.tunnel)
      lets.set(p.id, Math.max(0, (lets.get(p.id) ?? 0) - life))
      if (now.blinds) { all.delete(p.id); return null }
      // Who comes in next, or is in it.
      const lead = (q: Passer): number => (q.way > 0 ? from - q.s : q.s - to), comes = now.by.filter((q) => { const l = lead(q); return l < q.v * (now.does === 'stoops' ? COMES * 1.7 : COMES) && (q.way > 0 ? q.s < to + 0.2 : q.s > from - 0.2) }).sort((a, b) => lead(a) - lead(b))
      let g = all.get(p.id)
      // The glass was laid with it on the narrow side, and the first train is there already: it does not walk through that.
      if (!g && line.near(at.x, at.z).off * side < 0) Object.assign(at, keeps(p, now.tunnel, at))
      const held = g && comes.find((q) => q.key === g!.key), next = held ?? (g && g.past === null ? undefined : comes.find((q) => q.test || !(lets.get(p.id)! > 0)))
      if (next && (!g || g.key !== next.key)) all.set(p.id, (g = { key: next.key, test: next.test === true, t: 0, past: null, up: g?.up ?? 0, blow: 0, speed: g?.speed ?? 0, m: line.near(at.x, at.z).m, hopped: null, home: null, does: now.does, from: (Math.sign(line.near(at.x, at.z).off) || side) as 1 | -1 }))
      if (!g) return null
      const seconds = g.test ? page : life
      if (!next && g.past === null) { g.past = 0; if (now.cable) lets.set(p.id, LETS[0] + ((turn = (turn * 7 + 3) % 11) / 10) * LETS[1]) }
      if (g.past !== null) g.past += seconds
      g.t += seconds

      const [long, wide] = animalRoom(p.species), its = next ? metres(next.s) : g.m, way = next?.way ?? 1, inside = next !== undefined && its > 0 && its < line.long, mid = line.long / 2
      const small = p.species === 'velociraptor' || p.species === 'dilophosaurus' || p.species === 'gallimimus'
      /** Walks or runs it to a place, and turns it as it goes; how fast it went. */
      const goes = (x: number, z: number, most: number, facing: number | null): boolean => {
        const dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, dz), go = d > 0.4 ? Math.min(d, most * seconds) : 0
        if (go > 0) { at.x += (dx / d) * go; at.z += (dz / d) * go }
        g!.speed += ((seconds > 0 ? go / seconds : 0) - g!.speed) * Math.min(1, seconds * 14)
        const moving = go > 0 && d > 1.2, wants = moving ? Math.atan2(dx, dz) : facing ?? at.facing, by = Math.atan2(Math.sin(wants - at.facing), Math.cos(wants - at.facing)), most_ = whirlsAt(p.species) * seconds
        at.facing += Math.max(-most_, Math.min(most_, by))
        return moving
      }
      const pose = (clip: ClipName, time = g.t, y = 0): AnimalPose => ({ x: at.x, z: at.z, facing: at.facing, clip, held: true, time, ...(y ? { y } : {}) })
      const done = (): null => { all.delete(p.id); return null }
      const knock = (m: number, y: number): void => { const q = line.at(m); knocks.push({ pen: p.id, how: now.does, x: q.x, z: q.z, y }) }
      const watch = (m: number): number => { const q = line.at(m); return Math.atan2(q.x - at.x, q.z - at.z) }

      if (worn && g.up <= 0) {
        // It has gone as far from it as its home lets it, and looks the other way.
        if (g.past !== null && g.past > AFTER) return done()
        const q = clear(p, ...((s) => [s.x, s.z] as const)(beside(line, mid, side, 400)), long + 2), back = Math.atan2(q.x - line.at(mid).x, q.z - line.at(mid).z)
        return pose(goes(q.x, q.z, STROLLS, back) ? 'walk' : 'idle')
      }
      if (mood === 'asleep') return done()
      if (mood === 'fed') {
        // Full: it comes to the glass when it likes, and chews at them.
        if (g.past !== null && g.past > AFTER) return done()
        const q = beside(line, mid, side, TUNNEL.halfM + long * 0.95)
        return pose(goes(q.x, q.z, STROLLS, watch(mid)) ? 'walk' : inside ? 'eat' : 'idle')
      }

      switch (now.does) {
        case 'leaps': {
          // Along the roof over the middle of it, from a little inside one gate to a little before the other.
          const end = Math.min(16, line.long * 0.24), ahead = Math.min(line.long - end, Math.max(end, its + way * 7)), first = way > 0 ? end : line.long - end
          const on = inside && (way > 0 ? its > end * 0.4 && its < line.long - end * 0.3 : its < line.long - end * 0.4 && its > end * 0.3)
          if (on || g.up > 0) {
            const was = g.up
            g.up = Math.min(1, Math.max(0, g.up + ((on ? 1 : -1) * seconds) / LEAP))
            if (on && was < 1 && g.up >= 1) knock(g.m, ROOF)
            if (on) { const d = ahead - g.m, go = Math.sign(d) * Math.min(Math.abs(d), ALONG * seconds); g.m += go }
            const q = line.at(g.m), down = beside(line, g.m, side, TUNNEL.halfM + wide + 5), u = g.up, ease = u * u * (3 - 2 * u)
            at.x = down.x + (q.x - down.x) * ease
            at.z = down.z + (q.z - down.z) * ease
            const wants = Math.atan2(q.dx * way, q.dz * way), by = Math.atan2(Math.sin(wants - at.facing), Math.cos(wants - at.facing)), most = whirlsAt(p.species) * 1.6 * seconds
            at.facing += Math.max(-most, Math.min(most, by))
            const y = (ROOF + Math.max(0, q.h - TUNNEL.railM)) * ease + Math.sin(u * Math.PI) * 3.5
            // Its own leap throws it many lengths, at the size the plan draws it: its legs run, and the height is this one's.
            return pose('run', g.t * LEGS * 1.5, y)
          }
          if (g.past !== null) return g.past > AFTER ? done() : (goes(at.x, at.z, 0, watch(its)), pose('warn'))
          const q = beside(line, first, side, TUNNEL.halfM + wide + 5)
          g.m = first
          return pose(goes(q.x, q.z, HURRIES, Math.atan2(line.at(first).dx * way, line.at(first).dz * way)) ? 'run' : 'listen', g.t * LEGS)
        }
        case 'hops': {
          // Beside it at its own pace, over it at the middle, and on along the other side; home over it again before its day goes on.
          const far = TUNNEL.halfM + wide + 3
          const over = (k: number, m0: number, m1: number, side0: number): AnimalPose => {
            const a = beside(line, m0, side0, far), b = beside(line, m1, -side0, far)
            at.x = a.x + (b.x - a.x) * k; at.z = a.z + (b.z - a.z) * k; at.facing = Math.atan2(b.x - a.x, b.z - a.z)
            return pose('run', g.t * LEGS * 1.4, Math.sin(k * Math.PI) * HOP)
          }
          const step = seconds / 0.75, half = (was: number, is: number): void => { if (was < 0.5 && is >= 0.5) knock(mid, ROOF) }
          if (g.home !== null) {
            const was = g.home
            g.home += step
            half(was, g.home)
            if (g.home < 1) return over(g.home, mid, mid, -g.from)
            Object.assign(at, beside(line, mid, g.from, far))
            return done()
          }
          if (g.hopped === null && inside && (way > 0 ? its > mid - 8 : its < mid + 8)) g.hopped = 0
          if (g.hopped !== null && g.hopped < 1) { const was = g.hopped; g.hopped += step; half(was, g.hopped); if (g.hopped < 1) return over(g.hopped, mid - way * 4, mid + way * 12, g.from) }
          if (g.past !== null && g.past > AFTER) { if (g.hopped === null) return done(); g.home = 0 }
          const q = beside(line, g.past !== null ? mid : Math.min(line.long - 12, Math.max(12, its + way * 6)), g.hopped === null ? g.from : -g.from, far)
          return pose(goes(q.x, q.z, 52, watch(its)) ? 'run' : 'warn', g.t * LEGS * 1.3)
        }
        default: {
          // To the middle of it, or where it is nearest: each stands to the glass in its own way, and strikes as they go by.
          const back = now.does === 'thumps', reach = { bites: TUNNEL.halfM + long * 0.36, spits: TUNNEL.halfM + long * 1.25, pushes: TUNNEL.halfM + long * 0.86, thumps: TUNNEL.halfM + long * 0.72, stoops: TUNNEL.halfM + long * 0.62 }[now.does as 'bites'] ?? TUNNEL.halfM + long
          if (g.past !== null && g.past > AFTER) return done()
          const every = EVERY[now.does] ?? 0, near = inside && Math.abs(its - mid) < line.long * 0.42, k = every ? (g.blow % every) / every : 0
          const lean = now.does === 'pushes' && near ? Math.sin(k * Math.PI) * 3.2 : 0, q = beside(line, mid, side, reach - lean), moving = goes(q.x, q.z, small ? HURRIES : HURRIES * (now.does === 'stoops' ? 0.62 : 0.8), watch(mid) + (back ? Math.PI : 0))
          if (moving && Math.hypot(q.x - at.x, q.z - at.z) > 6) return pose(now.does === 'pushes' ? 'run' : small ? 'run' : 'walk', g.t * (small ? LEGS : 1.3))
          if (near && every) { const was = Math.floor(g.blow / every + 0.5); g.blow += seconds; if (Math.floor(g.blow / every + 0.5) > was) knock(mid, now.does === 'bites' ? ROOF : 4) } else g.blow = 0
          switch (now.does) {
            case 'bites': return near ? pose('attack', k * 1) : pose('roar')
            case 'spits': return near && k > 0.45 ? pose('attack', (k - 0.45) * 1.2) : pose('warn')
            case 'pushes': return near ? pose('charge', 0.5 + k * 0.5) : pose('warn')
            case 'thumps': return near ? pose('attack', 0.6 * (1 - k)) : pose('warn')
            case 'stoops': return pose('eat', inside || g.t > 1 ? 0.9 + Math.sin(g.t * 0.9) * 0.12 : g.t)
            default: return pose(near ? 'warn' : 'idle')
          }
        }
      }
    },
  }
}
