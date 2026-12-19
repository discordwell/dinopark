// Usage: node tools/island-table.ts [--seeds 1-20] [--herd] [--zoo research|live] [--07] [--without] [--ranges]
// 07's build order, step 1's check: the island's rules (src/core/island) printing 07 section 6's three herd cases and
// the sweep of starts, exiting 1 unless they are what 07 prints; then (unless --herd) the scripted players of 07
// section 20 over the seeds, each of section 20's rows the rules can make beside 07's numbers, a row marked ">10%"
// where any of its numbers differs from 07's by more than a tenth, ">20%" by more than a fifth (07 step 10's check).
// --zoo research (the default) lands each player with the zoo sim.mjs landed it with (docs/design/round-5/research/parks,
// the zoo at the end of round 3 at 1669aef4); --zoo live plays today's zoo (parkAtRound(seed, player, 3)) to the move.
// The rules play sim.mjs's reading where 07's old words and sim.mjs differed (R158, data/island.ts ISLAND_READINGS);
// --07 plays 07's old words instead (READINGS_07, R158's undo).
// R166 (2), core seventeen: a row whose target ends "(core seventeen)" prints a range for each of its numbers ("3..5"),
// measured from the rules as built, and the check reads "inside the row's range" for it; the other rows, "within a
// fifth". --ranges measures them: each count row over five sets of twenty islands (the research zoo on seeds 1 to 20,
// today's zoo on 1 to 20, 21 to 40, 41 to 60 and 61 to 80), each number its least..most over the five.
import { readFileSync } from 'node:fs'
import { LIGHTS_NOTE } from './islandLightsUndo.ts'
import { HUNTER, ISLAND_READINGS, LETTERS, PREY, READINGS_07, TERRAIN, type IslandTerrain } from '../src/core/data/island.ts'
import { ISLAND_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { cutReading } from '../src/core/island/cut.ts'
import { capOf, herdStep, redOf, suggestedKeep } from '../src/core/island/herd.ts'
import { letterDate } from '../src/core/island/month.ts'
import { ratingOf } from '../src/core/island/rating.ts'
import { zoneIndexOf } from '../src/core/island/zones.ts'
import { playIsland, type IslandGame, type ZooSource } from '../src/core/island/play.ts'
import type { OurZone, Zone } from '../src/core/island/state.ts'
import { zooPlayerOf, zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const doc = readFileSync(new URL('../docs/design/07-island.md', import.meta.url), 'utf8')

// ------------------------------------------------------------------ section 6: three herds, and the sweep
const zoneOf = (terrain: IslandTerrain, fields: number): OurZone => ({
  x: 0, y: 0, terrain, fromTown: 9, people: 0, priceM: 0, land: 'ours', use: { setting: 'tours', track: true, keep: null }, herd: null, pack: null, pens: [],
  fields: (fields === 2 ? [{ planted: -99 }, { planted: -99 }] : fields === 1 ? [{ planted: -99 }] : []) as OurZone['fields'],
  buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
  attention: { zone: 0, herd: 0, pack: 0 }, toursSince: 0, peak: 0, crashes: 0,
})
type Z = { z: OurZone }
const setKeep = (h: Z, keep: number | null): void => { h.z = { ...h.z, use: { setting: 'tours', track: true, keep } } }
const keepNow = (h: Z): number | null => (h.z.use.setting === 'tours' ? h.z.use.keep : null)
function step(h: Z): void {
  const n = herdStep(h.z, 0)
  const keep = keepNow(h)
  const hunters = keep !== null ? Math.min(n.hunters, keep) : n.hunters
  h.z = { ...h.z, herd: h.z.herd && n.prey > 0 ? { kind: h.z.herd.kind, n: n.prey } : null, pack: h.z.pack && hunters > 0 ? { kind: h.z.pack.kind, n: hunters } : null }
}
const pr = (h: Z): string => `${h.z.herd?.n ?? 0}/${h.z.pack?.n ?? 0}`
function herdCase(script: (h: Z, m: number) => void, fields = 2): string[] {
  const h: Z = { z: zoneOf('grass', fields) }
  const row: string[] = []
  for (let m = 0; m <= 24; m++) { script(h, m); row.push(pr(h)); step(h) }
  return row
}
const held = (h: Z, m: number): void => {
  if (m === 0) h.z = { ...h.z, herd: { kind: 'gallimimus', n: 10 } }
  if (m === 4) h.z = { ...h.z, pack: { kind: 'velociraptor', n: 6 } }
  if (m >= 4 && keepNow(h) === null && redOf(h.z, 0) > 0) setKeep(h, suggestedKeep(h.z, 0))
}
const raptorsFirst = (h: Z, m: number): void => {
  if (m === 0) h.z = { ...h.z, pack: { kind: 'velociraptor', n: 6 }, herd: null }
  if (m === 2) h.z = { ...h.z, herd: { kind: 'gallimimus', n: 10 } }
}
const alone = (h: Z, m: number): void => {
  if (m === 0) h.z = { ...h.z, herd: { kind: 'gallimimus', n: 10 } }
  if (m === 4) h.z = { ...h.z, pack: { kind: 'velociraptor', n: 6 } }
}
function sweep(terrain: IslandTerrain, fields: number): string {
  const play1 = (P0: number, R0: number, how: 'once' | 'reads' | 'alone'): { holds: boolean; low: number } => {
    const h: Z = { z: { ...zoneOf(terrain, fields), herd: { kind: 'gallimimus', n: P0 }, pack: { kind: 'velociraptor', n: R0 } } }
    let first: number | null = null
    let low = Infinity
    for (let mo = 0; mo < 36; mo++) {
      const red = redOf(h.z, 0)
      if (how !== 'alone' && keepNow(h) === null && red > 0) { first = suggestedKeep(h.z, 0); setKeep(h, first) }
      else if (how === 'reads' && keepNow(h) !== null && red > 0) {
        if ((h.z.herd?.n ?? 0) < capOf(h.z, 0) / 2) h.z = { ...h.z, herd: { kind: 'gallimimus', n: (h.z.herd?.n ?? 0) + 12 } }
        else setKeep(h, Math.max(2, keepNow(h)! - 2))
      }
      step(h)
      if (mo >= 24) low = Math.min(low, h.z.pack?.n ?? 0)
    }
    // A herd gone to nothing leaves C at 0 (no herd, no count): read C from gallimimus, as sim.mjs's zone keeps its kind.
    const C = Math.floor((TERRAIN[terrain].feeds + fields * 16) / PREY.gallimimus.weight)
    return { holds: low >= Math.max(2, 0.75 * (first ?? Math.max(2, Math.floor(C / 10)))) && (h.z.herd?.n ?? 0) >= C / 4, low }
  }
  const C = TERRAIN[terrain].feeds + fields * 16
  const starts: [number, number][] = []
  for (const P0 of [12, Math.round(C / 4), Math.round(C / 2), Math.round(0.9 * C)]) for (const R0 of [2, 6, 12]) starts.push([P0, R0])
  const n = (how: 'once' | 'reads'): number => starts.filter(([p, r]) => play1(p, r, how).holds).length
  const lo = starts.filter(([p, r]) => play1(p, r, 'alone').low <= 6).length
  return `set at the first red head ${n('once')}/12; reading on (a dozen prey, or the keep 2 lower, under red) ${n('reads')}/12; left alone, 6 or fewer by month 24 to 36: ${lo}/12`
}

const herdLines: string[] = []
// The raptors-first case is on bare grass (C = 80), as sim.mjs's script plays it and 07's label says (R158); the other two on grass with two fields (C = 112).
for (const [name, script, fields] of [['prey first, keep at first red', held, 2], ['raptors first, bare grass (prey at month 2)', raptorsFirst, 0], ['prey first, pack left alone', alone, 2]] as const) {
  herdLines.push(`  ${name.padEnd(43)} ${herdCase(script, fields).filter((_, i) => i <= 12 || i % 3 === 0).join(' ')}`)
}
herdLines.push(`  ${''.padEnd(43)} (months 0-12, then 15, 18, 21, 24)`)
herdLines.push(`  births a head a month (b): ${Object.entries(PREY).map(([k, v]) => `${k} ${v.b}`).join(', ')}; a raptor eats ${HUNTER.velociraptor.n} small a month, a T. rex ${HUNTER.tyrannosaurus.n} large`)
herdLines.push("  The sign's suggested keep held from 12 starts a land (prey 12, C/4, C/2, 0.9C; raptors 2, 6, 12), 36 months:")
for (const [t, f] of [['grass', 0], ['grass', 2], ['forest', 2], ['scrub', 2]] as const) herdLines.push(`    ${t}${f ? ' with 2 fields' : ''}, keep ${Math.floor((TERRAIN[t].feeds + f * 16) / 10)}: ${sweep(t, f)}`)

const block = doc.slice(doc.indexOf('The three cases, prey/raptors'))
const expected = block.slice(block.indexOf('```\n') + 4, block.indexOf('\n```', block.indexOf('```\n') + 4)).split('\n')
console.log("07 section 6: three herds on grass (prey first on two fields, C = 112; raptors first bare, C = 80; cover 4): prey/raptors at the start of each month, and the sweep")
let herdOk = true
expected.forEach((want, i) => {
  const got = herdLines[i] ?? '(missing)'
  const same = got.trimEnd() === want.trimEnd()
  if (!same) herdOk = false
  console.log(same ? got : `${got}\n  07 PRINTS: ${want.trim()}`)
})
if (herdLines.length !== expected.length) herdOk = false
console.log(herdOk ? 'section 6: as 07 prints, line for line' : 'section 6: NOT as 07 prints')
if (process.argv.includes('--herd')) process.exit(herdOk ? 0 : 1)

// ------------------------------------------------------------------ section 20: the scripted players
const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const ZOO = arg('--zoo', 'research')

const t0 = Date.now()
const READINGS = process.argv.includes('--07') ? READINGS_07 : ISLAND_READINGS
const live = new Map<string, ZooSource>()
const liveOf = (p: IslandPlayer, seed: number): ZooSource => { const k = `${zooPlayerOf(p)}-${seed}`; if (!live.has(k)) live.set(k, zooSourceLive(p, seed)); return live.get(k)! }
const gamesOf = (seeds: readonly number[], zoo: string): Record<string, IslandGame[]> =>
  Object.fromEntries(ISLAND_PLAYERS.map((p) => [p, seeds.map((seed) => playIsland(p, seed, zoo === 'live' ? liveOf(p, seed) : zooSourceResearch(p, seed), READINGS))]))
let games: Record<string, IslandGame[]> = gamesOf(SEEDS, ZOO)
const ms = Date.now() - t0

const pct = (xs: number[], q: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]! }
const r1 = (x: number): number => Math.round(x * 10) / 10
const med = (xs: IslandGame[], f: (g: IslandGame) => number, d = 1): number => { const v = median(xs.map(f)); return d === 0 ? Math.round(v) : r1(v) }
const share = (xs: IslandGame[], f: (g: IslandGame) => boolean): string => `${xs.filter(f).length}/${xs.length}`
const mode = <T,>(xs: T[]): [T, number] => { const c = new Map<T, number>(); xs.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1)); return [...c.entries()].sort((a, b) => b[1] - a[1])[0]! }
const sep = (f: (xs: IslandGame[], p: IslandPlayer) => string): string => ISLAND_PLAYERS.map((p) => f(games[p]!, p)).join(' | ')
const ours = (g: IslandGame): OurZone[] => g.island.zones.filter((z): z is OurZone => z.land === 'ours')
const takes = (g: IslandGame): Zone[] => [g.landed.zones[g.landed.landing]!, ...g.clicks.flat().filter((a) => a.do === 'take').map((a) => g.landed.zones[(a as { zone: number }).zone]!)]
const income = (g: IslandGame): number => Object.values(g.island.ledger).reduce((s, x) => s + x, 0)
const firstTime = (g: IslandGame, i: number): boolean => {
  const L = LETTERS[i]!
  const d = g.island.letters.decided.find((x) => x.id === L.id)
  if (d) return d.how === 'first'
  return i === 2 && g.island.letters.open === 2 && g.island.cut?.by === 'part' && g.island.cut.month <= letterDate(g.island, 2)
}
const cutOf = (g: IslandGame) => cutReading(g.island)

