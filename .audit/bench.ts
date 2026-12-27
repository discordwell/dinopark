// Why nobody came to the bench in plan-why.ts: the ground about it.
import { landingZoo } from '../src/core/areas/zoo.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { KIND, W, xOf, yOf } from '../src/core/frontback/park.ts'
import { whoWasThere } from '../src/core/areas/deeds.ts'
import { areaAct } from '../src/core/areas/acts.ts'
import { standsOpen } from '../src/game/running/eveningCrowd.ts'

let { isle } = playIsle(5, landingZoo(5), 'sensible', 9, { breeds: 'goal' })
const a = isle.areas[0]!, p = a.site.pens.filter((x) => x.who !== undefined)[1]!
const x0 = xOf(p.corner) * 4, y0 = yOf(p.corner) * 4
let spot = -1
for (let r = 1; r < 6 && spot < 0; r++) for (let x = x0 - r; x < x0 + 12 + r && spot < 0; x += 3) for (const y of [y0 - r, y0 + 12 + r - 1]) {
  if (spot >= 0 || x < 0 || y < 0 || x >= 120 || y >= 80) continue
  const out = areaAct(isle, { do: 'site', area: a.id, action: { type: 'decor', put: [{ kind: 'bench', spot: y * 120 + x, turn: 'south', look: 0, ink: 1 }], take: [] } })
  if (out.ok) { spot = y * 120 + x; isle = out.isle }
}
const at = { x: (spot % 120) * 6 + 3, z: Math.floor(spot / 120) * 6 + 3 }, site = isle.areas[0]!.site
isle = { ...isle, deeds: [{ what: 'fell', area: a.id, day: isle.day - 1, name: 'Abara', x: at.x + 5, z: at.z, by: 'Dana' }], day: isle.day + 3 }
console.log(p.name, 'pen', xOf(p.corner), yOf(p.corner), 'bench', at, 'seen', JSON.stringify(whoWasThere(isle, isle.areas[0]!)?.at))
const names = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k]))
for (const out of [8, 11, 14]) for (const [dx, dz] of [[1, -1], [-1, 1], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1]]) {
  const k = out / Math.hypot(dx!, dz!), x = at.x + dx! * k, z = at.z + dz! * k, c = Math.floor(z / 24) * W + Math.floor(x / 24)
  console.log(out, dx, dz, standsOpen(site, x, z), names[site.kind[c]!], site.terrain[c])
}
