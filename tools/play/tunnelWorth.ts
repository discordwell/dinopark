/**
 * What it is worth that guests walk all the way round a pen, by the game's own reckoning, and what a square of keepers' tunnel may cost for it (the owner, 2026-12-29:
 * "letting people walk all the way round is (usually) worth the cost!", "dinosaurs are expensive so it's financial sense"). It changes no rule.
 *   node tools/play/tunnelWorth.ts [zoos=8] [islands=8] [months=12] [isleMonths=20]      zoos and islands: seeds 1 to so many, each by three builders and by two
 *
 * What a further side is taken to bring, each from a number the game has: a look of its own, bought for at a stall there (RUN_MONEY.treatM), by the share of parties that stop at a platform
 * they pass on their way (RUN_GUESTS.stopsOnTheWay); room for as many parties more; the third star where a staff path alone spoils the view; a tower's pack seen from any side.
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_FENCE, FB_SPECIES, LAY, STAR_SHARE, TAGS, TOWER, type BuildingKind } from '../../src/core/data/frontBack.ts'
import { PEN } from '../../src/core/data/areas.ts'
import { RUN_GUESTS, RUN_MONEY } from '../../src/core/data/running.ts'
import { LAND_PLAYERS } from '../../src/core/areas/landPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { KIND, TURNS, cellOf, cheb, endsOf, isLane, isPath, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../src/core/frontback/park.ts'
import { keeperSteps, pensOf } from '../../src/core/frontback/rules.ts'
import { MONTH_TICKS } from '../../src/core/running/clock.ts'
import { playRunning } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'
import { tickRun } from '../../src/core/running/step.ts'

const [zoos = 8, islands = 8, monthsOn = 12, isleMonths = 20] = process.argv.slice(2).map(Number)
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
const mean = (a: readonly number[]): number => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : 0)
const median = (a: readonly number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1]! : NaN }
const f1 = (n: number): string => (Number.isFinite(n) ? n.toFixed(1) : '-'), f2 = (n: number): string => (Number.isFinite(n) ? n.toFixed(2) : '-'), pc = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`

/** The walk round a pen: what it takes yet, $M, and how many of its four sides can be walked along at all. */
function ringOf(park: FbPark, pen: FbPen): { readonly priceM: number; readonly open: number; readonly squares: number } {
  const x0 = xOf(pen.corner) - 1, y0 = yOf(pen.corner) - 1, s = sideOf(pen) + 1, price = (c: number): number => {
    if (c < 0) return Infinity
    const k = park.kind[c]!, t = park.terrain[c]
    if (isPath(k)) return 0
    if (k !== KIND.free && !isLane(k)) return Infinity
    return t === 'ridge' ? Infinity : t === 'water' ? LAY.path.water : t === 'forest' ? LAY.path.forest : LAY.path.open
  }
  const along = [Array.from({ length: s + 1 }, (_, i) => cellOf(x0 + i, y0)), Array.from({ length: s + 1 }, (_, i) => cellOf(x0 + s, y0 + i)), Array.from({ length: s + 1 }, (_, i) => cellOf(x0 + i, y0 + s)), Array.from({ length: s + 1 }, (_, i) => cellOf(x0, y0 + i))]
  const all = new Set(along.flat()), can = along.filter((side) => side.slice(1, -1).every((c) => price(c) < Infinity))
  let priceM = 0, squares = 0
  for (const c of all) { const p = price(c); if (p > 0 && p < Infinity) { priceM += p; squares++ } }
  return { priceM, open: can.length, squares }
}

/** Why a pen has not its third star. */
type Why = 'path' | 'house' | 'both'
interface Look { readonly species: SpeciesId; readonly stars: number; readonly priceM: number; /** Guests a month who come for it, and guests who look at it. */ readonly draws: number; readonly looks: number; readonly ownM: number; readonly moreM: readonly number[]; readonly starM: number; readonly ringM: number; readonly open: number; readonly steps: number; readonly why: Why | null }
const seen: Look[] = [], isleSeen: { readonly species: SpeciesId; readonly priceM: number; readonly ownM: number; /** With what its guests pay besides: the night, and whatever else they came by. */ readonly wholeM: number; readonly upkeepM: number; readonly ringM: number; readonly steps: number; readonly open: number; readonly stars: number }[] = []
const why = { zoo: { pens: 0, three: 0, path: 0, house: 0, both: 0, bowl: 0 }, isle: { pens: 0, three: 0, path: 0, house: 0, both: 0, bowl: 0 } }, houses = new Map<BuildingKind, number>()
const hides = { parks: 0, with: 0, pieces: 0, hedges: 0 }, lanes = { squares: 0, pens: 0, under: 0 }, starGains = { guests: 0, all: 0 }