function tableRows(): [string, string, string][] {
  const rows: [string, string, string][] = []
  const head = (s: string): void => { rows.push([`-- ${s}`, '', '']) }
  head('the herd')
  const heldRow = herdCase(held)
  rows.push(['prey first, then raptors, held by the sign', 'pack 10-12 from month 8, prey 20+', `${heldRow.slice(8).every((s) => { const [p, r] = s.split('/').map(Number); return r! >= 10 && r! <= 12 && p! >= 20 }) ? 'met' : 'MISSED'}: ${heldRow.slice(8, 25).filter((_, i) => i % 4 === 0).join(' ')}`])
  const rf = herdCase(raptorsFirst, 0).map((s) => Number(s.split('/')[1]))
  rows.push(['raptors first', 'pack under half in 2 months', `${rf[2]! < rf[0]! / 2 ? 'met' : 'MISSED'}: ${herdCase(raptorsFirst, 0).slice(0, 5).join(' ')}`])
  const al = herdCase(alone).map((s) => Number(s.split('/')[1]))
  const peak = Math.max(...al), pAt = al.indexOf(peak)
  rows.push(['a pack left alone', 'peak 24+, then 6 or fewer in 12 months', `${peak >= 24 && al.slice(pAt, pAt + 13).some((x) => x <= 6) ? 'met' : 'MISSED'}: peak ${peak} at month ${pAt}, low ${Math.min(...al.slice(pAt))}`])
  rows.push(['in play: seeds where a pack starved to half (from 8+)', 'readers few; neglect many', sep((xs) => share(xs, (g) => ours(g).some((z) => z.crashes > 0)))])
  head('the economy and the security rating')
  rows.push(['money at the landing $M (moved at month)', 'report', sep((xs) => `${med(xs, (g) => g.landed.cashM, 0)} (${mode(xs.map((g) => g.zoo.movedMonth))[0]})`)])
  rows.push(['first two zones 4+ zones from town (forced by rule 2)', '18/20+', sep((xs) => share(xs, (g) => takes(g).slice(0, 2).every((z) => z.fromTown >= 4)))])
  rows.push(['earned a month at months 3, 6, 12 ($M)', 'rises from cheap land', sep((xs) => [3, 6, 12].map((m) => Math.round(median(xs.map((g) => g.months[Math.min(m, g.months.length - 1)]!.netM)))).join(','))])
  rows.push(['zone-months locked/tours/roam/hunt %', 'each 5%+ (optimiser)', sep((xs) => {
    const t: Record<string, number> = { locked: 0, tours: 0, roam: 0, hunt: 0 }
    for (const g of xs) for (const m of g.months) for (const z of m.zones) if (z.holds) t[z.setting]!++
    const s = Object.values(t).reduce((a, b) => a + b, 0)
    return Object.values(t).map((v) => Math.round((100 * v) / s)).join('/')
  })])
  rows.push(['income %: tours/roam/locked/hunt/kitchen/sales/quest', 'tours largest, 35-70%', sep((xs) => (['tours', 'roam', 'locked', 'hunt', 'kitchen', 'sales', 'quest'] as const).map((k) => Math.round(100 * median(xs.map((g) => g.island.ledger[k] / income(g))))).join('/'))])
  rows.push(['rating of zones with animals at the cut [10th-90th]', 'the aim: 3 (careful 7)', sep((xs) => {
    const v = xs.flatMap((g) => {
      const last = g.months[g.months.length - 1]
      const guests = (i: number): number => last?.zones.find((z) => z.zone === i)?.guests ?? 0
      return cutOf(g).built.map((i) => g.island.zones[i] as OurZone).filter((z) => guests(zoneIndexOf(z)) > 0 || z.herd || z.pack).map((z) => ratingOf(g.island, z))
    })
    return `${median(v)} [${pct(v, 0.1)}-${pct(v, 0.9)}]`
  })])
  rows.push(['letters met by the date: council-Board-investors (open at the cut counts)', 'follower 12-16 of 20 each', sep((xs) => [0, 1, 2].map((i) => xs.filter((g) => firstTime(g, i)).length).join('-'))])
  rows.push(['hunter: seeds he came; his steps paid', 'the no-safari player meets him', sep((xs) => `${xs.filter((g) => g.island.quest.comes !== null).length}; ${med(xs, (g) => g.island.quest.step)}`)])
  rows.push(['cut: month [range]; by part/bell', 'months 12-24; by part', sep((xs) => `${median(xs.map((g) => g.island.cut!.month))} [${Math.min(...xs.map((g) => g.island.cut!.month))}-${Math.max(...xs.map((g) => g.island.cut!.month))}] ${xs.filter((g) => g.island.cut!.by === 'part').length}/${xs.filter((g) => g.island.cut!.by === 'bell').length}`)])
  head('the night as a tour')
  rows.push(['zones built; K of M; seeds a part fewer; % attention route/wake', 'repairs where the time went (here: zones built; K of M only)', sep((xs) => `${med(xs, (g) => cutOf(g).built.length, 0)}; ${med(xs, (g) => cutOf(g).repairs.k, 0)}/${med(xs, (g) => cutOf(g).repairs.zones.length + cutOf(g).repairs.wild.length, 0)}`)])
  head('the animals at the cut')
  rows.push(['raptors wild + penned', '20-34', sep((xs) => `${med(xs, (g) => cutOf(g).wildRaptors, 0)}+${med(xs, (g) => cutOf(g).penRaptors, 0)}`)])
  rows.push(['seeds with 20-34 raptors', '18/20 (neglect: say)', sep((xs) => share(xs, (g) => { const c = cutOf(g); const n = c.wildRaptors + c.penRaptors; return n >= 20 && n <= 34 }))])
  rows.push(['leader: commonest (seeds); a zoo animal; an eldest', 'the most-tended lead', sep((xs) => {
    const m = mode(xs.map((g) => cutOf(g).leaders[0]?.species ?? '-'))
    return `${String(m[0]).slice(0, 5)} ${m[1]}; ${xs.filter((g) => cutOf(g).leaders[0]?.fromZoo).length}; ${xs.filter((g) => cutOf(g).leaders[0]?.eldestOf).length}`
  })])
  rows.push(['pens at night held/den/out', 'all three seen', sep((xs) => (['held', 'den', 'out'] as const).map((s) => med(xs, (g) => cutOf(g).pens.filter((p) => p.state === s).length, 0)).join('/'))])
  head("the day's length")
  rows.push(['seeds with 3+ months and no click (longest)', 'none over 3', sep((xs) => {
    const runs = xs.map((g) => { let run = 0, top = 0, any = 0; for (const c of g.clicks) { if (c.length === 0) run++; else { if (run >= 3) { any = 1; top = Math.max(top, run) } run = 0 } } if (run >= 3) { any = 1; top = Math.max(top, run) } return [any, top] as const })
    return `${runs.filter((r) => r[0]).length} (${Math.max(0, ...runs.map((r) => r[1]))})`
  })])
  return rows
}
const rows = tableRows()

