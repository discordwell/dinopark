/**
 * R386 (playtest day-4, on foot along the north road, its nearest to stopping in the whole night: "a long dark walk where nothing happens and no light I walk to has anything in it (a grandstand, a digger, a
 * chimney) ... My road is full of things that look like something"): a light one walks to out there has something at it. Of 237 that burned on 24 roads 18 had, till 2026-12-26. Now something lies at
 * each that burns, on the side he comes from: what somebody left a minute ago, still going, and some of it stops as he comes up to it (`StillKind`: five a road, none again on the next); a round; or small ones
 * asleep in its warmth. Where nothing lies the lamp is dead. None of it is explained. From the road's spec and its ground alone. Pure.
 */
import type { CampKind, CampOnRoad, Find, FindKind, RoadLabel, RoadSpec, RoadThingAt, StillKind } from '../../contract/journey.ts'
import { STILL_KINDS } from '../../contract/journey.ts'
import type { LandLevel, LandStand } from '../../contract/land.ts'
import { AT_LIGHTS as L, MARK_BOARD, MARK_NAMES, ROAD_LIES, type LampedMark } from '../data/journey.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { gapTo } from '../geom/shapes.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { isStair } from '../land/stair.ts'
import { createRng, type Rng } from '../rng.ts'
import type { LandEnds } from './landEnds.ts'
import type { Kept } from './roadLand.ts'
import type { Lies } from './roadLies.ts'
import { offLine, pointAlong, unit } from './roadLine.ts'
import { thingsOnRoad } from './roadThings.ts'

export interface AtLights { readonly land: LandLevel; readonly finds: readonly Find[]; readonly rounds: readonly Vec2[]; /** R432: what he had set there by day. */ readonly things: readonly RoadThingAt[] }

const shuffled = <T>(of: readonly T[], rng: Rng): T[] => { const out = [...of]; for (let i = out.length - 1; i > 0; i--) { const j = rng.int(i + 1); [out[i], out[j]] = [out[j]!, out[i]!] } return out }

const SOMEBODYS: Readonly<Record<CampKind, true>> = { kettle: true, gramophone: true, easel: true, kite: true }
/** What is still going on a road of the night and is nobody's in particular: dealt out over it, so that none of a road's is on the next. Without `camps` of its own a road is from before R432, and all ten are in the deal. */
export function stillsFor(spec: Pick<RoadSpec, 'seed' | 'camps' | 'built'>): readonly StillKind[] {
  const all = shuffled(STILL_KINDS, createRng(Math.floor(spec.seed / 16)).fork('still')), nth = Math.max(0, (spec.seed % 16) - 1)
  const [deck, n] = spec.camps === undefined ? [all, L.stills] : [all.filter((k) => !(k in SOMEBODYS)), L.nobodys]
  // Dealt as ever, so that a road keeps what it had but for what he has built.
  return Array.from({ length: n }, (_, i) => deck[(nth * n + i) % deck.length]!).filter((k) => !spec.built?.includes(k))
}

