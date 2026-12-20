// Usage: node tools/way-approach.ts [--built 60] [--worst 5]
// lane/way, 2026-12-19 (Addendum 30 (2)): over the reference parks and the built parks (src/core/testing/wayParks.ts),
// each approach to each place the map's night sends you to (src/core/testing/wayApproach.ts): per park the approaches,
// how many are hidden (WAY_APPROACH), and the worst walk against its straight metres; then the worst `--worst` overall.
import { WAY_APPROACH, WAY_PARKS } from '../src/core/data/mapNight.ts'
import { approaches, hidden, type Approach } from '../src/core/breach/wayApproach.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: number): number => {
  const i = args.indexOf(name)
  return i >= 0 ? Number(args[i + 1] ?? or) : or
}
const all: { park: string; a: Approach }[] = []
let parksHidden = 0
let parksMended = 0
console.log(`WAY_APPROACH near ${WAY_APPROACH.nearMetres} m, hidden past ${WAY_APPROACH.mostRatio}x and +${WAY_APPROACH.leastMetres} m`)
console.log('park            approaches came_near hidden opened worst(walk/straight m, to <- from)')
for (const p of wayParks(flag('--built', WAY_PARKS.built))) {
  const every = approaches(p.act.level)
  const list = every.filter((a) => a.near !== null)
  if (list.length === 0) continue
  const bad = list.filter(hidden)
  if (bad.length > 0) parksHidden++
  if ((p.act.level.way?.opened?.length ?? 0) > 0) parksMended++
  const worst = list.reduce((w, a) => (a.walk / a.straight > w.walk / w.straight ? a : w), list[0]!)
  for (const a of list) all.push({ park: p.name, a })
  console.log(`${p.name.padEnd(15)} ${String(every.length).padStart(10)} ${String(list.length).padStart(9)} ${String(bad.length).padStart(6)} ${String(p.act.level.way?.opened?.length ?? 0).padStart(6)} ${Math.round(worst.walk)}/${Math.round(worst.straight)} ${worst.to.kind} <- ${worst.from.kind}`)
}
console.log(`parks with a hidden approach after the cut's mend: ${parksHidden}; parks the cut mended: ${parksMended}`)
const ratio = (x: Approach): number => x.walk / x.straight
for (const { park, a } of all.sort((x, y) => ratio(y.a) - ratio(x.a)).slice(0, flag('--worst', 5))) {
  console.log(`${park}: ${a.to.kind} at (${a.to.at.x.toFixed(0)}, ${a.to.at.z.toFixed(0)}) from ${a.from.kind} at (${a.from.at.x.toFixed(0)}, ${a.from.at.z.toFixed(0)}): near (${a.near!.x.toFixed(0)}, ${a.near!.z.toFixed(0)}) walks ${Math.round(a.walk)} m for ${Math.round(a.straight)} straight`)
}
