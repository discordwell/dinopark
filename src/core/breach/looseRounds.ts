/**
 * lane/no-screen, 2026-12-22 (R238): the revolver's rounds lying in the night (LOOSE): by the guard post on the first walk,
 * by the jobs the gate waits for, by a wreck, by the town's gate and in the rooms of an area's heart; each on open ground beside the thing, where you come to it, and in
 * nobody's way; by a terminal in its room, and in a house on its floor (`liesAt`). Laid once, from the level alone (`withNoScreen`), the same on every machine.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import { LOOSE } from '../data/ownHands.ts'
import { FINDS } from '../data/journey.ts'
import { ROOM } from '../data/room.ts'
import { levelColliders } from '../../level/geometry.ts'
import { collidersIn } from '../geom/colliders.ts'
import { shapeBounds, signedDistance } from '../geom/shapes.ts'
import { createRng } from '../rng.ts'
import { moveCircle } from '../geom/move.ts'
import { add, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { floorAt, groundAt, worldOf } from '../ground/world.ts'
import { builtColliders, inArea } from '../../level/built.ts'
import { furnitureOf } from './roomFurniture.ts'
import { clearBelow, depthUnder } from './roomPlace.ts'
import { doorRelaysOf } from './power.ts'
import { isStair, onStair } from '../land/stair.ts'
import { withKiosks } from './kiosks.ts'
import { lampsNow } from './handLamp.ts'
import { chestOf, inChests } from './keeperChest.ts'

/** Whether rounds can lie at `p`, seen and walked to from `from`: on the site, nothing within a hand's width that stops a walk, nothing between. */
function lies(level: BreachLevel, p: Vec2, from: Vec2): boolean {
  if (cellOfWorld(p, level.cellWorldMetres) === null) return false
  const set = levelColliders(level)
  const r = 0.45
  if (collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove).some((c) => signedDistance(c.shape, p).distance < r)) return false
  return !moveCircle(set, from, sub(p, from), 0.2).touched
}