/** `taken`: what stands on the road already that is no part of its land: its huts, posts, jeeps and gates. */
export function atLights(spec: RoadSpec, lies: Lies, ends: LandEnds, land: LandLevel, taken: readonly Kept[]): AtLights {
  const rng = createRng(spec.seed).fork('lights'), lit = land.stands.filter((s) => s.lamp === true), sunk = land.ways.filter((w) => w.kind === 'stream' || w.id.startsWith('ditch')).map((w) => ({ half: w.half + (w.kind === 'stream' ? 3.4 : 0.6), line: w.at.map(([x, z]) => ({ x, z })) }))
  const offRoad = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d)), reach = (s: LandStand): number => s.radius + (s.half ?? 0)
  const nearest = (p: Vec2): { readonly at: Vec2; readonly along: number; readonly arm: number; readonly way: Vec2 } => {
    // Before the fork the arms are one way, told as the first one's; each is cut into its own lengths, and on a bend they lie some centimetres apart.
    const all = lies.lines.map((l, arm) => ({ arm, o: offLine(l, p) })), least = Math.min(...all.map((a) => a.o.d)), q = all.find((a) => a.o.d < least + 0.5)!, on = pointAlong(lies.lines[q.arm]!, q.o.along)
    return { at: on.at, along: q.o.along, arm: q.arm, way: on.along }
  }
  const open = (p: Vec2, by: LandStand): boolean => ends.inside(p) > L.room && offRoad(p) > ROAD_LIES.half + L.room && land.stands.every((s) => s === by || distance(s.at, p) > reach(s) + L.room) && taken.every((k) => distance(k.at, p) > k.radius + 0.4)
    && sunk.every((w) => offLine(w.line, p).d > w.half + 0.5) && land.lamps.every((l) => distance(l.at, p) > L.room) && land.runs.every((r) => gapTo({ kind: 'wall', a: r.a, b: r.b, thickness: 2 * r.half }, p.x, p.z) > L.room)
  const ground = groundOf(land), high = (p: Vec2): number => surfaceAt(ground, p.x, p.z)
  /** Whether one on the road sees over the ground to what lies at a place, from where he comes by it or a few steps before or after (looked at on the page: a telephone lay behind a hump of earth). */
  const shows = (p: Vec2): boolean => { const n = nearest(p), line = lies.lines[n.arm]!; return [0, -7, 7].some((m) => { const from = pointAlong(line, n.along + m).at, d = distance(from, p), eye = high(from) + 1.6, foot = high(p) + 0.35; for (let k = 1; k * 0.7 < d; k++) { const t = (k * 0.7) / d; if (high({ x: from.x + (p.x - from.x) * t, z: from.z + (p.z - from.z) * t }) > eye + (foot - eye) * t) return false } return true }) }
  /** Beside it, on the side of the road, in its light; beside the road where it stands over that. */
  const spotBy = (s: LandStand): { readonly at: Vec2; readonly facing: number } | null => {
    const road = nearest(s.at), over = distance(road.at, s.at) < 1, to = over ? { x: -road.way.z, z: road.way.x } : unit(sub(road.at, s.at)), base = exact.atan2(to.x, to.z)
    for (const sees of [true, false]) for (const out of L.off) for (const turn of over ? [0, Math.PI, 0.5, -0.5, Math.PI + 0.5, Math.PI - 0.5] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const a = base + turn, at = add(s.at, scale({ x: exact.sin(a), z: exact.cos(a) }, (over ? ROAD_LIES.half + 0.4 : s.radius) + out))
      if (open(at, s) && (!sees || shows(at))) { const from = nearest(at).at; return { at, facing: exact.atan2(from.x - at.x, from.z - at.z) } }
    }
    return null
  }
  // One can climb to the stair's lamp, and there are rounds under it (looseRounds.ts).
  const all = lit.flatMap((s) => { const spot = spotBy(s); return spot === null ? [] : [{ s, ...spot, ...((n) => ({ arm: n.arm, along: n.along }))(nearest(s.at)) }] }), places = all.filter((p) => !isStair(p.s))
  // R432: at the tall thing next to its gate, the stair too, lies what somebody had there in the evening; where there is no room by that, at the light nearest the gate. Those he comes to before the one he has left behind.
  const byStub = (s: LandStand): boolean => s.id.startsWith('stub:'), theirs = new Map<(typeof places)[number], CampOnRoad>()
  for (const camp of [...(spec.camps ?? [])].sort((a, b) => Number(a.by === spec.from) - Number(b.by === spec.from))) {
    // The way out of the gate he comes from is every arm's, and is told as the first one's.
    const arm = Math.max(0, spec.to.indexOf(camp.by)), gate = lies.ends[camp.by === spec.from ? 0 : arm + 1]!.at
    const near = all.filter((p) => p.arm === arm && !theirs.has(p) && !byStub(p.s)).sort((a, b) => Number(a.s.kind !== 'mark') - Number(b.s.kind !== 'mark') || distance(a.s.at, gate) - distance(b.s.at, gate))[0]
    if (near !== undefined) theirs.set(near, camp)
  }
  // As many as there is something for, each as far from the others as it can be, the first where he comes to it soonest.
  // R437: the lamps by which one sees what shuts a road burn, and something lies at them before any other.
  const nobodys = [...stillsFor(spec), ...L.others], most = theirs.size + Math.min(places.filter((p) => !theirs.has(p)).length, nobodys.length), kept: typeof places = [...theirs.keys(), ...places.filter((p) => byStub(p.s))]
  while (kept.length < most) {
    const gap = (p: (typeof places)[number]): number => (kept.length === 0 ? -p.along : Math.min(...kept.map((k) => distance(k.at, p.at))))
    kept.push(places.filter((p) => !kept.includes(p)).reduce((a, b) => (gap(b) > gap(a) ? b : a)))
  }
  const deck: (FindKind | 'rounds')[] = nobodys.slice(0, most - theirs.size), finds: Find[] = [], rounds: Vec2[] = []
  const order = shuffled(deck, rng)
  kept.sort((a, b) => a.along - b.along || a.arm - b.arm).forEach((p) => { const { at, facing } = p, camp = theirs.get(p), what = camp?.kind ?? order.shift()!; if (what === 'rounds') rounds.push(at); else finds.push({ kind: what, at, facing, ...(camp?.over ? { over: true as const } : {}) }) })
  const burns = new Set([...kept.map((k) => k.s.id), ...lit.filter((s) => isStair(s) || byStub(s)).map((s) => s.id)])
  const his = thingsOnRoad({ spec, lies, ends, land, taken, finds }, [...theirs].map(([{ at, facing }, camp]) => ({ camp, at, facing })))
  return { finds, rounds, things: his.things, land: { ...his.land, stands: his.land.stands.map((s) => { if (s.lamp !== true || burns.has(s.id)) return s; const { lamp: _l, ...dead } = s; return dead }) } }
}

