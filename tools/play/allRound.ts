/**
 * What a tunnel and the walk all the way round a pen come to by the rules as they are: months until they have paid, kind by kind, for a pen that stands with a back area and for one that is
 * placed so from the first; how much of its other sides guests see of a pen anyway; and what the ground is worth that a back area takes and a tunnel does not.
 *   node tools/play/allRound.ts [zoos=8] [islands=8] [months=12] [isleMonths=20]      zoos and islands: seeds 1 to so many, each by three builders and by two, who know nothing of tunnels
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { ALL_ROUND, DIG, FB_SPECIES, LAND, LAY } from '../../src/core/data/frontBack.ts'
import { tryAct } from '../../src/core/areas/acts.ts'
import { fitCorners } from '../../src/core/areas/fits.ts'
import { LAND_PLAYERS } from '../../src/core/areas/landPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { LENT_M } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { H, KIND, TURNS, isLane, type FbPark } from '../../src/core/frontback/park.ts'
import { playRunning } from '../../src/core/running/play.ts'

const [zoos = 8, islands = 8, months = 12, isleMonths = 20] = process.argv.slice(2).map(Number)
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
const sorted = (a: readonly number[]): number[] => [...a].sort((x, y) => x - y)
const median = (a: readonly number[]): number => { const s = sorted(a); return s.length ? s[s.length >> 1]! : NaN }
const mean = (a: readonly number[]): number => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length)
const f = (n: number, d = 1): string => (Number.isFinite(n) ? n.toFixed(d) : '-').padStart(8), pc = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`

/** One pen that stood with a back area: what a tunnel in its place and the walk round it cost, what they bring a month, and what the same costs more than a back area for one placed so. */
interface Pen { readonly species: SpeciesId; readonly digM: number | null; readonly ringM: number; readonly gainM: number; readonly moreM: number; readonly had: number; readonly sides: number }
const inZoo: Pen[] = [], onIsle: Pen[] = []
interface Ground { readonly lanes: number; readonly pens: number; /** Places for a pen of four squares by four, before and after every back area is a tunnel. */ readonly room: readonly [number, number]; readonly fits: readonly [boolean, boolean] }
const zooGround: Ground[] = [], isleGround: Ground[] = []

const laneM = (park: FbPark, now: FbPark): number => { let m = 0; for (let c = 0; c < park.kind.length; c++) if (isLane(park.kind[c]!) && !isLane(now.kind[c]!)) m += park.terrain[c] === 'forest' ? LAY.lane.forest : park.terrain[c] === 'water' ? LAY.lane.water : LAY.lane.open; return m }
const lanesOf = (park: FbPark): number => park.kind.reduce((n, k) => n + (k === KIND.lane ? 1 : 0), 0)

/** What a guest more leaves in this zoo, by its own last months. */
for (let seed = 1; seed <= zoos; seed++) for (const builder of ['follower', 'optimiser', 'careful'] as const) {
  const { run } = playRunning(seed, builder, { days: months, leaves: true, keepers: 'back' }), late = run.past.slice(-3), guestM = late.reduce((n, d) => n + d.takenM, 0) / Math.max(1, late.reduce((n, d) => n + d.guests, 0))
  const park: FbPark = { ...run.park, cashM: 1e6, over: false, attack: null }, was = reading(park)
  for (const p of was.pens) {
    const dug = act(park, { type: 'tunnel', id: p.pen.id }), at = dug.ok ? dug.park : park, ring = act({ ...at, cashM: 1e6 }, { type: 'round', id: p.pen.id }), then = ring.ok ? ring.park : at, now = reading(then)
    inZoo.push({ species: p.pen.species, digM: dug.ok ? dug.priceM : null, ringM: ring.ok ? ring.priceM : 0, gainM: (now.guests - was.guests) * guestM, moreM: (dug.ok ? dug.priceM + laneM(park, dug.park) * (DIG.backGives - 1) : 0) + (ring.ok ? ring.priceM : 0), had: p.round, sides: now.pens.find((q) => q.pen.id === p.pen.id)!.round })
  }
  const all = [...park.pens, ...park.buildings].reduce<FbPark>((on, { id }) => { const o = act({ ...on, cashM: 1e6 }, { type: 'tunnel', id }); return o.ok ? o.park : on }, park)
  const room = (on: FbPark, way: 'back' | 'tunnel'): number => { let n = 0; for (let corner = 0; corner < on.kind.length; corner++) if (TURNS.some((turn) => act({ ...on, cashM: 1e6 }, { type: 'pen', species: 'stegosaurus', corner, turn, fence: 'wire', way }).ok)) n++; return n }
  const before = room(park, 'back'), after = room(all, 'tunnel')
  zooGround.push({ lanes: lanesOf(park) - lanesOf(all), pens: park.pens.length, room: [before, after], fits: [before > 0, after > 0] })
}
for (let seed = 1; seed <= islands; seed++) for (const player of LAND_PLAYERS.slice(0, 2)) {
  const isle: Isle = { ...playIsle(seed, landingZoo(seed), player, isleMonths, { keepers: 'back' }).isle, cashM: LENT_M }
  for (const area of isle.areas) {
    const does = (on: Isle, action: Action) => tryAct({ ...on, cashM: LENT_M }, { do: 'site', area: area.id, action }), stars = reading(area.site).pens
    for (const p of area.site.pens) {
      const dug = does(isle, { type: 'tunnel', id: p.id }), at = dug.ok ? dug.isle : isle, ring = does(at, { type: 'round', id: p.id }), then = (ring.ok ? ring.isle : at).areas.find((a) => a.id === area.id)!.site
      onIsle.push({ species: p.species, digM: dug.ok ? dug.priceM : null, ringM: ring.ok ? ring.priceM : 0, gainM: (dug.ok ? dug.netM : 0) + (ring.ok ? ring.netM : 0), moreM: (dug.ok ? dug.priceM + laneM(area.site, at.areas.find((a) => a.id === area.id)!.site) * (DIG.backGives - 1) : 0) + (ring.ok ? ring.priceM : 0), had: stars.find((q) => q.pen.id === p.id)!.round, sides: reading(then).pens.find((q) => q.pen.id === p.id)!.round })
    }
    if (!area.site.pens.length) continue
    const after = [...area.site.pens, ...area.site.buildings].reduce<Isle>((on, { id }) => { const o = does(on, { type: 'tunnel', id }); return o.ok ? o.isle : on }, isle).areas.find((a) => a.id === area.id)!
    const room = (a: typeof area): number => new Set(TURNS.flatMap((t) => fitCorners(a, { pen: 'stegosaurus' }, t))).size, n = room(area), m = room(after)
    isleGround.push({ lanes: lanesOf(area.site) - lanesOf(after.site), pens: area.site.pens.length, room: [n, m], fits: [n > 0, m > 0] })
  }
}

