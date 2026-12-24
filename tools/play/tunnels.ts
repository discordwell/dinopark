/**
 * What a ride through a pen in glass is worth (R351), over the scripted zoos of many seeds:
 *
 *   node tools/play/tunnels.ts [seeds=24] [first=1]
 *
 * In each zoo at the noon of the first day a coaster can be laid: a good player's coaster found without glass, and one found by the same
 * number of tries with a pen gone through; the same of a gondola; and what the money of the one with glass brings in the best animals
 * still to be had, each with the yard it needs. Then how it wears: a week on, with as many trains or cabins as pay. "best with glass": in how
 * many zoos the better of the two rides, by guests less four for each $M (coasterBuilders.ts), is the one with glass.
 */
import { FB_BUILDING } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { breakoutChance } from '../../src/core/frontback/day.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { feedPen, penOptions, unlockedSpecies } from '../../src/core/frontback/players.ts'
import { readingOf, rideById } from '../../src/core/frontback/rides.ts'
import { tunnelsOf } from '../../src/core/frontback/tunnel.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { tunnelCoaster, tunnelLine } from '../../src/core/running/tunnelBuilders.ts'

const args = process.argv.slice(2).map(Number), seeds = args[0] ?? 24, first = args[1] ?? 1
/** $M a guest brings: the gate, and the stalls after the looks he has (runView.ts A_GUEST_M). */
const GUEST_M = 0.0155
const at = (xs: readonly number[], q: number): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))]! : NaN)
const three = (xs: readonly number[], d = 1): string => `${at(xs, 0.1).toFixed(d)} / ${at(xs, 0.5).toFixed(d)} / ${at(xs, 0.9).toFixed(d)}`
const threat = (park: FbPark): number => reading(park).pens.reduce((n, p) => n + breakoutChance(park, p.pen.id, p.kept), 0)

interface Worth { readonly guests: number; readonly priceM: number; readonly dayM: number; readonly thrill?: number; readonly view?: number; readonly threat?: number; readonly later?: number; readonly lives?: string }
/** The best animals one after another for `money`, each fed. */
function animals(park: FbPark, money: number): Worth {
  let b: FbPark = { ...park, cashM: money }, yards = 0
  for (let k = 0; k < 8; k++) {
    let best: { p: FbPark; rate: number } | null = null
    for (const x of penOptions(b, unlockedSpecies(b), () => 'wire', 30, false, false)) {
      const out = act(b, x)
      if (!out.ok || out.priceM <= 0) continue
      const rate = (drawsOf(out.park) - drawsOf(b)) / out.priceM
      if (!best || rate > best.rate) best = { p: out.park, rate }
    }
    if (!best || best.rate <= 0) break
    b = best.p
    const hungry = b.pens.at(-1), yard = hungry && feedPen(b, hungry.id, 'optimiser'), fed = yard && act(b, yard)
    if (fed && fed.ok) { b = fed.park; if (yard.type === 'building') yards++ }
  }
  const guests = drawsOf(b) - drawsOf(park)
  return { guests, priceM: money - b.cashM, dayM: guests * GUEST_M - yards * FB_BUILDING.yard.upkeepM }
}
function ride(park: FbPark, action: Action | null): Worth | null {
  const out = action && act({ ...park, cashM: 1e6 }, action)
  if (!out || !out.ok) return null
  const id = (action.type === 'line' ? out.park.lines! : out.park.coasters!).at(-1)!.id, r = readingOf(out.park, id)!, guests = drawsOf(out.park) - drawsOf(park), week = { ...out.park, day: out.park.day + 7 }
  return {
    guests, priceM: out.priceM, dayM: guests * GUEST_M + r.guests * r.fareM - rideById(out.park, id)!.upkeepM, thrill: r.thrill, view: r.view, threat: threat(out.park) / Math.max(1e-9, threat(park)),
    // Newness goes from every ride by then; what is left beside that is how worn they are of it.
    later: readingOf(week, id)!.guests / Math.max(1, r.guests), lives: tunnelsOf(out.park)[0]?.place.lives ?? '',
  }
}
const rows = new Map<string, Worth[]>(), put = (k: string, w: Worth | null): void => { rows.set(k, [...(rows.get(k) ?? []), ...(w ? [w] : [])]) }
let zoos = 0
const best = { coaster: [0, 0], line: [0, 0] }, through = new Map<string, number[]>()
const score = (w: Worth): number => w.guests - 4 * w.priceM
for (let seed = first; seed < first + seeds; seed++) for (const who of ['follower', 'careful'] as Builder[]) {
  let park: FbPark | null = null
  playRunning(seed, who, { onTick(run) { if (!park && run.coaster !== undefined && run.tick % 1080 > 400) park = { ...run.park, cashM: Math.max(45, cashOf(run)) } } })
  if (!park) continue
  zoos++
  const p = park as FbPark, rng = createRng(seed).fork(`tunnels:${who}`), most = Math.min(60, p.cashM)
  const good = ride(p, goodCoaster(p, rng.fork('good'), most)), glass = ride(p, tunnelCoaster(p, rng.fork('good'), most, undefined, 90))
  const line = ride(p, goodLine(p, rng.fork('line'), 26)), cable = ride(p, tunnelLine(p, rng.fork('line'), 26, undefined, 140))
  put('good coaster', good)
  put('one through a pen', glass)
  put('animals for as much', glass && animals(p, glass.priceM))
  put('good gondola', line)
  put('one through a pen ', cable)
  put('animals for as much ', cable && animals(p, cable.priceM))
  if (good && glass) { best.coaster[1]!++; if (score(glass) > score(good)) best.coaster[0]!++ }
  if (line && cable) { best.line[1]!++; if (score(cable) > score(line)) best.line[0]!++ }
  for (const w of [glass, cable]) if (w) through.set(w.lives!, [...(through.get(w.lives!) ?? []), w.guests / w.priceM])
}
console.log(`${zoos} zoos of ${seeds} seeds and 2 builders on the first day a coaster can be laid; 10% / median / 90%\n${'what'.padEnd(22)}${'n'.padStart(4)}  guests a day         price $M             $M a day             days to pay          Thrill             View             threat, times     a week on, share`)
for (const [k, w] of rows) {
  const of = (f: (x: Worth) => number | undefined): number[] => w.flatMap((x) => { const v = f(x); return v === undefined ? [] : [v] }), show = (xs: number[], d = 1): string => (xs.length ? three(xs, d) : '')
  console.log(`${k.padEnd(22)}${String(w.length).padStart(4)}  ${three(of((x) => x.guests), 0).padEnd(20)} ${three(of((x) => x.priceM)).padEnd(20)} ${three(of((x) => x.dayM), 2).padEnd(20)} ${three(of((x) => (x.dayM > 0 ? x.priceM / x.dayM : 99))).padEnd(20)} ${show(of((x) => x.thrill)).padEnd(18)} ${show(of((x) => x.view)).padEnd(16)} ${show(of((x) => x.threat), 2).padEnd(17)} ${show(of((x) => x.later), 2)}`)
}
console.log(`best with glass: ${best.coaster.join(' of ')} coasters, ${best.line.join(' of ')} gondolas`)
console.log([...through].map(([k, v]) => `${k} ${v.length}, ${at(v, 0.5).toFixed(1)} guests a $M`).join('; '))
