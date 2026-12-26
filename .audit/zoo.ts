// what a scripted zoo has in its last year, for the choice of the film's: node .audit/zoo.ts SEED,SEED DAYS
import { penEnds } from '../src/core/frontback/park.ts'
import { playRunning } from '../src/core/running/play.ts'
import { DAY_TICKS } from '../src/core/running/clock.ts'
import { cashOf } from '../src/core/running/state.ts'
import { walkWay } from '../src/core/running/walkWay.ts'
import { ridesOpen } from '../src/core/running/evening.ts'

const [, , seeds = '5', days = '12'] = process.argv
for (const seed of seeds.split(',').map(Number)) {
  const began = performance.now()
  const { run } = playRunning(seed, 'careful', { days: Number(days), leaves: true, lines: 'good', coasters: 'good' })
  const { park } = run, way = walkWay(park)
  console.log(`seed ${seed}: day ${park.day} tick ${run.tick % DAY_TICKS} ${run.stage} month ${run.move?.month ?? '-'} $${cashOf(run).toFixed(0)}M; ${park.pens.length} pens, ${park.buildings.length} buildings, ${park.decor?.length ?? 0} decor; way ${way?.cells.length ?? 0} past ${way?.past.length ?? 0}; ${((performance.now() - began) / 1000).toFixed(0)} s`)
  console.log('  pens', park.pens.map((p) => `${p.id} ${p.name} (${p.species}${p.coat ? ` ${p.coat}` : ''}${p.look ? ' dressed' : ''}${way?.past.includes(p.id) ? ' ON' : ''}) front ${penEnds(p).front}`).join('; '))
  console.log('  rides', ridesOpen(park).map((r) => `${r.id} ${r.name}`).join('; '), '| lines', park.lines?.length ?? 0, 'coasters', park.coasters?.length ?? 0)
}
