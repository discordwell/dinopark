/** Unit `breach-animals`. The actors and the headline when the breach starts, and where each pen is. */
import { onOwnSide } from '../tunnels.ts'
import type { Actor, HeadlineState } from '../../../contract/breach.ts'
import type { PackId, PenId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../../contract/level.ts'
import type { HunterIs } from '../../../contract/journey.ts'
import { FODDER, LONG, STANDS_CLEAR } from '../../data/animals.ts'
import { PACKS, SPECIES } from '../../data/species.ts'
import { actorId, cellCentreWorld } from '../../ids.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { holderSpot, keptPenOf, layAt, onRound } from '../roomPlace.ts'
import { grazesAt } from './herd.ts'
import { deepIn, edgeAcross } from './longBody.ts'
import { prowlStart, roundOf } from './prowlRounds.ts'
import { openNear } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'

/** Whether an exhibit's animal has an actor of its own: not the headline or the big one, a loose one that hunts in a pack, nor one that is out on a road (R343) or ran loose on a range (R425). */
const walksHere = (level: BreachLevel, a: BreachLevel['animals'][number]): boolean =>
  a.state !== 'headline' && a.pen !== level.bigOne?.pen && a.away !== true && a.roams !== true && !(a.state === 'loose' && SPECIES[a.species].breach.role.kind === 'fodder')

/** Large animals hold -1 rounds: rifle fire does not stop them (r81). */
export const UNSTOPPABLE = -1

/**
 * Every animal that is not the headline or the big one (05 rule 8: `BreachState.headline` is it) gets an actor: loose large animals and flocks wander at
 * their pens (r70, r71), held animals stay home (r70), and each pack puts `count` animals at its
 * cell, each falling to one hit (05 rule 2, over r81's strength in rounds). Loose fodder species become packs in
 * the level (r78), so they get no actor of their own. Ids run from 0 in this order.
 */
export function spawnActors(level: BreachLevel): Actor[] {
  const actors: Actor[] = []
  const nextId = () => actorId(actors.length)
  for (const animal of level.animals) {
    if (!walksHere(level, animal)) continue
    const role = SPECIES[animal.species].breach.role
    actors.push({
      id: nextId(),
      kind: animal.species,
      at: keptAt(level, animal.pen) ?? (animal.state === 'held' ? heldHome(level, animal.pen) : clearOf(level, penCentre(level, animal.pen))),
      facing: 0,
      // Round twenty (07 rule 17): a den's animal lies dead in its pen, the pair that broke in feeding over it.
      mode: animal.night === 'den' ? 'dead' : animal.state === 'held' ? 'home' : 'wander',
      timer: 0,
      rounds: role.kind === 'fodder' ? FODDER.roundsToDrop : UNSTOPPABLE,
      pack: null,
      pen: animal.pen,
      cause: animal.cause,
    })
  }
  for (const pack of level.packs) {
    for (let i = 0; i < pack.count; i++) {
      actors.push({
        id: nextId(),
        kind: pack.species,
        at: feedingSpot(level, pack, i),
        facing: 0,
        mode: 'feeding',
        // R231: one that walks a round starts the night somewhere on it.
        ...(roundOf(level, pack.id)?.habit === 'rounds' ? { ...prowlStart(roundOf(level, pack.id)!, i), mode: 'prowl' as const } : {}),
        timer: 0,
        rounds: FODDER.roundsToDrop,
        pack: pack.id,
        pen: null,
        cause: pack.cause,
      })
    }
  }
  // The last of all, so that everybody else keeps his number.
  level.herds?.forEach((h, herd) => h.at.forEach(() => actors.push({ id: nextId(), kind: h.species, at: grazesAt(h, nextId(), 0), facing: actors.length * 2.4, mode: 'wander', timer: 0, rounds: UNSTOPPABLE, pack: null, pen: null, cause: { kind: 'ground', ground: h.ground }, herd, penned: 'eats' })))
  return actors
}

/** That place, or where a rock or a tree stands on it the nearest beside that: the land puts them where it likes, and one of a flock stood in a rock all night (island 6, 2027-01-02). */
function clearOf(level: BreachLevel, at: Vec2): Vec2 {
  const open = level.heights === undefined ? null : openNear(level, 'small', { ...at, y: groundAt(level, at) }, 12)
  return open === null || distance(open, at) < 1 ? at : { x: open.x, z: open.z }
}

/** home/rooms: where a large animal of a zone's pen spends the start of its night: on its round, or lying at its bed. Null for any other. */
function keptAt(level: BreachLevel, pen: PenId): Vec2 | null {
  const kept = keptPenOf(level, { pack: null, pen })
  return kept === null ? null : kept.at.hold === 'held' ? onRound(kept.at, 0, 0).at : layAt(kept.at, 0)
}

/** At home: the big one's pen (05 rule 8), or with none the headline's. */
export function startHeadline(level: BreachLevel): HeadlineState {
  return { phase: 'away', at: penCentre(level, level.bigOne?.pen ?? level.headline.pen), facing: 0, unseenFor: 0 }
}

/** The speed of a pack animal or an exhibited one, world metres a second (table 3.5). */
export function speedOf(kind: Actor['kind']): number {
  return kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES].breach.speedWorld : PACKS[kind as keyof typeof PACKS].speedWorld
}

