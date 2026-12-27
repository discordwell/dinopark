/**
 * What stands in the way of the rides of one scripted zoo or island (R405), by the drawn things themselves. Each has a good player's coaster and
 * gondola and, laid here with money to spare, a coaster and a gondola through somebody's home in glass and one more of each.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tryAct } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { act } from '../../src/core/frontback/actions.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { tunnelCoaster, tunnelLine } from '../../src/core/running/tunnelBuilders.ts'
import { standingInArea, standingInZoo } from './standing.ts'
import { struckBy, type Struck } from './struckBy.ts'

const WHO: readonly Builder[] = ['follower', 'careful', 'optimiser']
const RIDES = [
  (p: FbPark, seed: number) => tunnelCoaster(p, createRng(seed), 90, undefined, 60),
  (p: FbPark, seed: number) => tunnelLine(p, createRng(seed), 60, undefined, 60),
  (p: FbPark, seed: number) => goodCoaster(p, createRng(seed), 90),
  (p: FbPark, seed: number) => goodLine(p, createRng(seed), 60),
] as const
export interface Rides { readonly where: string; readonly rides: number; readonly glass: number; readonly struck: readonly Struck[] }
const told = (where: string, park: FbPark, struck: readonly Struck[]): Rides => ({
  where, struck, rides: (park.coasters?.length ?? 0) + (park.lines?.length ?? 0),
  glass: (park.coasters ?? []).filter((c) => c.track.some((n) => n.glass)).length + (park.lines ?? []).filter((l) => l.posts.some((p) => p.what === 'mouth')).length,
})

export function zooWithRides(seed: number): FbPark {
  let park: FbPark = { ...playRunning(seed, WHO[seed % 3]!, { days: 9, coasters: 'good', lines: 'good' }).run.park, cashM: 400 }
  for (const lay of RIDES) { const a = lay(park, seed), out = a && act(park, a); if (out && out.ok) park = out.park }
  return park
}
export function isleWithRides(seed: number): Isle {
  let isle: Isle = playIsle(seed, landingZoo(seed, undefined, 'good'), 'sensible', 8).isle
  for (const { id } of isle.areas) for (const lay of RIDES) { const a = lay(lent(areaOf(isle, id)!, isle.day), seed), t = a && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: id, action: a }); if (t && t.ok) isle = t.isle }
  return isle
}
/** A site's squares are kept in typed arrays, which a file has as plain ones. */
const SQUARES: Readonly<Record<string, typeof Uint8Array | typeof Int16Array>> = { kind: Uint8Array, owner: Int16Array, pathParent: Int16Array, laneParent: Int16Array }
export const readPark = <T>(text: string): T => JSON.parse(text, (key, v) => (key in SQUARES && typeof v === 'object' && v !== null ? SQUARES[key]!.from(Object.values(v) as number[]) : v)) as T
const writePark = (made: unknown): string => JSON.stringify(made, (_, v) => (ArrayBuffer.isView(v) ? [...(v as Int16Array)] : v))
/** `dir`: where such a park lies made, or is put once it is: laying the rides takes a minute, looking at them a second. */
function kept<T>(dir: string, name: string, make: () => T): T {
  const file = `${dir}/${name}.json`
  if (dir && existsSync(file)) return readPark<T>(readFileSync(file, 'utf8'))
  const made = make()
  if (dir) writeFileSync(file, writePark(made))
  return made
}
/** What is in the way of the rides of one that is made, by its name: `zoo-3`, `island-7`. */
export function struckOf(name: string, made: unknown): Rides[] {
  const where = name.replace('-', ' ')
  if (name.startsWith('zoo')) { const park = made as FbPark; return [told(where, park, struckBy(park, standingInZoo(park)))] }
  return (made as Isle).areas.filter((a) => a.site.coasters?.length || a.site.lines?.length).map((a) => told(`${where} ${a.id}`, a.site, struckBy(a.site, standingInArea(a))))
}
export function struckIn(kind: 'zoo' | 'island', seed: number, dir = ''): Rides[] {
  const name = `${kind}-${seed}`
  return struckOf(name, kept<unknown>(dir, name, () => (kind === 'zoo' ? zooWithRides(seed) : isleWithRides(seed))))
}
