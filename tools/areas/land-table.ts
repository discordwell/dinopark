// How an island of squares goes, for a player of each kind: zones, guests, stars, and what he takes and has, day by day of the table.
//   node tools/areas/land-table.ts [seeds 1-4] [days 60] [players squares,zoos,breeder] [every 10]
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { LAND_PLAYERS, usesOn, type LandPlayer } from '../../src/core/areas/landPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { LAND_M } from '../../src/core/data/squares.ts'

// `LAND=5,8,13,22,40:0.15` in front of it: other prices of a square, the farthest from the town first, and the share more for each he owns.
const [from_, more] = (process.env.LAND ?? '').split(':')
if (from_) Object.assign(LAND_M, { from: LAND_M.from.map(([far], i) => [far, Number(from_.split(',')[i])]), more: Number(more) })
const args = process.argv.slice(2), [a, b] = (args[0] ?? '1-4').split('-').map(Number) as [number, number?], days = Number(args[1] ?? 60), players = (args[2]?.split(',') ?? LAND_PLAYERS) as readonly LandPlayer[], every = Number(args[3] ?? 10)
for (const player of players) for (let seed = a; seed <= (b ?? a); seed++) {
  const from = performance.now(), rows: string[] = [], bought: string[] = []
  let day = -1, zones = 1
  const { isle, acts } = playIsle(seed, landingZoo(seed), player, days, { breeds: player === 'breeder' ? 'random' : 'none', host: true, onTick(r) {
    if (r.isle.areas.length !== zones) { zones = r.isle.areas.length; bought.push(`${r.isle.day}`) }
    if (r.isle.day === day || r.isle.day % every !== 0) return
    day = r.isle.day
    const read = readIsle(r.isle)
    rows.push(`   day ${String(day).padStart(3)}: ${zones} zones, ${Math.round(r.isle.guests)} guests of ${Math.round(read.wanted)} wanted${read.heldBy ? ` (${read.heldBy})` : ''}, takes $${read.takesM.toFixed(1)}M, costs $${read.costsM.toFixed(1)}M, has $${r.isle.cashM.toFixed(0)}M, owes $${r.isle.loanM.toFixed(0)}M`)
  } })
  const kinds = Object.entries(usesOn(isle)).map(([k, n]) => `${n} ${k}`).join(', '), big = (Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => [s, isle.areas.reduce((n, x) => n + x.site.pens.filter((p) => p.species === s).length, 0)] as const).filter(([, n]) => n > 0).map(([s, n]) => `${n} ${s}`).join(', ')
  console.log(`${player} ${seed}: ${isle.areas.length} zones (${kinds}) bought on days ${bought.join(' ')}; ${acts.length} clicks; bred ${isle.bred.kin.length}; pens of ${big}; ${Math.round((performance.now() - from) / 1000)} s\n${rows.join('\n')}`)
}
