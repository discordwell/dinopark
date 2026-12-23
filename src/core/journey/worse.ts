/**
 * What he leaves to the last is worst (R341): "the order in which you get to different zones will determine how well defended and how messed up they
 * are" (the owner, 2026-12-19). By the order first, and by how safe he had made it by day: an area with stations and stout fences falls later
 * than one with none. Three steps after "as it was": hurt, lost, theirs. With each more pens stand open, fewer lamps burn, fewer huts have rounds, his
 * statues lie, and more of the dead are about. Never a number, never said: seen, and from the road as smoke.
 *
 * `worsened` takes the cut before the night is laid on it, so what it does is saved with the level; `darkened` and `deadOf` are asked as it is laid.
 * Pure: hashed from the level's seed, no dice.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal, LyingDead } from '../../contract/level.ts'
import type { PublicPark } from '../../contract/park.ts'
import { ratingOf } from '../areas/reading.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { LARGE } from '../data/animals.ts'
import { WORSE } from '../data/journey.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { hash } from '../land/ground.ts'
import { gapBetween } from '../park/facts.ts'

/** How far an area has gone by the time he comes to it, as his `nth` (0 the landing): 0 as it was, 1 hurt, 2 lost, 3 theirs. */
export function gone(isle: Pick<Isle, 'areas'>, area: HeartId, nth: number): 0 | 1 | 2 | 3 {
  if (nth <= 0) return 0
  const a = areaOf(isle, area), safe = a === undefined ? 5 : ratingOf(a)
  return Math.max(1, Math.min(3, nth + (safe < WORSE.unsafe ? 1 : safe >= WORSE.safe ? -1 : 0))) as 1 | 2 | 3
}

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
    out.push({ at: s.at, facing: s.pick * 1e4 % (2 * Math.PI), who: s.keeper || s.pick * 1e5 % 1 < 0.4 ? 'keeper' : 'guest' })
  }
  return out
}