/**
 * Where the i-th animal of a pack feeds: on a small ring round the pack's cell. Packs that share a
 * cell share the ring, each turned by its place among them, so no two animals stand on one spot
 * (asked by look and the coordinator, 2026-12-17: the lab's two packs stood on each other).
 */
export function feedingSpot(level: BreachLevel, pack: LevelPack, i: number, tick = 0): Vec2 {
  // lane/room (09 rule 3): a held pen's pair has no food; its place is on its round at `tick` (roomRound.ts).
  const round = holderSpot(level, pack.id, i, tick)
  if (round !== null) return round
  const c = pack.at ?? cellCentreWorld(pack.cell, level.cellWorldMetres)
  const sharing = level.packs.filter((p) => p.cell === pack.cell)
  const k = Math.max(0, sharing.indexOf(pack))
  const angle = (2 * Math.PI * (i * sharing.length + k)) / Math.max(1, pack.count * sharing.length) + ringTurn(level, sharing, c)
  return { x: c.x + exact.cos(angle) * FODDER.feedSpreadMetres, z: c.z + exact.sin(angle) * FODDER.feedSpreadMetres }
}

/**
 * The level with every party of small ones at its food on level ground, as near as there is any: the night is dug after their places are chosen, and where a hall's own ramp was dug one of them ate down on it and two on the turf over
 * it (newcomer B, 2027-01-02: chewing at full loudness two metres off, and nothing to see). Those that share a place still share it.
 */
export function feedsOnLevel(level: BreachLevel): BreachLevel {
  if (level.heights === undefined) return level
  const F = FODDER.level, places = new Map<SiteCell, Vec2>()
  const flat = (c: Vec2): boolean => {
    const all = Array.from({ length: 12 }, (_, k) => ({ x: c.x + exact.cos((k * Math.PI) / 6) * FODDER.feedSpreadMetres, z: c.z + exact.sin((k * Math.PI) / 6) * FODDER.feedSpreadMetres })), y = [c, ...all].map((p) => groundAt(level, p))
    return Math.max(...y) - Math.min(...y) <= F.most && all.every((p, k) => openNear(level, 'small', { ...p, y: y[k + 1]! }, F.room) !== null)
  }
  const near = (c: Vec2): Vec2 => {
    if (flat(c)) return c
    for (let r: number = F.step; r <= F.farthest; r += F.step) for (let k = 0; k < 12; k++) { const p = { x: c.x + exact.cos((k * Math.PI) / 6) * r, z: c.z + exact.sin((k * Math.PI) / 6) * r }; if (flat(p)) return p }
    return c
  }
  return { ...level, packs: level.packs.map((p) => {
    if (p.species !== 'compy' || p.den !== undefined) return p
    const was = p.at ?? cellCentreWorld(p.cell, level.cellWorldMetres), at = places.get(p.cell) ?? near(was)
    places.set(p.cell, at)
    return at === was ? p : { ...p, at }
  }) }
}

const turned = new WeakMap<BreachLevel, Map<number, number>>()
/**
 * How far the ring round some food is turned, so that all who feed there stand clear of what has a body, and of a cut's wall, as long as they are: 0 where they do as it is, and where no turn has them clear the one that
 * comes nearest to it (one lay 139 s with its tail in a rock; another fed 88 s with its tail in a cut's wall).
 */
function ringTurn(level: BreachLevel, packs: readonly LevelPack[], c: Vec2): number {
  const first = packs[0]
  if (level.heights === undefined || first === undefined || packs.some((p) => !(p.species in LONG))) return 0
  let of = turned.get(level)
  if (of === undefined) turned.set(level, (of = new Map()))
  const known = of.get(first.id)
  if (known !== undefined) return known
  const n = packs.reduce((s, p) => s + p.count, 0), r = FODDER.feedSpreadMetres
  /** The most that any of them is in something, metres, where the ring is turned so. */
  const most = (turn: number): number => Math.max(...Array.from({ length: n }, (_, j) => {
    const angle = (2 * Math.PI * j) / n + turn, at = { x: c.x + exact.cos(angle) * r, z: c.z + exact.sin(angle) * r }, kind = packs[j % packs.length]!.species as Actor['kind']
    // Its head to the food.
    const facing = exact.atan2(exact.cos(angle), exact.sin(angle))
    return Math.max(...([1, -1] as const).map((way) => Math.max(deepIn(level, { kind, at }, facing, way), edgeAcross(level, { kind, at }, facing, way))))
  }))
  const turns = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6].map((k) => ({ turn: (k * Math.PI) / 6, most: most((k * Math.PI) / 6) }))
  const { turn } = turns.find((t) => t.most <= STANDS_CLEAR.in) ?? turns.reduce((x, y) => (y.most < x.most ? y : x))
  of.set(first.id, turn)
  return turn
}