function whys(park: FbPark, on: (typeof why)['zoo']): Map<number, Why> {
  const out = new Map<number, Why>()
  for (const p of reading(park).pens) {
    on.pens++
    if (p.stars === 3) on.three++
    if (p.lack === 'bowl') on.bowl++
    if (p.lack !== 'eye') continue
    const works = p.spoiledBy.map((c) => (isLane(park.kind[c]!) ? 'path' : 'house')), is: Why = works.every((w) => w === 'path') ? 'path' : works.every((w) => w === 'house') ? 'house' : 'both'
    on[is]++
    out.set(p.pen.id, is)
    for (const c of p.spoiledBy) if (!isLane(park.kind[c]!)) { const b = park.buildings.find((x) => x.id === park.owner[c]); if (b) houses.set(b.kind, (houses.get(b.kind) ?? 0) + 1) }
  }
  hides.parks++
  const roofs = (park.decor ?? []).filter((d) => d.kind === 'roof').length, hedges = (park.decor ?? []).filter((d) => d.kind === 'hedge' || d.kind === 'wall').length
  if (roofs) hides.with++
  hides.pieces += roofs; hides.hedges += hedges
  lanes.squares += park.kind.reduce((n, k) => n + (isLane(k) ? 1 : 0), 0); lanes.under += park.kind.reduce((n, k) => n + (k === KIND.under ? 1 : 0), 0); lanes.pens += park.pens.length
  return out
}

/** The best pack of three a platform sees with so many of each pen's sides to look from, in guests a month a tower on it would add; the sides in the order front, back, then the two others. */
function packs(park: FbPark, sides: number): number[] {
  const { base, plain } = pensOf(park)
  const spots = park.pens.map((p) => { const at = TURNS.indexOf(p.turn); return [0, 2, 1, 3].slice(0, sides).map((d) => endsOf(p.corner, sideOf(p), TURNS[(at + d) % 4]!).front).filter((c) => c >= 0) })
  return park.pens.map((_, i) => {
    if (!base[i]!.seen) return 0
    let top = 0
    for (const spot of spots[i]!) for (const tag of TAGS) {
      const best = new Map<SpeciesId, number>()
      park.pens.forEach((q, j) => { if (base[j]!.seen && FB_SPECIES[q.species].tags.includes(tag) && spots[j]!.some((c) => cheb(c, spot) <= TOWER.view[0])) best.set(q.species, Math.max(best.get(q.species) ?? 0, plain[j]!.g)) })
      const three = [...best.values()].sort((a, b) => b - a).slice(0, 3)
      if (three.length === 3) top = Math.max(top, TOWER.bonus[0] * three.reduce((n, g) => n + g, 0))
    }
    return top
  })
}
const towers = [1, 2, 3, 4].map(() => ({ can: 0, guests: 0 })), rail = [1, 2, 3, 4].map(() => ({ guests: 0, takenM: 0, full: 0, looked: 0 }))
let penCount = 0

