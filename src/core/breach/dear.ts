/**
 * R381: the animal he has done most for in an area of his that he has seen to, behind the area's shut gate by the road (journey/shutGates.ts; data/dear.ts). As he comes near, with nothing after him and nothing
 * that hunts about, it comes to the inner side of the fence nearest to him and stands there, goes along with him if he goes along it, and breathes at him. It wants nothing and does nothing. It goes as he goes,
 * and at once from a shot or when something hunts him. Once a night (journey/areas.ts comesOn). While it stands there and he by the fence, no hunter sees him. In a night from before 2026-12-28 it is of an area
 * the night does not go through, once for each, and it calls to him first, out of the dark.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { DearNight, ShutGate } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { DEAR, SHUT_GATE } from '../data/dear.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, right, scale, type Vec2 } from '../geom/vec2.ts'
import { byGate, inGateFrame, lampsOf, nearEnd, sidesOf } from '../journey/shutGates.ts'
import { heartUp } from './aid.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { nothingAfterHim } from './mapNight.ts'

const S = SHUT_GATE
/** Where it stands in the dark till he comes: some way behind the fence, not behind the gate's leaves, on the side he comes by from where he set out (played by hand: from the other end of its ground it took fifteen seconds, and he had gone). */
const waitsAt = (g: ShutGate): { readonly at: Vec2; readonly facing: number } => {
  if (g.near !== true) { const at = byGate(g, g.from * (S.wing + 3), -DEAR.waits); return { at, facing: toward(at, byGate(g, -g.from * S.half, -S.deep)) } }
  // Behind the place where it will stand, turned half to the fence and half the way it will go, so that it has little to turn.
  const at = byGate(g, nearEnd(g) - g.from * Math.max(DEAR.by.waits, halfOf(g)), -DEAR.waits)
  return { at, facing: toward(at, byGate(g, nearEnd(g) - g.from * (halfOf(g) + 12), 0)) }
}
/** So far inside the fence the middle of its body goes and stands: its head is over it, or, a small one's, its side by it. */
const halfOf = (g: ShutGate): number => (g.small === true ? DEAR.by.small.inside : Math.min(S.deep / 2 - 1, longOf(g) / 2 + DEAR.inside))
const longOf = (g: ShutGate): number => assetSpec(SPECIES[g.dear!.species].asset).size[2]
/** An entity's facing that looks from one place to another. */
const toward = (from: Vec2, to: Vec2): number => exact.atan2(to.x - from.x, to.z - from.z)

/** How each stands: as the state has it, or as it stood before he had come by. */
export const dearsOf = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'dears'>): readonly DearNight[] =>
  b.dears ?? (level.road?.shut ?? []).flatMap((g, gate): DearNight[] => (g.dear === undefined ? [] : [{ gate, does: 'waits', since: 0 as DearNight['since'], ...waitsAt(g) }]))

/** The place of the fence, inside it, that is nearest to him: where its head is over it; never behind the leaves of the gate, which hide it. */
export function placeBy(g: ShutGate, you: Vec2): Vec2 {
  const half = halfOf(g), p = inGateFrame(g, you), [left, right] = sidesOf(g), [front, back] = [S.front - half, -S.deep + half]
  const clamp = (v: number, a: number, b: number): number => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v))
  // One he only goes by keeps a little before him: it comes up to where it would be by as much later.
  const x = clamp(p.x - (g.near === true ? g.from * DEAR.by.lead : 0), left + half, right - half), z = clamp(p.z, back, front)
  // A small one goes with him from lamp to lamp, for between them nobody sees it, and on from the last once he is past that.
  const stops = g.small === true ? lampsOf(g).map((l) => l.x + g.from * S.small.by) : [], last = stops.at(-1)
  if (last !== undefined && (p.x - last) * g.from > -S.small.past) { const next = p.x - g.from * S.small.lead; return byGate(g, stops.reduce((m, s) => (Math.abs(s - next) < Math.abs(m - next) ? s : m)), z) }
  if (p.z <= S.front || Math.abs(x) >= S.wing + 1.5) return byGate(g, x, z)
  // Who goes by has it past the gate as he is: it sets out for the far end behind the leaves as he comes before them.
  return byGate(g, (g.near === true ? -g.from : p.x < 0 ? -1 : 1) * clamp(S.wing + 2, 0, S.half - 1), z)
}
/** How far he is from its fence, outside it. */
export const offFence = (g: ShutGate, you: Vec2): number => { const p = inGateFrame(g, you), [left, right] = sidesOf(g); return exact.hypot2(Math.max(0, left - p.x, p.x - right), Math.max(0, p.z - S.front, -S.deep - p.z)) }