// 07's own column for each row, read from section 20's table as printed: its target and its numbers.
const table = doc.slice(doc.indexOf('## 20. The simulation'))
const tableLines = table.slice(table.indexOf('```\n') + 4, table.indexOf('\n```', table.indexOf('```\n') + 4)).split('\n')
const theirs = (label: string): { target: string; values: string } | null => {
  const line = tableLines.find((l) => l.trim().startsWith(label))
  if (!line) return null
  const cols = line.trim().slice(label.length).trim().split(/\s{2,}/)
  return cols.length >= 2 ? { target: cols[0]!, values: cols.slice(1).join('  ') } : null
}
/** R166 (2): the rows section 20 prints as ranges measured from the rules as built, each marked so in its target. */
const RANGED = '(core seventeen)'
const COUNT_ROWS = [
  'in play: seeds where a pack starved to half (from 8+)', 'first two zones 4+ zones from town (forced by rule 2)', 'rating of zones with animals at the cut [10th-90th]',
  'letters met by the date: council-Board-investors (open at the cut counts)', 'hunter: seeds he came; his steps paid', 'cut: month [range]; by part/bell',
  'zones built; K of M; seeds a part fewer; % attention route/wake', 'raptors wild + penned', 'seeds with 20-34 raptors', 'leader: commonest (seeds); a zoo animal; an eldest',
  'pens at night held/den/out', 'seeds with 3+ months and no click (longest)',
]
const nums = (s: string): number[] => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
/** A ranged row's numbers, each [least, most] ("3..5", or "4" for 4..4); a count row has no sign to read. */
const ranges = (s: string): [number, number][] => (s.match(/\d+(?:\.\d+)?(?:\.\.\d+(?:\.\d+)?)?/g) ?? []).map((t) => { const [lo, hi] = t.split('..').map(Number) as [number, number?]; return [lo, hi ?? lo] })
const cellsOf = (row: string): string[] => row.split(' | ')
const differs = (a: string, b: string, share = 0.1): boolean => {
  const x = nums(a), y0 = nums(b)
  // A row the rules make only in part (its first numbers, as the row's target says) compares those.
  const y = x.length < y0.length && a.split(' | ').length === b.split(' | ').length ? b.split(' | ').flatMap((cell, i) => nums(cell).slice(0, nums(a.split(' | ')[i]!).length)) : y0
  if (x.length !== y.length) return true
  return x.some((v, i) => Math.abs(v - y[i]!) > share * Math.max(Math.abs(v), Math.abs(y[i]!)) + 1e-9)
}
/** R166 (2): every number of the rules' row inside its range (a cell's first numbers, where 07's cell prints more of the sim's). */
const outside = (a: string, b: string): boolean => {
  const A = cellsOf(a), B = cellsOf(b)
  if (A.length !== B.length) return true
  return A.some((cell, i) => {
    const x = cell.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [], r = ranges(B[i]!)
    return x.length > r.length || x.some((v, k) => v < r[k]![0] - 1e-9 || v > r[k]![1] + 1e-9)
  })
}

