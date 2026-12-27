// The places tools/look/see.ts looks from: far-10's own island (see-isle.json.gz, kept at step 2558 of that play-test), its night's legs in the order he walked them.
//   node tools/look/see-places.ts OUT [leg,leg]   draws the plan of each leg, a metre to a point: paving pale, gravel grey, earth brown, water blue, lamps that burn yellow, what stands dark, marks magenta, huts orange, he red
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Goal } from '../../src/contract/journey.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, nextLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { groundOf, surfaceAt, surfaceKind } from '../../src/core/land/ground.ts'
import { root } from '../drive.ts'
import { png } from './cut-view.ts'

const kept = JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, 'see-isle.json.gz'))).toString()) as { isle: string }
export const isle: Isle = openIsle(kept.isle)!.run.isle
/** Where each leg goes, in the order he took them. */
export const LEGS = ['landing', 'road to the cliffs', 'cliffs', 'road to the stables', 'stables', 'road to the hatchery', 'hatchery', 'town road'] as const
export type Leg = (typeof LEGS)[number]
const TO: readonly (Goal | 'road')[] = ['road', 'aviary', 'road', 'stables', 'road', 'hatchery', 'road']

const laid: BreachAct[] = []
/** The night with every leg before this one walked, he at its beginning, armed. */
export function legOf(leg: Leg): BreachAct {
  if (laid.length === 0) laid.push(layLeg(isle, startJourney(isle)))
  for (let i = laid.length; i <= LEGS.indexOf(leg); i++) {
    const act = laid[i - 1]!, j = act.journey!, b = act.breach, at = b.tick
    const seen = b.mapNight === undefined ? {} : { mapNight: { ...b.mapNight, armedAt: b.mapNight.armedAt ?? at } }
    laid.push(nextLeg(isle, { ...act, journey: { ...j, ...(j.leg.kind === 'area' ? { done: [...j.done, j.leg.area] } : {}), through: { to: TO[i - 1]!, at } }, breach: { ...b, armed: true, rounds: 6, opening: null, phase: 'crossing', ...seen } }))
  }
  return laid[LEGS.indexOf(leg)]!
}

const INK: Record<string, readonly number[]> = { paving: [230, 225, 190], planks: [200, 140, 80], water: [60, 130, 255], rock: [120, 120, 120], gravel: [170, 170, 170], earth: [170, 120, 70], mud: [120, 95, 60], grass: [70, 140, 60], thicket: [20, 90, 30] }
function plan(leg: Leg, file: string): void {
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
  console.log(`${leg}: from ${min.x},${min.z} to ${max.x},${max.z}; he ${at.x.toFixed(0)},${at.z.toFixed(0)}; ${land.zones.map((z) => z.character).join(', ')}; roads ${level.road?.lines.map((l) => l.map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`).filter((_, i, a) => i % Math.ceil(a.length / 8) === 0).join(' ')).join(' | ') ?? 'none'}`)
}

if (process.argv[1] === import.meta.filename) {
  const out = process.argv[2] ?? join(root, '.audit', 'see'), only = process.argv[3]?.split(',').map(Number) ?? LEGS.map((_, i) => i)
  mkdirSync(out, { recursive: true })
  for (const i of only) plan(LEGS[i]!, join(out, `plan-${i}.png`))
}