/** The night's loose rounds, in the order their ids run. */
export function layLooseRounds(level: BreachLevel): readonly LooseRounds[] {
  const way = level.way
  if (way === undefined) return []
  const out: LooseRounds[] = []
  const [near, far] = LOOSE.offMetres
  /** The first of `spots` where `n` rounds can lie, a carton when there are as many as one holds. */
  const lay = (n: number, spots: readonly { readonly at: Vec2; readonly from: Vec2 }[]): void => {
    if (n <= 0) return
    const spot = spots.find((s) => lies(level, s.at, s.from))
    if (spot === undefined) return
    out.push({ id: out.length, at: spot.at, facing: (out.length * 2.399) % (2 * Math.PI), what: n >= LOOSE.box ? 'box' : 'rounds', rounds: n })
  }
  // Before his feet as control comes back at the guard post, so that the first thing he sees of his left hand is that it goes out to something and E takes it (R369;
  // far-5 learned at 810 s that the hand is the sign of use: "it was never told"). Where nothing can lie there, on the first walk, a little to the side of the way he faces.
  const back = way.checkpoint.back
  if (back !== null) lay(LOOSE.firstWalk, [[1.5, -0.3], [1.5, 0.3], [1.9, -0.5], [1.9, 0.5], [4.2, -0.75], [4.2, 0.75], [3.2, -0.7], [5.5, -0.7], [2.4, 0]].map(([ahead, side]) => ({ at: add(back.at, add(scale(forward(back.yaw), ahead!), scale(right(back.yaw), side!))), from: back.at })))
  // By each job the gate waits for, before its box and to one side, seen from its lever; a terminal's in the room it stands in (till 2026-12-24 over it, in a pen's pit).
  doorRelaysOf(level).forEach((id, i) => {
    const r = level.relays.find((x) => x.id === id)!
    // A box's front is local +Z: the yaw that looks out of it.
    const out2 = (r.facing ?? 0) + Math.PI
    const stand = add(r.box, scale(forward(out2), 1.3)), room = r.zone === undefined ? undefined : level.rooms?.[r.zone]
    if (room !== undefined) {
      // From where he stands at its terminal, into the hall: which lies by its door, and not under its mast.
      const into = room.lever.facing + Math.PI
      const n = LOOSE.atJobs[i % LOOSE.atJobs.length]!
      const at = [near, far, 0.9].flatMap((m) => [1, -1].flatMap((s) => [0.4, 1.4, 2.4].map((f) => add(room.lever.at, add(scale(right(into), s * m), scale(forward(into), f)))))).find((p) => clearBelow(room, p))
      if (n > 0 && at !== undefined) out.push({ id: out.length, at, zone: r.zone!, facing: (out.length * 2.399) % (2 * Math.PI), what: n >= LOOSE.box ? 'box' : 'rounds', rounds: n })
      return
    }
    lay(LOOSE.atJobs[i % LOOSE.atJobs.length]!, [near, far].flatMap((m) => [1, -1].map((s) => ({ at: add(stand, add(scale(right(out2), s * m), scale(forward(out2), 0.4))), from: stand }))))
  })
  // By the wreck nearer the radio, on the radio's side of it; and by the town's gate, on the park's side.
  const { radio, wrecks } = way.airfield
  const wreck = [...wrecks].sort((a, b) => dist2(a.at, radio) - dist2(b.at, radio))[0]
  if (wreck !== undefined) {
    const to = sub(radio, wreck.at)
    const d = Math.max(1e-6, Math.sqrt(to.x * to.x + to.z * to.z))
    lay(LOOSE.atWreck, [3.4, 4.2, 5].filter((m) => m < d).map((m) => ({ at: add(wreck.at, scale(to, m / d)), from: radio })))
  }
  const gate = way.town
  lay(level.road === undefined ? LOOSE.atGate : LOOSE.atRoad, [3, -3, 4.5, -4.5, 1.5, -1.5].map((s) => ({ at: add(gate.at, add(scale(right(gate.gate.yaw), s), scale(forward(gate.gate.yaw), 0.6))), from: add(gate.at, scale(forward(gate.gate.yaw), 1.2)) })))
  // By whoever set a lamp down or lit a flare on his way (src/core/journey/finds.ts).
  for (const f of level.finds ?? []) if (FINDS.rounds[f.kind] > 0) lay(FINDS.rounds[f.kind], [0.8, -0.8, 1.2, -1.2].map((m) => ({ at: add(f.at, scale(right(f.facing), m)), from: add(f.at, scale(right(f.facing), m * 1.4)) })))
  // In the rooms of an area's heart, where its plan puts them (src/core/data/houses/hearts): a reason to go in.
  for (const { at, rounds } of level.houses?.cartridges ?? []) out.push({ id: out.length, at, facing: (out.length * 2.399) % (2 * Math.PI), what: rounds >= LOOSE.box ? 'box' : 'rounds', rounds })
  // On what stands in those rooms at the height of a hand: here and there one, not the same in every area.
  const bodies = builtColliders(level.houses?.houses ?? []), tops = bodies.flatMap((c) => {
    if (!/^built:.+:(cart|table):[\d.]+$/.test(c.id) || c.band === undefined) return []
    const { min, max } = shapeBounds(c.shape), mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, band = c.band
    // Toward the side a person comes to it by.
    const stops = (p: Vec2): boolean => bodies.some((q) => q !== c && q.blocksMove && q.band !== undefined && q.band.from < band.to && q.band.to > band.from + 0.5 && signedDistance(q.shape, p).distance < 0.38)
    const side = [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }].find((s) => !stops(add(mid, scale(s, (s.x === 0 ? max.z - min.z : max.x - min.x) / 2 + 0.6))))
    return side === undefined ? [] : [{ at: add(mid, scale(side, Math.max(0, (side.x === 0 ? max.z - min.z : max.x - min.x) / 2 - 0.22))), on: band.to }]
  })
  const rng = createRng(level.seed).fork('tops')
  // And in one area of two a roll of dressing on one more (R372): by the area's own chance (till R374 by the island's alone, so a night had one in each of its areas or in none).
  const hall = level.rooms?.find((r) => r.hall !== undefined)?.hall, rolls = hall !== undefined && createRng(level.seed).fork(`rolls:${hall}`).next() < LOOSE.onTops.rolls ? 1 : 0
  for (let n = 0; n < LOOSE.onTops.places + rolls && tops.length > 0; n++) {
    const [t] = tops.splice(rng.int(tops.length), 1), roll = n >= LOOSE.onTops.places
    out.push({ id: out.length, at: t!.at, on: t!.on, facing: (out.length * 2.399) % (2 * Math.PI), what: roll ? 'roll' : 'rounds', rounds: roll ? 0 : LOOSE.onTops.each })
  }
  // And under the lamp at the top of the tower by the stables' road, for whoever climbs up into its light (R374).
  for (const s of level.land?.stands.filter(isStair) ?? []) { const { at, high } = onStair(s); out.push({ id: out.length, at, on: groundAt(level, s.at) + high, facing: (out.length * 2.399) % (2 * Math.PI), what: 'rounds', rounds: LOOSE.onStair }) }
  return withRollBelow(level, withKiosks(level, out, (p) => lies(level, p, p)))
}