if (process.argv.includes('--ranges')) {
  // R166 (2): each count row's numbers over five sets of twenty islands, least..most, in section 20's own layout.
  const seeds = (a: number): number[] => Array.from({ length: 20 }, (_, i) => a + i)
  const sets: [number[], string][] = [[seeds(1), 'research'], [seeds(1), 'live'], [seeds(21), 'live'], [seeds(41), 'live'], [seeds(61), 'live']]
  const tables = sets.map(([sd, zoo]) => { games = gamesOf(sd, zoo); return tableRows() })
  console.log(`R166 (2), core seventeen: section 20's count rows as ranges over ${sets.map(([sd, zoo]) => `${zoo} ${sd[0]}-${sd.at(-1)}`).join(', ')}`)
  tables[0]!.forEach(([label], i) => {
    if (!COUNT_ROWS.includes(label)) return
    const t = theirs(label)
    const cells = tables.map((tb) => cellsOf(tb[i]![2]))
    const row = cells[0]!.map((cell, c) => {
      let k = 0
      const ranged = cell.replace(/\d+(\.\d+)?/g, () => {
        const vs = cells.map((cs) => (cs[c]!.match(/\d+(\.\d+)?/g) ?? []).map(Number)[k]).filter((v): v is number => v !== undefined)
        k++
        const lo = Math.min(...vs), hi = Math.max(...vs)
        return lo === hi ? String(lo) : `${lo}..${hi}`
      })
      // 07's own cell prints more of the sim's numbers than the rules make (the night's): those stay as printed.
      const theirCell = t ? cellsOf(t.values)[c] ?? '' : ''
      const rest = theirCell.split('; ').slice(cell.split('; ').length)
      return [ranged, ...rest].join('; ')
    }).join(' | ')
    const target = t ? (t.target.endsWith(RANGED) ? t.target : `${t.target} ${RANGED}`) : RANGED
    console.log(`  ${label.padEnd(74)} ${target.padEnd(Math.max(39, target.length + 1))} ${row}`)
  })
  process.exit(0)
}