/** Whether it stands at its fence and he by it: no hunter sees him then. */
export const inItsPeace = (level: BreachLevel, b: BreachState): boolean => b.dears?.some((d) => { const g = level.road?.shut?.[d.gate]; return g !== undefined && (d.does === 'stands' || (d.does === 'comes' && d.came !== undefined)) && offFence(g, b.player.at) <= DEAR.peace }) === true

/** Turned a little toward `to`, no faster than a body turns. */
function turnedTo(from: number, to: number): number {
  const off = exact.atan2(exact.sin(to - from), exact.cos(to - from)), most = 1.7 * TICK_SECONDS
  return from + Math.max(-most, Math.min(most, off))
}

export function stepDears(level: BreachLevel, b: BreachState, shot: boolean): BreachState {
  const gates = level.road?.shut
  if (gates === undefined || !gates.some((g) => g.dear !== undefined)) return b
  const was = dearsOf(level, b), now = was.map((d) => (gates[d.gate]?.dear === undefined || d.does === 'gone' ? d : stepped(level, gates[d.gate]!, d, b, shot)))
  return b.dears !== undefined && now.every((d, i) => d === was[i]) ? b : { ...b, dears: now }
}

/** Whether anything that hunts is near him or near it, on his heels or not: so nothing comes up to him unseen while he stands in its peace. */
const hunterBy = (b: BreachState, it: Vec2): boolean => bigOneNear(b) || b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && a.gone === undefined && Math.min(distance(a.at, b.player.at), distance(a.at, it)) < DEAR.by.shuns)

/**
 * Behind an entrance of a zone he has seen to: without a call, he sees it or he does not. It is at the near end of its fence before him, goes the length of it beside him, and looks after him. It has come once it has been beside him; one that
 * something drove off before that comes on a later road.
 */
function goesAlong(level: BreachLevel, g: ShutGate, d: DearNight, b: BreachState, shot: boolean): DearNight {
  const you = b.player.at, away = offFence(g, you), onFoot = b.player.jeep === undefined && b.leaving === undefined, flees = shot || !nothingAfterHim(b) || hunterBy(b, d.at), by = DEAR.by
  if (d.does === 'waits') return away > by.comes || !onFoot || flees || heartUp(level, b) ? d : { ...d, does: 'comes', since: b.tick }
  if (d.does === 'goes' || d.does === 'runs') {
    const home = waitsAt(g).at, does = shot ? 'runs' : d.does
    return distance(d.at, home) < 0.6 ? { ...d, does: 'gone', since: b.tick } : goesOn(g, does === d.does ? d : { ...d, does, since: b.tick }, home, does === 'runs' ? DEAR.pace.runs : DEAR.pace.walks)
  }
  if (flees) return { ...d, does: 'runs', since: b.tick }
  if (away > by.leaves || !onFoot || (d.came !== undefined && b.tick - d.came > DEAR.stays * TICK_HZ)) return { ...d, does: 'goes', since: b.tick }
  const to = placeBy(g, you), left = distance(d.at, to)
  if (d.does === 'stands') return left > by.along ? { ...d, does: 'comes', since: b.tick } : turnsRound(g, d, looksFrom(g, d.at, you))
  const at = left < DEAR.along && d.came === undefined ? { ...d, came: b.tick } : d
  // Behind the gate, where it is on its way to the far end, it does not leave him behind.
  const before = (inGateFrame(g, you).x - inGateFrame(g, d.at).x) * g.from > by.lead + 0.7
  // It stands once it is there and slow; or it has gone a step too far, or the place has moved, and it is all but standing.
  return (left < 0.12 && (d.pace ?? 0) < 0.8) || (left < by.along && (d.pace ?? 0) < 0.3) ? { ...at, does: 'stands', since: b.tick, pace: 0, turns: true } : goesOn(g, at, to, before ? by.waitsFor : g.small === true ? by.small.pace : by.pace)
}
/** How it stands that looks at him: straight to him while he comes and once he has gone, and turned the way it goes while he is abreast; a small one with its side to him. Its head is on him all the while (game/horror/beast.ts, index.ts). */
function looksFrom(g: ShutGate, at: Vec2, you: Vec2): number {
  const { turned, turnsBy: [from, by], small } = DEAR.by, to = toward(at, you), on = toward(at, add(at, scale(right(g.yaw), -g.from))), short = Math.abs(inGateFrame(g, you).x - inGateFrame(g, at).x)
  return to + (exact.sin(on - to) >= 0 ? 1 : -1) * (g.small === true ? small.turned : turned * Math.max(0, Math.min(1, (from - short) / (from - by))))
}
const wrapped = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
/** Its facing a tick on, as it turns toward `to`: the longer it is the slower, and slower still as it comes there. */
function turning(g: ShutGate, d: DearNight, to: number): number {
  const T = DEAR.by.turn, most = Math.max(T.least, Math.min(T.most, T.length / longOf(g)))
  return d.facing + Math.max(-most, Math.min(most, wrapped(to - d.facing) * T.eases)) * TICK_SECONDS
}
/** Standing, it lets him go by with its head alone till he is so far round, and then turns after him. */
function turnsRound(g: ShutGate, d: DearNight, to: number): DearNight {
  const off = Math.abs(wrapped(to - d.facing)), { turns: _, ...still } = d
  if (off < DEAR.by.turn.till || (d.turns !== true && off < DEAR.by.turn.from)) return d.turns === true ? still : d
  return { ...d, facing: turning(g, d, to), turns: true }
}
/** A tick of its way, no faster than `most`: it goes where it looks, comes round to its way as it goes, gathers pace, and loses it again so that it stands as it comes there. */
function goesOn(g: ShutGate, d: DearNight, to: Vec2, most: number): DearNight {
  const P = DEAR.by.gathers, { turns: _, ...on } = d, way = toward(d.at, to), left = distance(d.at, to), facing = turning(g, d, way), off = Math.abs(wrapped(way - facing))
  const wants = off > 1.2 ? 0 : Math.min(most, Math.max(P.least, Math.sqrt(1.6 * P.loses * left))) * exact.cos(off), had = d.pace ?? 0, pace = had + Math.max(-P.loses * TICK_SECONDS, Math.min(P.gains * TICK_SECONDS, wants - had)), go = pace * TICK_SECONDS
  // Close by it goes to the place itself, or it would go round it; and nowhere through the fence.
  const as = left < P.near && off < 1.2 ? way : facing, p = inGateFrame(g, { x: d.at.x + exact.sin(as) * go, z: d.at.z + exact.cos(as) * go })
  return { ...on, facing, at: byGate(g, p.x, Math.min(S.front - 1.2, Math.max(-S.deep + 1, p.z))), pace }
}