/** Where an area has no roll of dressing by its own chance, one lies in its keepers' room, before the shelf of them where that has one, else at the foot of its board (a player: "what are the medicine shelves for if nothing in them can be taken while I bleed?"). */
function withRollBelow(level: BreachLevel, out: readonly LooseRounds[]): readonly LooseRounds[] {
  const z = level.rooms?.findIndex((r) => r.hall !== undefined) ?? -1
  if (z < 0 || out.some((r) => r.what === 'roll')) return out
  // The hall's cupboard has one in its tin (keeperChest.ts).
  if (chestOf(level.rooms![z]!) !== undefined) return out
  const room = level.rooms![z]!, by = furnitureOf(room), piece = by.find((f) => f.kind === 'stores') ?? by.find((f) => f.kind === 'board')
  if (piece === undefined) return out
  const deep = piece.box === null ? 0 : Math.abs((piece.box.max.x - piece.box.min.x) * piece.front.x + (piece.box.max.z - piece.box.min.z) * piece.front.z), side = { x: -piece.front.z, z: piece.front.x }
  const at = [0.45, 0.7, 1].flatMap((m) => [0, 0.5, -0.5, 1, -1].map((s) => add(piece.at, add(scale(piece.front, deep + m), scale(side, s))))).find((p) => clearBelow(room, p) && out.every((r) => r.zone !== z || (r.at.x - p.x) * (r.at.x - p.x) + (r.at.z - p.z) * (r.at.z - p.z) > 0.5))
  return at === undefined ? out : [...out, { id: out.length, at, zone: z, facing: 0.7, what: 'roll', rounds: 0 }]
}

/**
 * How high they lie: on the ground, on the lowest floor of a house over it (a playtester of 2026-12-24 "found no loose rounds all night": a house's rounds lay under its
 * floor, by a metre and a half or by their own height), on the floor of a keepers' room.
 */
export function liesAt(level: BreachLevel, { at, zone, on }: Pick<LooseRounds, 'at' | 'zone' | 'on'>): number {
  if (on !== undefined) return on
  if (zone !== undefined) return -ROOM.floorDepthMetres - depthUnder(level, level.rooms![zone]!)
  const ground = groundAt(level, at)
  return !inArea(level, at) ? ground : Math.max(ground + HOUSE_PAVING, floorAt(worldOf(level), at, ground + LOWEST_FLOOR))
}
/** A house's paving is drawn so thick over the ground (data/houses/build.ts `ground`); its lowest floor, if it stands on legs, is no higher than this and a step. */
const HOUSE_PAVING = 0.03
const LOWEST_FLOOR = 1.3

/** The ids of what the fallen leave, over any the night itself lays. */
const LEFT_BY = 900

/** What lies loose now: the night's own, and beside each man who has fallen for you here what was in his hand. */
export function looseNow(level: BreachLevel, b: Pick<BreachState, 'hits' | 'tick'> & Partial<Pick<BreachState, 'hands' | 'rooms'>>): readonly LooseRounds[] {
  if (level.loose === undefined) return []
  const more = [...lampsNow(level, b), ...inChests(level, b)], laid = more.length === 0 ? level.loose : [...level.loose, ...more]
  const left = b.hits.flatMap((h): LooseRounds[] => {
    if (h.takenBy === 'player' || !h.died || h.fell === undefined || (h.tick as number) < 0 || (h.downAt ?? h.tick) > b.tick) return []
    const { at, yaw } = h.fell
    // On a floor or a bridge they lie on that, as he does (firstPersonView.ts). Till 2026-12-27 one who fell more than half a metre higher or lower than the player stood left nothing at all.
    const floor = h.feet === undefined || level.heights === undefined ? undefined : floorAt(worldOf(level), at, h.feet), over = floor !== undefined && floor > groundAt(level, at) + 0.15 ? { on: floor } : {}
    // 500 (playtest far-10, 2026-12-27, 3183 and 3195: "HIS GUN LIES UNDER MY HAND AND I CANNOT TAKE IT ... MINDED, WITH 0 ROUNDS, MORE THAN ANY OTHER FAULT"): his gun falls by his left as he lies (staff.ts, his last pose), and what was in it
    // lay on his other side, a metre and a half from it, where nobody looks. It lies by the gun's own breech, and his hand goes there.
    const beside = [-0.633, -0.85, -1.1, 0.75, 1.1].map((m) => add(at, scale(right(yaw), m))).find((p) => lies(level, p, at)) ?? at
    return [{ id: LEFT_BY + h.takenBy, at: beside, ...over, his: [at, add(at, scale(right(yaw), -0.633)), add(at, scale(right(yaw), 0.633))], facing: yaw, what: 'rounds', rounds: LOOSE.byTheFallen }]
  }).filter((r) => r.rounds > 0)
  return left.length === 0 ? laid : [...laid, ...left]
}

const dist2 = (a: Vec2, b: Vec2): number => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z)
