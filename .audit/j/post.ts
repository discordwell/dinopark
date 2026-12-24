import { readFileSync } from 'node:fs'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
const say = (act: any, n: string): void => { const road = act.level.road!; if (road.fork === null) return; const s = breachScenery(act.level, act.park, act.risk).signposts?.[0]; if (!s) return void console.log(n, 'none'); console.log(n, 'fork', offLine(road.lines[0], road.fork).along.toFixed(0), road.lines.map((l: any) => { const o = offLine(l, s.at); return `${(o.d * o.hand).toFixed(1)} at ${o.along.toFixed(0)}` }).join(' | ')) }
if (process.argv[2]) { const j = JSON.parse(readFileSync(process.argv[2], 'utf8')); say(j, 'jd2') }
const from = oneNight('compact')
for (let seed = 1; seed < 12; seed++) { const to = seed % 2 === 0 ? ['stables', 'hatchery'] : ['aviary', 'stables', 'safari']; say(roadNight({ seed, from: 'landing', to, late: 0, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as never, from), String(seed)) }
