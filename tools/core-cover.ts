// Usage: node tools/core-cover.ts [--seeds 1-60] [--packed 1-20]
// R146: can s.7 always be met? For each park, whether a set of legal station places covers every guest
// path (src/core/frontback/cover.ts coverOf, greedy, money aside) and, when not, how many uncovered path
// cells no legal place reaches at all (those no set can cover). Parks: the three scripted players' parks
// as the Ministry's round opens and as it ends, on --seeds; and parks packed as full as the rules allow
// (--packed seeds): pens first-fit edge to edge in the Ministry's round, lanes between, a yard where one fits.
import { SECTIONS } from '../src/core/data/frontBack.ts'
import { act, type Action } from '../src/core/frontback/actions.ts'
import { coverOf, stationPlaces } from '../src/core/frontback/cover.ts'
import { KIND, type FbPark } from '../src/core/frontback/park.ts'
import { parkAtRound } from '../src/core/frontback/play.ts'
import { PLAYERS, advice } from '../src/core/frontback/players.ts'
import { uncoveredPath } from '../src/core/frontback/rules.ts'
import { packed } from '../src/core/testing/packedPark.ts'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const range = (s: string): number[] => { const [a, b] = s.split('-').map(Number) as [number, number]; return Array.from({ length: b - a + 1 }, (_, i) => a + i) }
const LICENCE = SECTIONS.s7.round

/**
 * R146: the advisor's s.7 clicks followed (a station, or the sale he names and the station after it) until
 * s.7 is met: the clicks and sales it took, or null when he names nothing more first. Money aside.
 */
function followed(start: FbPark): { clicks: number; sales: number } | null {
  let park: FbPark = { ...start, cashM: Infinity }
  let clicks = 0, sales = 0
  for (let i = 0; i < 20; i++) {
    if (!uncoveredPath(park).length) return { clicks, sales }
    const a = advice(park)

    // Sections before s.7 (the control room) are met as he names them; s.14 after it is not this tool's.
    if (!a.click || (a.need.kind !== 'section')) return null
    for (const click of [a.click, ...(a.then ? [a.then] : [])]) {
      const out = act(park, click)
      if (!out.ok) return null
      park = out.park
      clicks++
      if (click.type === 'sell') sales++
    }

  }
  return null
}

interface Row { name: string; path: number; open: number; cover: Action[] | null; unreachable: number; advised: { clicks: number; sales: number } | null }
function measure(name: string, park: FbPark): Row {
  const open = uncoveredPath(park)
  const cover = coverOf(park)
  const reached = new Set(stationPlaces(park).flatMap((p) => p.covers))
  return { name, path: park.kind.filter((k) => k === KIND.path || k === KIND.under).length, open: open.length, cover, unreachable: open.filter((c) => !reached.has(c)).length, advised: cover ? null : followed(park) }
}

const rows: Row[] = []
for (const seed of range(arg('seeds', '1-60'))) {
  for (const player of PLAYERS) {
    rows.push(measure(`${player}-${seed} opens`, parkAtRound(seed, player, LICENCE)))
    rows.push(measure(`${player}-${seed} ends`, parkAtRound(seed, player, LICENCE + 1)))
  }
}
for (const seed of range(arg('packed', '1-20'))) rows.push(measure(`packed-${seed}`, packed(seed)))

const groups = new Map<string, Row[]>()
for (const r of rows) {
  const g = r.name.startsWith('packed') ? 'packed' : `${r.name.split('-')[0]} ${r.name.endsWith('opens') ? 'opens' : 'ends'}`
  groups.set(g, [...(groups.get(g) ?? []), r])
}
console.log(`R146: can s.7 be met? parks ${rows.length}; a cover is found greedily, money aside, each station placed on the park the last left`)
console.log('group'.padEnd(20) + 'parks'.padEnd(8) + 'covered by a set'.padEnd(18) + 'no set found'.padEnd(14) + 'of which a path cell no place reaches'.padEnd(40) + 'stations in the set (mean)'.padEnd(28) + 'no set: met following the advisor / sales (mean)')
for (const [g, rs] of groups) {
  const found = rs.filter((r) => r.cover !== null)
  const none = rs.filter((r) => r.cover === null)
  console.log(g.padEnd(20) + String(rs.length).padEnd(8) + String(found.length).padEnd(18) + String(none.length).padEnd(14) + String(none.filter((r) => r.unreachable > 0).length).padEnd(40) + (found.reduce((n, r) => n + r.cover!.length, 0) / Math.max(1, found.length)).toFixed(2).padEnd(28) + `${none.filter((r) => r.advised).length} of ${none.length} / ${(none.reduce((n, r) => n + (r.advised?.sales ?? 0), 0) / Math.max(1, none.length)).toFixed(2)}`)
}
const bad = rows.filter((r) => r.cover === null)
if (bad.length) console.log('\nno set found: ' + bad.map((r) => `${r.name} (${r.open} open, ${r.unreachable} no place reaches; ${r.advised ? `met following the advisor, ${r.advised.sales} sales` : 'NOT met following the advisor'})`).join(', '))
