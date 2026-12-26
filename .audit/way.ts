import { LAST_DAY } from '../src/core/data/running.ts'
import { W, penById, penEnds, isPath } from '../src/core/frontback/park.ts'
import { playRunning } from '../src/core/running/play.ts'
import { tickRun } from '../src/core/running/step.ts'
import { walkWay } from '../src/core/running/walkWay.ts'
import { walkLine } from '../src/game/running/walkLine.ts'

const run = playRunning(5, 'careful', { days: 12, leaves: true, coasters: 'good', lines: 'good' }).run
while (run.move!.month < LAST_DAY.from) tickRun(run)
const { park } = run, way = walkWay(park)!, line = walkLine(park, way), xy = (c: number) => `${c % W},${Math.floor(c / W)}`
console.log('way', way.cells.map(xy).join(' '))
for (const id of way.past) {
  const p = penById(park, id)!, f = penEnds(p).front, i = way.cells.indexOf(f), c = { x: ((f % W) + 0.5) * 24, z: (Math.floor(f / W) + 0.5) * 24 }
  console.log(p.name, 'front', xy(f), 'turn', p.turn, 'step', i, 'of', way.cells.length, 'near', Math.min(...line.dots.map((d) => Math.hypot(d.x - c.x, d.z - c.z))).toFixed(1), 'fronts here', park.pens.filter((q) => penEnds(q).front === f).map((q) => `${q.name} ${q.turn}`).join())
}
void isPath
