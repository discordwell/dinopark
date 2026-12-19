// Usage: node tools/core-walls.ts [--seeds 1-20] [--packed 1-10] [--players follower,optimiser,careful] [--wood] [--land]
// R146 widened (04:10Z): is a park ever walled, a part its round asks for or a pen needs with no legal place on
// its land? At the first click of every build day of every round, on the scripted players' parks (--seeds),
// and on parks packed full in each round (--packed, src/core/testing/packedPark.ts), money aside:
//   yard     a seen pen with no keeper (the bowl) that no yard place on the land would keep;
//   animal   a species first offered this round that no pen place takes;
//   control / shelter   from the licence, while the park has none: no place takes one (the shelter 500 m from the control room);
//   station  s.7: no set of station places covers every guest path (cover.ts coverOf).
// For each wall, whether one sale (of any pen) opens a place. --wood lets every building stand on forest (the
// trees cleared in its price) for the after column. --land prints what each round's parcel grants, by terrain.
import type { SpeciesId } from '../src/contract/park.ts'
import { ACT, BUILDING_SIDE, FB_BUILDING, FB_SPECIES, ROUNDS } from '../src/core/data/frontBack.ts'
import { act, type Action } from '../src/core/frontback/actions.ts'
import { coverOf } from '../src/core/frontback/cover.ts'
import { H, N, TURNS, W, buildingsOf, cheb, inParcel, newFbPark, penEnds, xOf, yOf, type FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYERS, fitsAnywhere, type PlayerName } from '../src/core/frontback/players.ts'
import { readPark } from '../src/core/frontback/rules.ts'
import { packed } from '../src/core/testing/packedPark.ts'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const range = (s: string): number[] => { const [a, b] = s.split('-').map(Number) as [number, number]; return Array.from({ length: b - a + 1 }, (_, i) => a + i) }
if (process.argv.includes('--wood')) for (const k of Object.keys(FB_BUILDING)) (FB_BUILDING as Record<string, { onForest: boolean }>)[k]!.onForest = true

type Part = 'yard' | 'animal' | 'control' | 'shelter' | 'station'
const PARTS: readonly Part[] = ['yard', 'animal', 'control', 'shelter', 'station']

const rich = (park: FbPark): FbPark => ({ ...park, cashM: Infinity })
const corners = (side: number): number[] => { const out: number[] = []; for (let y = 0; y + side <= H; y++) for (let x = 0; x + side <= W; x++) out.push(y * W + x); return out }
const B = corners(BUILDING_SIDE)

/** A building of `kind` stands somewhere (where `ok` says, of the park after it). */
const anyBuilding = (park: FbPark, kind: 'yard' | 'control' | 'shelter', ok: (after: FbPark) => boolean = () => true, near?: (c: number) => boolean): boolean => {
  const p = rich(park)
  for (const corner of B) {
    if (near && !near(corner)) continue
    for (const turn of TURNS) { const o = act(p, { type: 'building', kind, corner, turn }); if (o.ok && ok(o.park)) return true }
  }
  return false
}

/** The parts this park lacks a place for now, money aside. */
function walls(park: FbPark): Part[] {
  const out: Part[] = []
  const r = readPark(park)
  if (park.round >= 1) {
    const hungry = r.pens.filter((p) => p.seen && !p.kept && !p.broken)
    for (const h of hungry) {
      const { back } = penEnds(h.pen)
      const reach = FB_SPECIES[h.pen.species].reach
      if (!anyBuilding(park, 'yard', (after) => readPark(after).pens.find((x) => x.pen.id === h.pen.id)!.kept, (c) => back >= 0 && cheb(c, back) <= reach)) { out.push('yard'); break }
    }
  }
  const fresh = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round === park.round)
  if (fresh.some((s) => !fitsAnywhere(park, s, false))) out.push('animal')
  if (park.round >= FB_BUILDING.control.round) {
    const control = buildingsOf(park, 'control')[0]
    if (!control && !anyBuilding(park, 'control')) out.push('control')
    if (!buildingsOf(park, 'shelter').length) {
      const far = (after: FbPark): boolean => {
        const s = buildingsOf(after, 'shelter')[0]!, c = buildingsOf(after, 'control')[0]
        return !c || (xOf(s.corner) - xOf(c.corner)) ** 2 + (yOf(s.corner) - yOf(c.corner)) ** 2 >= ACT.radiusCells ** 2
      }
      if (!anyBuilding(park, 'shelter', far)) out.push('shelter')
    }
    if (coverOf(park) === null) out.push('station')
  }
  return out
}

/** A wall one sale opens: some pen's sale leaves the part a place. */
const saleOpens = (park: FbPark, part: Part): boolean => park.pens.some((p) => { const o = act(park, { type: 'sell', id: p.id }); return o.ok && !walls(o.park).includes(part) })

interface Row { who: string; round: number; days: number; walled: Record<Part, number>; sale: Record<Part, number> }
const zero = (): Record<Part, number> => ({ yard: 0, animal: 0, control: 0, shelter: 0, station: 0 })

const rows: Row[] = []
const add = (who: string, round: number, park: FbPark): void => {
  let row = rows.find((x) => x.who === who && x.round === round)
  if (!row) { row = { who, round, days: 0, walled: zero(), sale: zero() }; rows.push(row) }
  row.days++
  for (const part of walls(park)) { row.walled[part]++; if (saleOpens(park, part)) row.sale[part]++ }
}

const players = arg('players', PLAYERS.join(',')).split(',') as PlayerName[]
for (const seed of range(arg('seeds', '1-20'))) {
  for (const player of players) {
    let day = -1
    playGame(seed, player, (before: FbPark, _a: Action) => {
      if (before.over || before.day === day) return
      day = before.day
      add(player, before.round, before)
    })
  }
}
for (const seed of range(arg('packed', '1-10'))) for (let round = 1; round < ROUNDS.length; round++) add('packed', round, packed(seed, round))

console.log(`R146 widened: walled days (a part with no legal place on the land, money aside)${process.argv.includes('--wood') ? ', every building may stand on forest' : ''}; "n (s)": walled, s of them opened by one sale`)
console.log('who'.padEnd(11) + 'round'.padEnd(14) + 'days'.padEnd(6) + PARTS.map((p) => p.padEnd(11)).join(''))
for (const r of rows.sort((a, b) => a.who.localeCompare(b.who) || a.round - b.round)) {
  console.log(r.who.padEnd(11) + ROUNDS[r.round]!.name.padEnd(14) + String(r.days).padEnd(6) + PARTS.map((p) => `${r.walled[p]} (${r.sale[p]})`.padEnd(11)).join(''))
}

if (process.argv.includes('--land')) {
  console.log('\nWhat each round\'s parcel grants (columns up to maxX), cells by terrain, mean over the seeds')
  const seeds = range(arg('seeds', '1-20'))
  for (let round = 0; round < ROUNDS.length; round++) {
    const from = round ? ROUNDS[round - 1]!.maxX + 1 : 0
    const tally: Record<string, number> = {}
    for (const seed of seeds) {
      const p = { ...newFbPark(seed), round }
      for (let c = 0; c < N; c++) if (inParcel(p, c) && xOf(c) >= from) tally[p.terrain[c]!] = (tally[p.terrain[c]!] ?? 0) + 1 / seeds.length
    }
    console.log(`${ROUNDS[round]!.name.padEnd(14)} columns ${from}-${ROUNDS[round]!.maxX}: ` + Object.entries(tally).map(([t, n]) => `${t} ${n.toFixed(0)}`).join(', '))
  }
}
