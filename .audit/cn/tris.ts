import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { drawCableways } from '../../src/game/scene/cableway.ts'
import { getAsset } from '../../src/assets/registry.ts'
const act = withOneNight(nightOf(playRunning(5, 'careful', { days: 9, leaves: true, lines: 'good' }).run.park, 5 as never).act)
const count = (o: any): number => { let n = 0; o.traverse((m: any) => { if (m.geometry) n += m.geometry.attributes.position.count / 3 }); return n }
const by: Record<string, number[]> = {}; for (const g of drawCableways(act.level.own).pieces) (by[g.name] ??= []).push(count(g)); console.log(by)
console.log('cabin', count(getAsset('line.cabin' as never, [2.5, 3.5, 3.3], 0, 'breach' as never).root), 'lab', count(getAsset('building.lab' as never, [1, 1, 1], 0, 'breach' as never).root), 'station', count(getAsset('station.security' as never, [1, 1, 1], 0, 'breach' as never).root))
