/**
 * What he leaves to the last is worst (R341): "the order in which you get to different zones will determine how well defended and how messed up they
 * are" (the owner, 2026-12-19). By the order first, and by how safe he had made it by day: an area with stations and stout fences falls later
 * than one with none. Three steps after "as it was": hurt, lost, theirs. With each more pens stand open, fewer lamps burn, fewer huts have rounds, his
 * statues lie, and more of the dead are about. Never a number, never said: seen, and from the road as smoke.
 *
 * How far it has gone is areas.ts's to say (`gone`). `worsened` takes the cut before the night is laid on it, so what it does is saved with the level; `darkened` and `deadOf` are asked as it is laid.
 * Pure: hashed from the level's seed, no dice.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal, LyingDead } from '../../contract/level.ts'
import type { ParkState, PublicPark } from '../../contract/park.ts'
import { LARGE } from '../data/animals.ts'
import { WORSE } from '../data/journey.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { hash } from '../land/ground.ts'
import { cellCentreWorld } from '../ids.ts'
import { gapBetween } from '../park/facts.ts'
import { offLine } from './roadLine.ts'

const luck = (level: Pick<BreachLevel, 'seed'>, a: number, b: number): number => hash(level.seed * 31 + a, b * 17 + 5)

/** The cut with its pens broken open, its huts stripped: who was painted or petted most is out first. */
export function worsened(level: BreachLevel, park: PublicPark, late: number): BreachLevel {
  if (late === 0) return level
  const share = WORSE.open[late]!, dear = park.leader ?? null
  const out = (a: LevelAnimal): boolean => a.state === 'held' && (a.pen === dear || a.coat !== undefined || luck(level, a.pen as number, 1) < share)
  const animals = level.animals.map((a) => (out(a) ? { ...a, state: 'loose' as const } : a))
  // One that is out has the ground round its pen, as the cut gives it to those it broke out itself.
  const roams = animals.filter((a, i) => a !== level.animals[i] && ['large', 'gentle'].includes(SPECIES[a.species].breach.role.kind)).map((a) => ({
    pen: a.pen, cells: level.grid.flatMap((k, c) => (k !== 'blocked' && gapBetween([c as SiteCell], a.cells) <= LARGE.territoryCells ? [c as SiteCell] : [])),
  }))
  const stations = level.stations.map((s, i) => (luck(level, s.cell as number, 2 + i) < WORSE.dry[late]! ? { ...s, rounds: 0, ...(s.woundRounds === undefined ? {} : { woundRounds: 0 }) } : s))
  return { ...level, animals, territories: [...level.territories, ...roams], stations }
}

/** An area he comes to by road with no more pairs of hunters free in it than WORSE.pairs; those that a pen of his lost stay before those strewn over the ground. */
export function thinned(level: BreachLevel, late: number): BreachLevel {
  const hunts = level.packs.filter((p) => p.species !== 'compy'), most = WORSE.pairs[late]!
  if (hunts.length <= most) return level
  const order = [...hunts].sort((a, b) => Number(a.cause.kind === 'scatter') - Number(b.cause.kind === 'scatter') || luck(level, a.id as number, 7) - luck(level, b.id as number, 7))
  const gone = new Set(order.slice(most).map((p) => p.id))
  return { ...level, packs: level.packs.filter((p) => !gone.has(p.id)) }
}

/**
 * The huts he goes by hold rounds, however late he comes (R341 keeps the rest of them dry): "four rounds in thirteen minutes and two areas" (playtest far-2, 31). Asked
 * of the ground as it is laid, for that is when his ways are known: from the gate he comes in at to each hatch, as the crow flies.
 */
export function stocked(level: BreachLevel, late: number): BreachLevel {
  const from = level.way?.town.gate.at, { share, least, holds } = WORSE.passed, [low, high] = holds[late]!
  if (from === undefined || level.rooms === undefined) return level
  const ways = level.rooms.flatMap((r) => r.pens.map((h) => [from, h.gate.inside]))
  const near = new Map(level.stations.map((s) => [s.cell, Math.min(...ways.map((w) => offLine(w, cellCentreWorld(s.cell, level.cellWorldMetres)).d))]))
  const passed = new Set([...near].sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, Math.max(least, Math.ceil(level.stations.length * share))).map(([c]) => c))
  return { ...level, stations: level.stations.map((s) => (passed.has(s.cell) ? { ...s, dark: false, rounds: Math.max(s.rounds, low + Math.floor(luck(level, s.cell as number, 5) * (high - low + 1))) } : s)) }
}

/** What of his own is found thrown down: the statues he set up. */
export const thrownDown = (park: ParkState): readonly number[] => (park.own?.pieces ?? []).filter((p) => p.kind === 'statue').map((p) => p.id)

/** Fewer lamps burn. */
export function darkened<L extends BreachLevel>(level: L, late: number): L {
  const { way } = level
  if (late === 0 || way?.lamps === undefined) return level
  return { ...level, way: { ...way, lamps: way.lamps.filter((c) => luck(level, c as number, 3) < WORSE.burns[late]!) } }
}

/** The dead that lie about, by the walks and the keepers' roads, never in a heap and none before the gate he comes in by. */
export function deadOf(level: BreachLevel, late: number): readonly LyingDead[] {
  const n = WORSE.dead[late]!, { land, way } = level
  if (n === 0 || land === undefined) return []
  const gate = way?.town.gate.at
  const spots = land.ways.flatMap((w, k) => (w.kind === 'stream' || w.kind === 'steps' ? [] : w.at.flatMap(([x, z], i) => {
    if (i % 3 !== 1) return []
    const a = luck(level, k * 97 + i, 7) * 2 * Math.PI, off = w.half * 0.75
    return [{ at: { x: x + off * exact.cos(a), z: z + off * exact.sin(a) }, keeper: w.kind === 'road' || w.kind === 'drive', pick: luck(level, k * 53 + i, 9) }]
  }))).sort((a, b) => a.pick - b.pick)
  const out: LyingDead[] = []
  for (const s of spots) {
    if (out.length >= n) break
    if (out.some((d) => distance(d.at, s.at) < WORSE.apart) || (gate !== undefined && distance(gate, s.at) < 20) || land.crossings.some((c) => distance(c.a, s.at) < 6 || distance(c.b, s.at) < 6)) continue
    const who = s.keeper || s.pick * 1e5 % 1 < 0.4 ? 'keeper' : 'guest'
    // One keeper in so many has a dressing on him, the first of them always.
    out.push({ at: s.at, facing: s.pick * 1e4 % (2 * Math.PI), who, ...(who === 'keeper' && out.filter((d) => d.who === 'keeper').length % WORSE.aidEvery === 0 ? { aid: true as const } : {}) })
  }
  return out
}
