// Where the ground is steepest under those before a door and under what he sets: node .audit/steep.ts 1-4 14
import { menAt } from '../src/core/areas/crew.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { reliefUnder } from '../src/core/areas/relief.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { wokenAfter } from '../src/core/testing/wokenAfter.ts'
import { CELL_WORLD_METRES as M } from '../src/core/data/scale.ts'
import { doorOf, xOf, yOf } from '../src/core/frontback/park.ts'
import { reliefAt } from '../src/core/view/dayRelief.ts'
import { beforeDoor, inSight } from '../src/game/areas/standing.ts'

const [, , seeds = '1-4', days = '14'] = process.argv, [from, to] = seeds.split('-').map(Number) as [number, number]
for (let seed = from; seed <= to; seed++) {
  const { isle } = wokenAfter(playIsle(seed, landingZoo(seed), 'sensible', Number(days)).isle, ['Reyes', 'Dana', 'Marsh', 'Abara']).run
  for (const area of isle.areas) {
    const relief = reliefUnder({ seed, area })
    if (!relief) continue
    const most = Math.max(...relief.height)
    for (const b of area.site.buildings) {
      if (!['station', 'yard', 'lab', 'control'].includes(b.kind)) continue
      const d = doorOf(b), door = { x: (xOf(d) + 0.5) * M, z: (yOf(d) + 0.5) * M }, posts = beforeDoor(area.site, door, 4)
      const men = menAt(isle, area.id, b.id)
      console.log(seed, area.id, `most ${most.toFixed(1)}`, b.kind, b.id, b.turn, men.join() || '-', 'door', Math.round(door.x), Math.round(door.z), 'posts', posts.map((p) => `${Math.round(p.x - door.x)},${Math.round(p.z - door.z)}^${reliefAt(relief, p.x, p.z).toFixed(1)}${inSight(area.site, p.x, p.z) ? '' : ' HIDDEN'}${p.beat ? '~' : ''}`).join(' | '))
    }
    const decor = area.site.decor ?? []
    if (decor.length) console.log('   decor', decor.length)
  }
}
