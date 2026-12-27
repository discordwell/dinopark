// How often a ride is "the way we came" by chance (R399): scripted coasters against walks from place to place over the same ground, and against walks that did go along the ride's first half.
import { alongWay } from '../src/core/areas/deeds.ts'
import { DEEDS } from '../src/core/data/areas.ts'
import { readCoasters } from '../src/core/frontback/coasterRead.ts'
import { H, W, xOf, yOf } from '../src/core/frontback/park.ts'
import { createRng } from '../src/core/rng.ts'
import { playRunning } from '../src/core/running/play.ts'

const rides: number[][] = []
for (let seed = 1; seed <= 12; seed++) {
  const { run } = playRunning(seed, 'careful', { days: 14, leaves: true, coasters: 'good' })
  for (const c of run.park.coasters ?? []) { const p = readCoasters(run.park).get(c.id)?.run.points; if (p) rides.push([...new Set(p.map((q) => Math.floor(q.y) * W + Math.floor(q.x)))]) }
}
/** On foot from one place to the next, the straight way with a stagger, each square once, in order. */
const walk = (rng: ReturnType<typeof createRng>, stops: readonly number[]): number[] => {
  const out: number[] = []
  let x = xOf(stops[0]!), y = yOf(stops[0]!)
  for (const s of stops) while (x !== xOf(s) || y !== yOf(s)) {
    const dx = xOf(s) - x, dy = yOf(s) - y, along = rng.next() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))
    if (along) x += Math.sign(dx); else y += Math.sign(dy)
    const c = y * W + x
    if (!out.includes(c)) out.push(c)
  }
  return out
}
const passes = (ride: readonly number[], his: readonly number[]): boolean => { const n = alongWay(ride, his).length; return n >= DEEDS.way.squares && n >= ride.length * DEEDS.way.share }
const rng = createRng(7), any = (): number => Math.floor(rng.next() * W * H)
let chance = 0, his = 0, all = 0, long = 0
for (const ride of rides) for (let k = 0; k < 200; k++) {
  const w = walk(rng, Array.from({ length: 6 + (k % 6) }, any))
  long += w.length
  all++
  if (passes(ride, w)) chance++
  // He fled along what the first half of the ride follows now, a square off here and there, between two other walks.
  const half = ride.slice(0, Math.ceil(ride.length * 0.6)).filter((_, i) => i % 3 === 0).map((c) => Math.min(H - 1, Math.max(0, yOf(c) + (rng.next() < 0.3 ? 1 : 0))) * W + xOf(c))
  if (passes(ride, walk(rng, [any(), any(), ...half, any()]))) his++
}
console.log(`${rides.length} rides, ${(rides.reduce((n, r) => n + r.length, 0) / rides.length).toFixed(0)} squares each; walks of ${(long / all).toFixed(0)} squares. By chance: ${chance} of ${all} (${((100 * chance) / all).toFixed(1)} %). Along it: ${his} of ${all} (${((100 * his) / all).toFixed(1)} %).`)