/** Where pack animal `a` of `pack` feeds now: on the ring round `Actor.feedsAt` (a pair a job woke, 09 rule 10), else `feedingSpot`. */
export function feedingNow(level: BreachLevel, pack: LevelPack, a: Actor, tick: number): Vec2 {
  const i = indexInPack(level, a)
  if (a.feedsAt === undefined) return feedingSpot(level, pack, i, tick)
  const angle = (2 * Math.PI * i) / Math.max(1, pack.count)
  return { x: a.feedsAt.x + exact.cos(angle) * FODDER.feedSpreadMetres, z: a.feedsAt.z + exact.sin(angle) * FODDER.feedSpreadMetres }
}

/** Whose an animal is, away from them with a round of his in it or not (R423). For who hunts with whom ask `Actor.pack`. */
export const packOf = (a: Pick<Actor, 'pack' | 'grazed'>): PackId | null => a.pack ?? a.grazed?.away?.pack ?? null

/** R431: the pair an animal was laid with, by which it is who it is, whomever it goes with since. */
export const laidWith = (a: Pick<Actor, 'pack' | 'grazed' | 'own'>): PackId | null => a.own ?? packOf(a)

/** A pack animal's place in its pack (ids run in spawn order, a pack's together); 0 for any other. */
export function indexInPack(level: BreachLevel, a: Actor): number {
  if (a.pack === null) return 0
  if (a.own !== undefined && a.own !== a.pack) return 1
  // As `spawnActors` has them: R221 found the big one counted here where it is not the headline, so each pack's places were one off.
  let first = level.animals.filter((x) => walksHere(level, x)).length
  for (const p of level.packs) {
    if (p.id === a.pack) return a.id - first
    first += p.count
  }
  return 0
}

/** R427: who an animal of a pack is by day; null: nobody he knows; undefined: it is in no pack, or on a night whose hunters are not told apart. */
export function whoIs(level: BreachLevel, a: Actor): HunterIs | null | undefined {
  // One that was only grazed is of no pack while it is off (R423), and is who it is.
  const pack = laidWith(a), who = pack === null ? undefined : level.packs.find((p) => p.id === pack)?.who
  if (who === undefined) return undefined
  const { own: _o, ...at } = a
  return who[indexInPack(level, { ...at, pack })] ?? null
}

// ---------------------------------------------------------------- pens

/** The world centre of a pen. */
/**
 * R99, R89: where a held exhibit's animal keeps at home: the middle of the cell of its pen nearest its
 * exhibit's relay, the side the walk comes to see it from (lower cell first on a tie); its pen's
 * middle when it has no relay.
 */
export function heldHome(level: Pick<BreachLevel, 'relays' | 'animals' | 'cellWorldMetres' | 'door'>, pen: PenId): Vec2 {
  const relay = level.relays.find((r) => r.pen === pen && r.kind === 'exhibit')
  const m = level.cellWorldMetres
  if (relay === undefined) return penCentre(level, pen)
  const near = [...penCells(level, pen)].sort((a, b) => distance(cellCentreWorld(a, m), relay.box) - distance(cellCentreWorld(b, m), relay.box) || a - b)[0]
  return near === undefined ? penCentre(level, pen) : cellCentreWorld(near, m)
}

export function penCentre(level: Pick<BreachLevel, 'animals' | 'cellWorldMetres' | 'door'> & Partial<Pick<BreachLevel, 'own' | 'rooms'>>, pen: PenId): Vec2 {
  const cells = penCells(level, pen)
  const m = level.cellWorldMetres
  if (cells.length === 0) return cellCentreWorld(level.door, m)
  let x = 0
  let z = 0
  for (const c of cells) {
    const p = cellCentreWorld(c, m)
    x += p.x
    z += p.z
  }
  return onOwnSide(level, pen, { x: x / cells.length, z: z / cells.length })
}

/** The cells of a pen, as the level lists them. */
export function penCells(level: Pick<BreachLevel, 'animals'>, pen: PenId): readonly SiteCell[] {
  return level.animals.find((a) => a.pen === pen)?.cells ?? []
}

/** 05 rule 8: the big one's body as a round meets it and a hand aims at it: an animal of its kind standing where it is. */
export function bigOneBody(big: NonNullable<BreachLevel['bigOne']>, h: HeadlineState): Actor {
  return { id: actorId(-1), kind: big.species, at: h.at, facing: h.facing, mode: h.phase === 'striking' ? 'charge' : 'wander', timer: 0, rounds: 0, pack: null, pen: big.pen, cause: null }
}
