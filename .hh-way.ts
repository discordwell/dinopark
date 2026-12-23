import { cutArea } from './src/core/areas/night.ts'
import { playIsle } from './src/core/areas/play.ts'
import { newArea } from './src/core/areas/site.ts'
import { areaOf } from './src/core/areas/state.ts'
import { withOneNight } from './src/core/breach/oneNight.ts'
import { atTheDoor } from './src/core/testing/cut.ts'
import { landingZoo } from './src/game/island/islandStart.ts'
import { wayBetween, PERSON, onFloor } from './src/core/ground/ways.ts'
const [h, ...pts] = process.argv.slice(2)
const seed = 2
let isle = playIsle(seed, landingZoo(seed), 'sensible', 30).isle
if (!areaOf(isle, h as any)) isle = { ...isle, areas: [...isle.areas, newArea(seed, h as any, 0)] }
const l = withOneNight(atTheDoor(cutArea(isle, h as any)!.act)).level
const ps = pts.map(p => { const [x, z, y] = p.split(',').map(Number); return onFloor(l, { x: x!, z: z! }, y ?? 0) })
for (let i = 0; i + 1 < ps.length; i++) {
  const w = wayBetween(l, PERSON, ps[i]!, ps[i + 1]!) as any
  if (w === null) { console.log('NO WAY', ps[i], ps[i + 1]); continue }
  const at = w.at ?? w.points ?? w.spots
  console.log(`${Math.round(w.metres ?? w.cost ?? 0)} m: ` + at.map((p: any) => `${p.x.toFixed(1)},${p.z.toFixed(1)}${Math.abs(p.y) > 0.3 ? '[' + p.y.toFixed(1) + ']' : ''}`).join(' '))
}