for (let seed = 1; seed <= zoos!; seed++) for (const builder of ['follower', 'optimiser', 'careful'] as const) {
  const { run } = playRunning(seed, builder, { days: monthsOn!, leaves: true })
  if (run.stage === 'moved' || run.park.pens.length < 3) continue
  const { park } = run, lacks = whys(park, why.zoo), steps = keeperSteps(park), read = pensOf(park)
  const looked = new Map<number, number>()
  // The zoo as it stands, three months on with nobody building; the same with room at each rail for two, three and four times as many.
  for (let k = 1; k <= 4; k++) {
    const on = structuredClone(run) as Run, room = RUN_GUESTS.room as { plain: number; 3: number; 5: number }, was = { ...room }
    room.plain *= k; room[3] *= k; room[5] *= k
    // The sights of a park are kept with it: this one is another.
    ;(on as { park: FbPark }).park = { ...on.park }
    on.escape = null
    for (let m = 0; m < 3; m++) {
      const until = (Math.floor(on.tick / MONTH_TICKS) + 1) * MONTH_TICKS
      let last = on.today
      while (on.tick < until && !on.escape) { last = on.today; tickRun(on) }
      if (on.escape) { on.escape = null; while (on.tick < until) { last = on.today; tickRun(on); on.escape = null } }
      if (m === 0) continue
      rail[k - 1]!.guests += last.guests; rail[k - 1]!.takenM += last.takenM
      for (const [id, d] of last.pens) { rail[k - 1]!.full += d.gaveUp.full; rail[k - 1]!.looked += d.looked; if (k === 1) looked.set(id, (looked.get(id) ?? 0) + d.looked / 2) }
    }
    Object.assign(room, was)
    if (k === 1) park.pens.forEach((p, i) => {
      const r = read.base[i]!, g = read.plain[i]!.g, looks = looked.get(p.id) ?? 0, stop = RUN_GUESTS.stopsOnTheWay, treat = RUN_MONEY.treatM[r.stars]!
      const why_ = lacks.get(p.id) ?? null, asThree = why_ === 'path' ? g / STAR_SHARE[2]! - g : 0
      starGains.guests += asThree; starGains.all += g
      const ring = ringOf(park, p), back = penEnds(p).back
      seen.push({ species: p.species, stars: r.stars, priceM: FB_SPECIES[p.species].priceM + FB_FENCE[p.fence].priceM, draws: g, looks, ownM: g * RUN_MONEY.gateM + looks * treat, moreM: [1, 2, 3].map((n) => looks * treat * stop * n), starM: asThree * RUN_MONEY.gateM + (why_ === 'path' ? looks * (RUN_MONEY.treatM[3] - RUN_MONEY.treatM[2]) : 0), ringM: ring.priceM, open: ring.open, steps: back >= 0 && steps[back]! >= 0 ? steps[back]! + 1 : NaN, why: why_ })
    })
  }
  penCount += park.pens.length
  for (let s = 1; s <= 4; s++) for (const g of packs(park, s)) if (g > 0) { towers[s - 1]!.can++; towers[s - 1]!.guests += g }
}

let isles = 0
const held = new Map<string, number>(), perGuests: number[] = []
for (let seed = 1; seed <= islands!; seed++) for (const player of LAND_PLAYERS.slice(0, 2)) {
  const { isle } = playIsle(seed, landingZoo(seed), player, isleMonths!)
  isles++
  const r = readIsle(isle), perGuest = r.guests > 0 ? r.takesM / r.guests : 0
  held.set(r.heldBy, (held.get(r.heldBy) ?? 0) + 1)
  perGuests.push(perGuest)
  for (const a of r.areas) {
    const { site } = a.area
    if (!site.pens.length) continue
    whys(site, why.isle)
    const steps = keeperSteps(site), share = a.wanted > 0 ? (a.guests / a.wanted) * a.comfort : 0
    for (const row of a.pens) {
      const p = site.pens.find((q) => q.id === row.pen)!, { back } = penEnds(p), ring = ringOf(site, p), stars = a.site.pens.find((q) => q.pen.id === row.pen)!.stars
      isleSeen.push({ species: p.species, priceM: FB_SPECIES[p.species].priceM + FB_FENCE[p.fence].priceM, ownM: row.guests * share * row.feeM * row.walk, wholeM: row.guests * share * perGuest, upkeepM: FB_SPECIES[p.species].large ? PEN.upkeepM.rex : FB_SPECIES[p.species].side >= 4 ? PEN.upkeepM.large : PEN.upkeepM.small, ringM: ring.priceM, steps: back >= 0 && steps[back]! >= 0 ? steps[back]! + 1 : NaN, open: ring.open, stars })
    }
  }
}

