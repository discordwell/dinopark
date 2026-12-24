import { readFileSync } from 'node:fs'
import { offLine, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
const j = JSON.parse(readFileSync(process.argv[2]!, 'utf8')), act = j.act?.level ? j.act : j, road = act.level.road!
const out = new Set<string>()
for (const [arm, l] of road.lines.entries()) for (let m = 60; m < 520; m += 10) {
  const q = pointAlong(l, m)
  const v = breachView({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: q.at, yaw: yawAlong(q.along), jeep: undefined, underground: null, inside: null } } }, [])
  for (const e of v.entities) { const o = offLine(l, e.at); if (o.d < 3.2 && !/^(actor|held|road:gate)/.test(e.key)) out.add(`${arm} ${o.along.toFixed(0).padStart(4)} ${(o.d * o.hand).toFixed(1)} ${e.key} ${e.asset}`) }
}
console.log([...out].sort().join('\n'))
