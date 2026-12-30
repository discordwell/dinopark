/**
 * What a tunnel and the walk all the way round a pen come to by the rules as they are: months until they have paid, kind by kind, over what the same pen with a staff path at its back costs and
 * brings; and what the ground is worth that a staff path takes and a tunnel does not.
 *   node tools/play/allRound.ts [zoos=8] [islands=8] [months=12] [isleMonths=20] [whole, for a trial: 0.4]      zoos and islands: seeds 1 to so many, each by three builders and by two, who know
 *   nothing of tunnels. Each of their pens is asked for by itself, among the others as they stand.
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { ALL_ROUND, DIG, FB_SPECIES, LAND, LAY } from '../../src/core/data/frontBack.ts'
import { costsOn } from '../../src/core/areas/servedOn.ts'
import { fitCorners } from '../../src/core/areas/fits.ts'
import { LAND_PLAYERS } from '../../src/core/areas/landPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { H, KIND, TURNS, isLane, type FbPark } from '../../src/core/frontback/park.ts'
import { costsIn } from '../../src/core/frontback/serves.ts'
import { playRunning } from '../../src/core/running/play.ts'

const [zoos = 8, islands = 8, months = 12, isleMonths = 20, whole] = process.argv.slice(2).map(Number)
if (whole !== undefined) (ALL_ROUND as { whole: number }).whole = whole
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
const median = (a: readonly number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1]! : NaN }
const mean = (a: readonly number[]): number => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length)
const f = (n: number, d = 1): string => (Number.isFinite(n) ? n.toFixed(d) : '-').padStart(9), pc = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`

interface Pen { readonly species: SpeciesId; /** What of its other sides is walked past as it stands. */ readonly had: number; /** Null: nobody can get round it there, or no tunnel can be dug to it. */ readonly round: { readonly digM: number; readonly walkM: number; readonly laneM: number; readonly gainM: number } | null }
const inZoo: Pen[] = [], onIsle: Pen[] = []
interface Ground { readonly lanes: number; readonly pens: number; /** Places for a pen of four squares by four, before and after every staff path is a tunnel. */ readonly room: readonly [number, number] }
const zooGround: Ground[] = [], isleGround: Ground[] = []

/** What the staff paths cost that are gone. */
const laneM = (park: FbPark, now: FbPark): number => { let m = 0; for (let c = 0; c < park.kind.length; c++) if (isLane(park.kind[c]!) && !isLane(now.kind[c]!)) m += park.terrain[c] === 'forest' ? LAY.lane.forest : park.terrain[c] === 'water' ? LAY.lane.water : LAY.lane.open; return m }
const lanesOf = (park: FbPark): number => park.kind.reduce((n, k) => n + (k === KIND.lane ? 1 : 0), 0)
const tunnelled = (park: FbPark): FbPark => [...park.pens, ...park.buildings].reduce<FbPark>((on, { id }) => { const o = act({ ...on, cashM: 1e6 }, { type: 'tunnel', id }); return o.ok ? o.park : on }, park)