console.log(`${zoos! * 3} zoos of ${monthsOn} months, ${penCount} pens; ${isles} islands of ${isleMonths} months, ${why.isle.pens} pens\n`)
for (const [where, w] of Object.entries(why)) console.log(`${where}: ${w.pens} pens, ${pc(w.three, w.pens)} have three stars, ${pc(w.bowl, w.pens)} are not fed; "guests see staff areas" in ${w.path + w.house + w.both} (${pc(w.path + w.house + w.both, w.pens)}): by a staff path alone ${w.path}, by a house alone ${w.house}, by both ${w.both}`)
console.log(`houses seen, squares: ${[...houses].map(([k, n]) => `${k} ${n}`).join(', ')}`)
console.log(`third star for those a staff path alone spoils: ${Math.round(starGains.guests)} guests a month more in all the zoos on ${Math.round(starGains.all)} (${pc(starGains.guests, starGains.all)})`)
console.log(`"Hides staff paths": ${hides.pieces} pieces on ${hides.with} of ${hides.parks} sites; hedges and walls ${hides.hedges}`)
console.log(`staff paths: ${lanes.squares} squares for ${lanes.pens} pens, ${f1(lanes.squares / Math.max(1, lanes.pens))} a pen; ${lanes.under} under a walk\n`)
console.log('room at the rail x1 to x4 (two months, nobody building):')
rail.forEach((r, i) => console.log(`  x${i + 1}: ${r.guests} guests, $${r.takenM.toFixed(0)}M taken, ${r.looked} looks, ${r.full} turned away because it was full`))
console.log('a pack of three in view of a platform, looking from 1 to 4 sides of every pen:')
towers.forEach((t, i) => console.log(`  ${i + 1}: ${t.can} of ${penCount} pens (${pc(t.can, penCount)}), ${Math.round(t.guests / Math.max(1, t.can))} guests a month a tower there`))