function stepped(level: BreachLevel, g: ShutGate, d: DearNight, b: BreachState, shot: boolean): DearNight {
  if (g.near === true) return goesAlong(level, g, d, b, shot)
  const you = b.player.at, away = offFence(g, you), onFoot = b.player.jeep === undefined && b.leaving === undefined
  if (d.does === 'waits') {
    if (away > DEAR.calls || !onFoot || shot || !nothingAfterHim(b) || heartUp(level, b)) return d
    if (d.called === undefined) return { ...d, called: b.tick }
    return away <= DEAR.comes && b.tick - d.called > 1.5 * TICK_HZ ? { ...d, does: 'comes', since: b.tick } : d
  }
  const home = waitsAt(g), to = d.does === 'goes' || d.does === 'runs' ? home.at : placeBy(g, you), left = distance(d.at, to)
  if (d.does === 'goes' || d.does === 'runs') {
    if (left < 0.6) return { ...d, does: 'gone', since: b.tick }
    return walked(d, to, shot ? 'runs' : d.does, b)
  }
  if (shot || !nothingAfterHim(b)) return { ...d, does: 'runs', since: b.tick, came: d.came ?? b.tick }
  if (away > DEAR.leaves || !onFoot || (d.came !== undefined && b.tick - d.came > DEAR.stays * TICK_HZ)) return { ...d, does: 'goes', since: b.tick, came: d.came ?? b.tick }
  if (d.does === 'stands') return left > DEAR.along ? { ...d, does: 'comes', since: b.tick } : { ...d, facing: turnedTo(d.facing, toward(d.at, you)) }
  return left < 0.35 ? { ...d, does: 'stands', since: b.tick, came: d.came ?? b.tick } : walked(d, to, 'comes', b)
}

/** A step of its way: it turns to it first, and goes once it looks that way. */
function walked(d: DearNight, to: Vec2, does: DearNight['does'], b: BreachState): DearNight {
  const way = toward(d.at, to), facing = turnedTo(d.facing, way), off = Math.abs(exact.atan2(exact.sin(way - facing), exact.cos(way - facing)))
  const left = distance(d.at, to), go = off > 0.9 ? 0 : Math.min(left, (does === 'runs' ? DEAR.pace.runs : DEAR.pace.walks) * TICK_SECONDS)
  const at = left < 1e-6 ? to : { x: d.at.x + ((to.x - d.at.x) * go) / left, z: d.at.z + ((to.z - d.at.z) * go) / left }
  return { ...d, at, facing, ...(does === d.does ? {} : { does, since: b.tick }) }
}

/** The areas whose animal has come to him on this road. */
export const metOnRoad = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'dears'>): readonly ShutGate['area'][] => (b.dears ?? []).flatMap((d) => (d.came === undefined ? [] : level.road?.shut?.[d.gate]?.area ?? []))
