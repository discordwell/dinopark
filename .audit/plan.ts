// node .audit/plan.ts AREA WAYID   round a way up's foot on far-9's ground: heights and what stands there, a letter a quarter metre
import { readFileSync } from 'node:fs'
import { openIsle } from '../src/core/keep/isleKeep.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { fitsAt, groundAt, worldOf } from '../src/core/ground/world.ts'
const [area, id] = process.argv.slice(2) as [string, string]
const isle = openIsle((JSON.parse(JSON.parse(readFileSync('../../local-play/far-9/kept/evening.json', 'utf8'))['dinopark.game']) as { stands: { isle: string } }).stands.isle)!.run.isle, j = startJourney(isle), k = j.areas.indexOf(area as never)
const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j), w = level.land!.ways.find((x) => x.id === id)!, g = worldOf(level), [f, h] = [w.at[1]!, w.at[2]!]
console.log('foot', f, 'head', h, 'half', w.half)
const l = Math.hypot(h[0] - f[0], h[1] - f[1]), u = { x: (h[0] - f[0]) / l, z: (h[1] - f[1]) / l }, at = (m: number, o: number) => ({ x: f[0] + u.x * m - u.z * o, z: f[1] + u.z * m + u.x * o })
const names = new Map<string, string>()
for (let m = 4; m >= -3; m -= 0.25) {
  let line = m.toFixed(2).padStart(6) + ' '
  for (let o = -3; o <= 3; o += 0.25) {
    const p = at(m, o), y = groundAt(level, p), c = collidersIn(g.set, { min: { x: p.x - 0.3, z: p.z - 0.3 }, max: { x: p.x + 0.3, z: p.z + 0.3 } }, (x) => x.blocksMove && signedDistance(x.shape, p).distance < 0.13).filter((x) => x.band === undefined || (x.band.to > y + 0.45 && x.band.from < y + 1.7))[0]
    const s = c === undefined ? '' : c.id.replace(/:\d+$/, '')
    if (s !== '' && !names.has(s)) names.set(s, String.fromCharCode(65 + names.size))
    line += (s !== '' ? names.get(s)! : fitsAt(g, p, y, 0.35, 1.8) ? '.' : 'x').padStart(2) + (y - f[2]).toFixed(1).padStart(4) + ' '
  }
  console.log(line)
}
for (const [s, n] of names) console.log(n, s)
