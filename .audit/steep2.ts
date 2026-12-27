// Where a station could stand with the steepest ground before its door: node .audit/steep2.ts SEED DAYS [EVERY]
import { areaAct } from '../src/core/areas/acts.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { reliefUnder } from '../src/core/areas/relief.ts'
import { LENT_M } from '../src/core/areas/site.ts'
import { areaOf } from '../src/core/areas/state.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { CELL_WORLD_METRES as M } from '../src/core/data/scale.ts'
import { N, TURNS, doorOf, xOf, yOf } from '../src/core/frontback/park.ts'
import { reliefAt } from '../src/core/view/dayRelief.ts'
import { beforeDoor } from '../src/game/areas/standing.ts'

const [, , s = '1', days = '9', every = '9'] = process.argv, seed = Number(s)
const isle = { ...playIsle(seed, landingZoo(seed), 'sensible', Number(days)).isle, cashM: LENT_M }
const rows: { readonly up: number; readonly say: string }[] = []
for (const a of isle.areas) {
  let n = 0
  console.log(new Date().toISOString().slice(11, 19), a.id, 'steepest so far', rows.length ? Math.max(...rows.map((r) => r.up)).toFixed(1) : '-')
  for (let corner = 0; corner < N; corner++) for (const turn of TURNS) {
    const out = areaAct(isle, { do: 'site', area: a.id, action: { type: 'building', kind: 'station', corner, turn } })
    if (!out.ok || n++ % Number(every) !== 0) continue
    const area = areaOf(out.isle, a.id)!, relief = reliefUnder({ seed, area }), b = area.site.buildings.at(-1)!, d = doorOf(b), door = { x: (xOf(d) + 0.5) * M, z: (yOf(d) + 0.5) * M }
    if (!relief) continue
    const posts = beforeDoor(area.site, door, 4), ups = posts.flatMap((p) => [reliefAt(relief, p.x, p.z), ...(p.beat ? [reliefAt(relief, p.x + p.beat.x, p.z + p.beat.z)] : [])]), up = Math.max(...ups)
    rows.push({ up, say: `${seed} ${a.id} corner ${corner} ${turn} most ${Math.max(...relief.height).toFixed(1)} before the door ${ups.map((u) => u.toFixed(1)).join(' ')}` })
  }
}
rows.sort((p, q) => q.up - p.up)
for (const r of rows.slice(0, 6)) console.log(r.up.toFixed(1), r.say)
