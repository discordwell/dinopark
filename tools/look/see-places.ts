// The night tools/look/see.ts looks at: that of a scripted player's island (SEE_ISLE=seed:months, 5:20), its legs in order, by the first arm of every road.
//   node tools/look/see-places.ts OUT [leg,leg]   draws the plan of each leg, a metre to a point: paving pale, gravel grey, earth brown, water blue, lamps that burn yellow, what stands dark, marks magenta, huts orange, he red
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, nextLeg } from '../../src/core/journey/legs.ts'
import { groundOf, surfaceAt, surfaceKind } from '../../src/core/land/ground.ts'
import { root } from '../drive.ts'
import { png } from './cut-view.ts'

const [seed, days] = (process.env.SEE_ISLE ?? '5:20').split(':').map(Number) as [number, number]
/** SEE_KEEP=FOLDER: the island and its laid legs are kept there and read again, which saves a run its first minute. Only while the rules stay as they are: empty it when they change. */
const keep = process.env.SEE_KEEP
function kept<X>(name: string, of: () => X): X {
  if (keep === undefined) return of()
  const file = join(keep, `${seed}-${days}-${name}.bin`)
  if (existsSync(file)) return deserialize(readFileSync(file)) as X
  const made = of()
  mkdirSync(keep, { recursive: true })
  // Written aside and put in its place whole: another run may be reading.
  writeFileSync(`${file}.${process.pid}`, serialize(made))
  renameSync(`${file}.${process.pid}`, file)
  return made
}
const isle: Isle = kept('isle', () => playIsle(seed, landingZoo(seed), 'squares', days, { desk: 'good' }).isle)
/** The legs of its night by their numbers: an area and the road out of it, and so on to the town. */
export const LEGS: readonly number[] = startJourney(isle).areas.flatMap((_, i) => [2 * i, 2 * i + 1])

const laid: BreachAct[] = []
/** The night with every leg before this one walked, he at its beginning, armed. */
export function legOf(leg: number): BreachAct {
  // Each by itself: a leg that is kept needs none of those before it.
  const had = laid[leg]
  if (had !== undefined) return had
  return (laid[leg] = kept(`leg-${leg}`, () => {
    if (leg === 0) return layLeg(isle, startJourney(isle))
    const act = legOf(leg - 1), j = act.journey!, b = act.breach, at = b.tick
    const seen = b.mapNight === undefined ? {} : { mapNight: { ...b.mapNight, armedAt: b.mapNight.armedAt ?? at } }
    return nextLeg(isle, { ...act, journey: { ...j, ...(j.leg.kind === 'area' ? { done: [...j.done, j.leg.area] } : {}), through: { to: j.leg.kind === 'area' ? 'road' : j.leg.road.to[0]!, at } }, breach: { ...b, armed: true, rounds: 6, opening: null, phase: 'crossing', ...seen } })
  }))
}
/** What a leg is: the zone, or the road and where it goes. */
export const legName = (leg: number): string => { const { leg: is } = legOf(leg).journey!; return is.kind === 'area' ? is.area : `road from ${is.road.from} to ${is.road.to.join(', ')}` }

const INK: Record<string, readonly number[]> = { paving: [230, 225, 190], planks: [200, 140, 80], water: [60, 130, 255], rock: [120, 120, 120], gravel: [170, 170, 170], earth: [170, 120, 70], mud: [120, 95, 60], grass: [70, 140, 60], thicket: [20, 90, 30] }
function plan(leg: number, file: string): void {
  const act = legOf(leg), { level } = act, land = level.land!, g = groundOf(land), { min, max } = land.bounds
  const w = Math.round(max.x - min.x), h = Math.round(max.z - min.z), px = new Uint8Array(w * h * 3)
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const p = { x: min.x + x + 0.5, z: min.z + z + 0.5 }, y = surfaceAt(g, p.x, p.z), kind = surfaceKind(g, p, y)
    const slope = (surfaceAt(g, p.x + 1, p.z) - surfaceAt(g, p.x - 1, p.z)) * 0.35, k = Math.max(0.3, Math.min(1.35, 0.8 + slope + y * 0.05))
    // Every fifty metres a line, every hundred a darker one.
    const line = Math.round(p.x - 0.5) % 50 === 0 || Math.round(p.z - 0.5) % 50 === 0 ? (Math.round(p.x - 0.5) % 100 === 0 || Math.round(p.z - 0.5) % 100 === 0 ? 0.45 : 0.75) : 1
    INK[kind]!.forEach((c, i) => { px[(z * w + x) * 3 + i] = Math.min(255, c * k * line) })
  }
  const dot = (x: number, z: number, r: number, c: readonly number[]): void => {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const [i, k] = [Math.round(x - min.x) + a, Math.round(z - min.z) + b]
      if (i >= 0 && k >= 0 && i < w && k < h && a * a + b * b <= r * r + 0.5) c.forEach((v, q) => { px[(k * w + i) * 3 + q] = v })
    }
  }
  for (const s of land.stands) dot(s.at.x, s.at.z, s.kind === 'mark' ? 3 : 1, s.kind === 'mark' ? [255, 0, 255] : [10, 40, 20])
  for (const l of land.lamps) dot(l.at.x, l.at.z, l.on ? 3 : 1, l.on ? [255, 230, 0] : [90, 80, 0])
  for (const s of level.stations) dot((s.cell % 30) * 24 + 12, Math.floor(s.cell / 30) * 24 + 12, 3, [255, 120, 0])
  const { at } = act.breach.player
  dot(at.x, at.z, 4, [255, 0, 0])
  writeFileSync(file, png(px, w, h))
  console.log(`${leg}, ${legName(leg)}: from ${min.x},${min.z} to ${max.x},${max.z}; he ${at.x.toFixed(0)},${at.z.toFixed(0)}; ${land.zones.map((z) => z.character).join(', ')}; roads ${level.road?.lines.map((l) => l.map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`).filter((_, i, a) => i % Math.ceil(a.length / 8) === 0).join(' ')).join(' | ') ?? 'none'}`)
}

if (process.argv[1] === import.meta.filename) {
  const out = process.argv[2] ?? join(root, '.audit', 'see'), only = process.argv[3]?.split(',').map(Number) ?? LEGS
  mkdirSync(out, { recursive: true })
  for (const i of only) plan(i, join(out, `plan-${i}.png`))
}
