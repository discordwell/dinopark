import { readFileSync } from 'node:fs'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
const act = JSON.parse(readFileSync(process.argv[2]!, 'utf8'), (_, v) => (v && typeof v === 'object' && 'typed' in v ? new (globalThis as any)[v.typed](v.of) : v))
for (const s of act.level.stations) { const at = cellCentreWorld(s.cell, act.level.cellWorldMetres); console.log('hut', s.kind, at, act.level.road.lines.map((l: any) => { const o = offLine(l, at); return `${(o.d * o.hand).toFixed(0)} at ${o.along.toFixed(0)}` }).join(' | '))
  for (const e of [...breachScenery(act.level, act.park, act.risk).entities, ...breachView({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: at.x + 10, z: at.z }, jeep: undefined } } }, []).entities]) if (Math.hypot(e.at.x - at.x, e.at.z - at.z) < 12 && !/^(land:|plant|ground)/.test(e.key)) console.log('   ', e.key, e.asset, e.variant ?? '', e.at.x.toFixed(0), e.at.z.toFixed(0)) }