const TRY = [0.1, 0.3, 0.5, 0.8, 1.2, 2]
const row = (cells: readonly string[]): string => cells.map((c, i) => (i ? c.padStart(9) : c.padEnd(15))).join('')
console.log('\nzoo, a pen of a kind, medians a month ($M): what it earns with one side; with two, three, four; months until ring and tunnel have paid at a square of so much')
console.log(row(['', 'pens', 'animal', 'one', 'two', 'three', 'four', 'ring', 'squares', ...TRY.map((t) => `at ${t}`), '12 mo', '24 mo']))
for (const s of KINDS) {
  const of = seen.filter((p) => p.species === s && p.stars === 3 && Number.isFinite(p.steps))
  if (!of.length) continue
  const m = (g: (p: Look) => number): number => median(of.map(g))
  const own = m((p) => p.ownM), four = m((p) => p.moreM[2]!), ring = m((p) => p.ringM), sq = m((p) => p.steps)
  console.log(row([s, `${of.length}`, f1(m((p) => p.priceM)), f2(own), f2(own + m((p) => p.moreM[0]!)), f2(own + m((p) => p.moreM[1]!)), f2(own + four), f1(ring), f1(sq), ...TRY.map((t) => f1(median(of.map((p) => (p.ringM + p.steps * t) / p.moreM[2]!)))), f2((four * 12 - ring) / sq), f2((four * 24 - ring) / sq)]))
}
const ratio = median(seen.filter((p) => p.stars === 3 && p.ownM > 0).map((p) => p.moreM[2]! / p.ownM))
console.log(`\nfour sides bring ${pc(ratio, 1)} more than one in the zoo (median). On the island a guest pays once, for what he came for, and a further side brings nothing by today's rules; the same share more there:`)
console.log(row(['', 'pens', 'animal', 'one', 'food', 'four', 'ring', 'squares', 'pen pays', ...TRY.map((t) => `at ${t}`), '12 mo', '24 mo']))
for (const s of KINDS) {
  const of = isleSeen.filter((p) => p.species === s && Number.isFinite(p.steps) && p.ownM > 0)
  if (!of.length) continue
  const m = (g: (p: (typeof of)[number]) => number): number => median(of.map(g)), own = m((p) => p.ownM), more = own * ratio, ring = m((p) => p.ringM), sq = m((p) => p.steps)
  console.log(row([s, `${of.length}`, f1(m((p) => p.priceM)), f2(own), f2(m((p) => p.upkeepM)), f2(own + more), f1(ring), f1(sq), f1(median(of.map((p) => p.priceM / Math.max(1e-6, p.ownM - p.upkeepM)))), ...TRY.map((t) => f1(median(of.map((p) => (p.ringM + p.steps * t) / (p.ownM * ratio))))), f2((more * 12 - ring) / sq), f2((more * 24 - ring) / sq)]))
}
console.log(`\nthe same on the island with all that a guest leaves there, $${f2(median(perGuests))}M (the median), where it is animals the island wants and not beds or planes (now held by: ${[...held].map(([k, n]) => `${k} ${n}`).join(', ')}):`)
console.log(row(['', 'pens', 'animal', 'one', 'food', 'four', 'ring', 'squares', 'pen pays', ...TRY.map((t) => `at ${t}`), '12 mo', '24 mo']))
for (const s of KINDS) {
  const of = isleSeen.filter((p) => p.species === s && Number.isFinite(p.steps) && p.wholeM > 0)
  if (!of.length) continue
  const m = (g: (p: (typeof of)[number]) => number): number => median(of.map(g)), own = m((p) => p.wholeM), more = own * ratio, ring = m((p) => p.ringM), sq = m((p) => p.steps)
  console.log(row([s, `${of.length}`, f1(m((p) => p.priceM)), f2(own), f2(m((p) => p.upkeepM)), f2(own + more), f1(ring), f1(sq), f1(median(of.map((p) => p.priceM / Math.max(1e-6, p.wholeM - p.upkeepM)))), ...TRY.map((t) => f1(median(of.map((p) => (p.ringM + p.steps * t) / (p.wholeM * ratio))))), f2((more * 12 - ring) / sq), f2((more * 24 - ring) / sq)]))
}
// The same for less a side: what the four together bring as a tower of three does (TOWER.bonus), in place of a look bought at each. The island with all that a guest leaves there.
for (const [says, more] of [[`as many looks more as pass by (${pc(ratio, 1)})`, null], [`as much as a tower of three (${pc(TOWER.bonus[0], 1)})`, TOWER.bonus[0]]] as const) {
  const zoo = seen.filter((p) => p.stars > 0 && Number.isFinite(p.steps)).map((p) => ({ ...p, gainM: more === null ? p.moreM[2]! : p.ownM * more })), there = isleSeen.filter((p) => Number.isFinite(p.steps)).map((p) => ({ ...p, gainM: p.wholeM * (more ?? ratio) }))
  console.log(`\nfour sides bring ${says}; months until ring and tunnel have paid, medians, zoo | island`)
  console.log(row(['', ...TRY.map((t) => `at ${t}`), '|', ...TRY.map((t) => `at ${t}`)]))
  const months = (all: readonly { readonly ringM: number; readonly steps: number; readonly gainM: number }[], t: number): number[] => all.map((p) => (p.ringM + p.steps * t) / Math.max(1e-9, p.gainM))
  for (const k of KINDS) console.log(row([k, ...TRY.map((t) => f1(median(months(zoo.filter((p) => p.species === k), t)))), '|', ...TRY.map((t) => f1(median(months(there.filter((p) => p.species === k), t))))]))
  for (const [name, is] of [['by 12 months', (m: number) => m <= 12], ['by 24', (m: number) => m <= 24], ['by 36', (m: number) => m <= 36], ['not by 60', (m: number) => m > 60]] as const) console.log(row([name, ...TRY.map((t) => pc(months(zoo, t).filter(is).length, zoo.length)), '|', ...TRY.map((t) => pc(months(there, t).filter(is).length, there.length))]))
}
console.log(`\nsides that can be walked along: zoo ${[1, 2, 3, 4].map((n) => `${n}: ${pc(seen.filter((p) => p.open === n).length, seen.length)}`).join(', ')}; island ${[0, 1, 2, 3, 4].map((n) => `${n}: ${pc(isleSeen.filter((p) => p.open === n).length, isleSeen.length)}`).join(', ')}`)
console.log(`a pen's way to its yard, squares: ${[4, 7, 10, 14].map((n) => `up to ${n}: ${pc([...seen, ...isleSeen].filter((p) => p.steps <= n).length, seen.length + isleSeen.length)}`).join(', ')}; mean ${f1(mean([...seen, ...isleSeen].filter((p) => Number.isFinite(p.steps)).map((p) => p.steps)))}`)