/** The keepers' boards at the feet of its tall things (MARK_NAMES), on the side of the road and clear of what lies at their lights. */
export function labelsOf(lies: Lies, land: LandLevel, taken: readonly Vec2[]): readonly RoadLabel[] {
  return land.stands.flatMap((s): RoadLabel[] => {
    const text = s.kind === 'mark' ? MARK_NAMES[(s.look?.of ?? s.of) as LampedMark] : undefined
    if (text === undefined) return []
    const o = lies.lines.map((l) => ({ l, o: offLine(l, s.at) })).sort((a, b) => a.o.d - b.o.d)[0]!, road = pointAlong(o.l, o.o.along), to = unit(sub(road.at, s.at)), base = exact.atan2(to.x, to.z)
    /** How far its face is turned to him nine metres before it on his way, and beside it: from both of them it is read. */
    const reads = (at: Vec2, to: number): number => [-9, 0].reduce((n, m) => { const eye = pointAlong(o.l, Math.max(0, o.o.along + m)).at; return n + Math.abs((eye.x - at.x) * exact.cos(to) - (eye.z - at.z) * exact.sin(to)) / Math.max(1e-6, distance(eye, at)) }, 0)
    for (const off of MARK_BOARD.off) {
      const free = [0.8, -0.8, 1.2, -1.2, 0.3, -0.3, 1.7, -1.7].map((turn) => add(s.at, scale({ x: exact.sin(base + turn), z: exact.cos(base + turn) }, s.radius + off))).filter((at) => !(lies.lines.some((l) => offLine(l, at).d < ROAD_LIES.half + MARK_BOARD.room) || taken.some((p) => distance(p, at) < 2.6) || land.stands.some((q) => q !== s && distance(q.at, at) < q.radius + (q.half ?? 0) + MARK_BOARD.room) || land.lamps.some((l) => distance(l.at, at) < 1.5)))
      if (free.length === 0) continue
      // It is drawn as a pointer, and points at its thing: along the road half of them pointed away from it, and he never learnt that the tower beside the board was the blind (2027-01-02).
      return [free.map((at) => ({ at, text, to: exact.atan2(s.at.x - at.x, s.at.z - at.z) })).reduce((p, q) => (reads(q.at, q.to) > reads(p.at, p.to) + 1e-9 ? q : p))]
    }
    return []
  })
}