const months_ = (p: Pen, priceM: number): number => (p.gainM > 1e-6 ? Math.max(0, priceM) / p.gainM : Infinity)
for (const [where, all] of [[`${zoos * 3} zoos of ${months} months`, inZoo], [`${islands * 2} islands of ${isleMonths} months`, onIsle]] as const) {
  const can = all.filter((p) => p.digM !== null)
  console.log(`${where}: ${all.length} pens; ${pc(all.length - can.length, all.length)} can have no tunnel (water or rock between them and a yard). Of their other three sides guests see ${pc(mean(all.map((p) => p.had)), 1)} before, by walks that pass anyway, and ${pc(mean(can.map((p) => p.sides)), 1)} once the walk goes round`)
  console.log(['', 'pens', 'animal', 'tunnel', 'walk', 'brings', 'months', 'new, dearer', 'months', 'by 12', 'by 24', 'not by 60'].map((c, i) => (i ? c.padStart(i === 7 ? 13 : 9) : c.padEnd(16))).join(''))
  for (const s of [...KINDS, null]) {
    const of = can.filter((p) => s === null || p.species === s)
    if (!of.length) continue
    const m = (g: (p: Pen) => number): number => median(of.map(g)), paid = of.map((p) => months_(p, p.moreM))
    console.log(`${(s ?? 'all').padEnd(16)}${String(of.length).padStart(9)} ${f(s ? FB_SPECIES[s].priceM : NaN)} ${f(m((p) => p.digM!))} ${f(m((p) => p.ringM))} ${f(m((p) => p.gainM), 2)} ${f(m((p) => months_(p, p.digM! + p.ringM)))}     ${f(m((p) => p.moreM))} ${f(median(paid))} ${pc(paid.filter((x) => x <= 12).length, of.length).padStart(8)} ${pc(paid.filter((x) => x <= 24).length, of.length).padStart(8)} ${pc(paid.filter((x) => x > 60).length, of.length).padStart(8)}`)
  }
  console.log()
}
for (const [where, all] of [['zoos', zooGround], ['zones with pens', isleGround]] as const) {
  const lanes = all.reduce((n, g) => n + g.lanes, 0), pens = all.reduce((n, g) => n + g.pens, 0)
  console.log(`${all.length} ${where}: ${lanes} squares of back area that tunnels give back, ${(lanes / Math.max(1, pens)).toFixed(1)} a pen, ${(lanes / all.length).toFixed(1)} each; places for a pen of four by four: ${mean(all.map((g) => g.room[0])).toFixed(1)} before, ${mean(all.map((g) => g.room[1])).toFixed(1)} after; room for one more in ${pc(all.filter((g) => g.fits[0]).length, all.length)} before, ${pc(all.filter((g) => g.fits[1]).length, all.length)} after`)
}
console.log(`land in the zoo costs ${LAND.plots.map((p) => `$${(p.priceM / (p.columns * H)).toFixed(3)}M`).join(' and ')} a square; a square of tunnel $${DIG.squareM}M; the sides bring up to ${pc(ALL_ROUND.more, 1)}`)
