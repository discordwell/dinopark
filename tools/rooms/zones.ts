// What the night of rooms makes of a park's pens (src/core/breach/zones.ts): each zone, its pens with how each spends the night, its
// tunnels, and what could go wrong with them. home/rooms, 2026-12-22; docs/design/round-11/rooms.md quotes it.
//
//   node tools/rooms/zones.ts [--built=60] [--places=compact,thin] [--seeds=1-5] [--brief]
//     --built: parks the scripted builders made (src/core/testing/wayParks.ts), beside the test parks and islands
import { builtWayPark } from '../../src/core/testing/wayParks.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { regionAt } from '../../src/core/breach/bodies.ts'
import { tunnelLegs } from '../../src/core/breach/roomPlace.ts'
import { tourOf } from '../../src/core/breach/zones.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { levelNav } from '../../src/level/geometry.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { NIGHT_PARKS, nightAtTheDoor } from '../play/night.ts'

const flags = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
const brief = flags.has('brief')
const places = (flags.get('places') ?? NIGHT_PARKS.join(',')).split(',').filter(Boolean)
const [from, to] = (flags.get('seeds') ?? '-').split('-').map(Number)
const seeds: (number | undefined)[] = !from ? [undefined] : Array.from({ length: (to ?? from) - from + 1 }, (_, i) => from + i)

const tally = { nights: 0, zones: 0, one: 0, sameWay: 0, open: 0, allOpen: 0, unreached: 0, noRooms: 0, tunnels: [] as number[], pens: [] as number[], tours: [] as number[] }
function show(name: string, act: BreachAct): void {
  const { level } = act
  tally.nights++
  if (level.rooms === undefined) {
    tally.noRooms++
    console.log(`${name}: no rooms (${level.animals.length} pens)`)
    return
  }
  const nav = levelNav(level)
  const door = regionAt(nav, cellCentreWorld(level.door, level.cellWorldMetres))
  const lines = level.rooms.map((r, z) => {
    tally.zones++
    tally.pens.push(r.hatches.length)
    const kinds = new Set(r.hatches.map((h) => h.hold))
    if (r.hatches.length === 1) tally.one++
    if (kinds.size < 2 && !kinds.has('held')) tally.sameWay++
    const opens = r.hatches.filter((h) => h.hold === 'out' || h.hold === 'kept').length
    if (opens > 0) tally.open++
    if (opens === r.hatches.length) tally.allOpen++
    const pens = r.hatches.map((h) => {
      const a = level.animals.find((x) => x.pen === h.pen)!
      const long = tunnelLegs(h).reduce((s, [p, q]) => s + distance(p, q), 0)
      tally.tunnels.push(long)
      const reached = regionAt(nav, h.fence === 'whole' ? h.gate.outside : h.at) === door
      if (!reached) tally.unreached++
      return `${h.pen} ${a.species.slice(0, 6)} ${h.hold}${h.fence === 'broken' ? '/broken' : ''}${h.keeps ? `(${h.keeps.pack === null ? 'own' : `pack ${h.keeps.pack}`} ${h.keeps.roundSeconds.toFixed(0)}s)` : ''} tunnel ${long.toFixed(0)} m${reached ? '' : ' NOT REACHED'}`
    })
    return `  zone ${z} mast ${r.mast.at.x.toFixed(0)},${r.mast.at.z.toFixed(0)}: ${pens.join(' | ')}`
  })
  const tour = tourOf(level.way!.airfield.radio, level.rooms.map((r) => r.mast.at), level.way!.town.at)
  tally.tours.push(tour)
  if (!brief) console.log(`${name}: ${level.animals.length} pens, ${level.rooms.length} zones, ${tour.toFixed(0)} m straight through them\n${lines.join('\n')}`)
}
for (const p of places) for (const s of seeds) show(s === undefined ? p : `${p} ${s}`, nightAtTheDoor(p, s, { way: 'map', rooms: true }).act)
const built = Number(flags.get('built') ?? 0)
for (let s = 1, n = 0; n < built && s < built * 4; s++) {
  const park = builtWayPark(s)
  if (park === null) continue
  n++
  show(park.name, withWay(park.today, 'map', { rooms: true }))
}
const sorted = (xs: number[]): number[] => [...xs].sort((a, b) => a - b)
const at = (xs: number[], q: number): string => (sorted(xs)[Math.floor((xs.length - 1) * q)] ?? 0).toFixed(0)
console.log(`${tally.nights} nights, ${tally.zones} zones (${tally.noRooms} nights without); pens a zone ${at(tally.pens, 0)} to ${at(tally.pens, 1)}, ${tally.one} zones of one pen`)
console.log(`a zone with a pen open to anyone ${tally.open}, with nothing else ${tally.allOpen}; with one way in only ${tally.sameWay}; gates or hatches the door does not reach ${tally.unreached}`)
console.log(`straight through the zones, airstrip to gate: median ${at(tally.tours, 0.5)} m, longest ${at(tally.tours, 1)} m`)
console.log(`tunnels: median ${at(tally.tunnels, 0.5)} m, 90th ${at(tally.tunnels, 0.9)} m, longest ${at(tally.tunnels, 1)} m`)