for (let seed = 1; seed <= zoos; seed++) for (const builder of ['follower', 'optimiser', 'careful'] as const) {
  const { run } = playRunning(seed, builder, { days: months, leaves: true, keepers: 'back' }), late = run.past.slice(-3)
  /** What a guest more leaves in this zoo, by its own last months. */
  const guestM = late.reduce((n, d) => n + d.takenM, 0) / Math.max(1, late.reduce((n, d) => n + d.guests, 0)), park: FbPark = { ...run.park, cashM: 1e6, over: false, attack: null }
  for (const p of reading(park).pens) {
    const a: Action = { type: 'round', id: p.pen.id }, out = act(park, a), costs = costsIn(park, a, p.pen.id)
    inZoo.push({ species: p.pen.species, had: p.round, round: out.ok && costs?.allRound ? { digM: out.laid.tunnelM ?? 0, walkM: out.laid.roundM ?? 0, laneM: laneM(park, out.park), gainM: costs.guests * guestM } : null })
  }
  const all = tunnelled(park), room = (on: FbPark, way: 'back' | 'tunnel'): number => { let n = 0; for (let corner = 0; corner < on.kind.length; corner++) if (TURNS.some((turn) => act({ ...on, cashM: 1e6 }, { type: 'pen', species: 'stegosaurus', corner, turn, fence: 'wire', way }).ok)) n++; return n }
  zooGround.push({ lanes: lanesOf(park) - lanesOf(all), pens: park.pens.length, room: [room(park, 'back'), room(all, 'tunnel')] })
}
for (let seed = 1; seed <= islands; seed++) for (const player of LAND_PLAYERS.slice(0, 2)) {
  const { isle }: { readonly isle: Isle } = playIsle(seed, landingZoo(seed), player, isleMonths, { keepers: 'back' })
  for (const area of isle.areas) {
    for (const p of reading(area.site).pens) {
      const costs = costsOn(isle, area.id, { do: 'site', area: area.id, action: { type: 'round', id: p.pen.id } }, p.pen.id)
      onIsle.push({ species: p.pen.species, had: p.round, round: costs?.allRound ? { digM: costs.tried.laid.tunnelM ?? 0, walkM: costs.tried.laid.roundM ?? 0, laneM: laneM(area.site, areaOf(costs.tried.isle, area.id)!.site), gainM: costs.netM } : null })
    }
    if (!area.site.pens.length) continue
    const after = tunnelled(area.site), room = (site: FbPark): number => new Set(TURNS.flatMap((t) => fitCorners({ ...area, site }, { pen: 'stegosaurus' }, t))).size
    isleGround.push({ lanes: lanesOf(area.site) - lanesOf(after), pens: area.site.pens.length, room: [room(area.site), room(after)] })
  }
}

console.log(`all the way round brings ${pc(ALL_ROUND.whole, 1)}, a side walked past ${pc(ALL_ROUND.side, 1)}; a square of tunnel $${DIG.squareM}M`)
for (const [where, all] of [[`${zoos * 3} zoos of ${months} months`, inZoo], [`${islands * 2} islands of ${isleMonths} months`, onIsle]] as const) {
  const can = all.flatMap((p) => (p.round ? [{ ...p, ...p.round, dearerM: p.round.digM + p.round.walkM - p.round.laneM }] : [])), monthsOf = (p: (typeof can)[number]): number => (p.gainM > 1e-6 ? Math.max(0, p.dearerM) / p.gainM : Infinity)
  console.log(`${where}: ${all.length} pens; round ${pc(can.length, all.length)} of them guests can get as they stand; ${pc(mean(all.map((p) => p.had)), 1)} of their other three sides are walked past anyway`)
  console.log(['', 'can', 'of', 'animal', 'tunnel', 'walk', 'dearer by', 'brings', 'months', 'by 12', 'by 18', 'by 24', 'not by 60'].map((c, i) => (i ? c.padStart(10) : c.padEnd(16))).join(''))
  for (const s of [...KINDS, null]) {
    const of = can.filter((p) => s === null || p.species === s), n = all.filter((p) => s === null || p.species === s).length
    if (!of.length) continue
    const m = (g: (p: (typeof can)[number]) => number): number => median(of.map(g)), paid = of.map(monthsOf), by = (k: number): string => pc(paid.filter((x) => x <= k).length, of.length).padStart(10)
    console.log(`${(s ?? 'all').padEnd(16)}${String(of.length).padStart(10)}${String(n).padStart(10)} ${f(s ? FB_SPECIES[s].priceM : NaN)} ${f(m((p) => p.digM))} ${f(m((p) => p.walkM))} ${f(m((p) => p.dearerM))} ${f(m((p) => p.gainM), 2)} ${f(median(paid))}${by(12)}${by(18)}${by(24)}${pc(paid.filter((x) => x > 60).length, of.length).padStart(10)}`)
  }
  console.log()
}
for (const [where, all] of [['zoos', zooGround], ['zones with pens', isleGround]] as const) {
  const lanes = all.reduce((n, g) => n + g.lanes, 0), pens = all.reduce((n, g) => n + g.pens, 0)
  console.log(`${all.length} ${where}: ${lanes} squares of staff path that tunnels give back, ${(lanes / Math.max(1, pens)).toFixed(1)} a pen; places for a pen of four by four: ${mean(all.map((g) => g.room[0])).toFixed(1)} before, ${mean(all.map((g) => g.room[1])).toFixed(1)} after`)
}
console.log(`land in the zoo costs ${LAND.plots.map((p) => `$${(p.priceM / (p.columns * H)).toFixed(3)}M`).join(' and ')} a square`)