console.log()
console.log(`07 section 20, the scripted players on seeds ${s0}-${s1} (${ZOO} zoo; ${READINGS === READINGS_07 ? "07's old readings (--07)" : "sim.mjs's readings (R158)"}; ${LIGHTS_NOTE}; ${(ms / 1000).toFixed(1)} s). Columns: ${ISLAND_PLAYERS.join(' | ')}. Each row: the rules here, then 07's.`)
let off = 0
const fifth: string[] = []
const out: string[] = []
for (const [label, target, mine] of rows) {
  if (!target && !mine) { console.log(`  ${label}`); continue }
  const t = theirs(label)
  const ranged = !!t && t.target.endsWith(RANGED)
  const flag = t === null ? '' : ranged ? (outside(mine, t.values) ? '  OUTSIDE' : '') : differs(mine, t.values, 0.2) ? '  >20%' : differs(mine, t.values) ? '  >10%' : ''
  if (flag && !ranged) off++
  if (flag === '  >20%') fifth.push(label)
  if (flag === '  OUTSIDE') out.push(label)
  console.log(`  ${label}  [${target}]${flag}\n      here: ${mine}\n      07:   ${t?.values ?? '(no row in 07)'}${ranged ? '  (ranges)' : ''}`)
}
console.log(`rows off by more than a tenth: ${off}`)
// 07 step 10's check (core sixteen, step 3; R166 (2), core seventeen): every median within a fifth of section 20's rows,
// and inside the row's range where the row prints ranges.
console.log(`rows off by more than a fifth: ${fifth.length}${fifth.length ? `: ${fifth.join('; ')}` : ''}`)
console.log(`rows outside their range: ${out.length}${out.length ? `: ${out.join('; ')}` : ''}`)
process.exit(herdOk && (out.length === 0 || ZOO !== 'research' || s0 !== 1 || s1 !== 20) ? 0 : 1)
