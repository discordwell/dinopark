import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { withoutLines } from '../../src/core/frontback/line.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { leadsBack, netOf, nodeCentre, PERSON, reached } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
const D = { ...PERSON, drops: true }
const held = (level: BreachLevel) => {
  const on = (p: { x: number; z: number }) => ({ ...p, y: groundAt(level, p) }), st = on(openingPoint(level, { u: 0, v: -4 })), gates = level.rooms!.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [on(h.gate.outside), on(h.gate.inside)] as const))
  const seen = reached(level, D, st, gates), back = leadsBack(level, D, [st]), net = netOf(level), pens = level.land!.pits.filter((p) => p.pen !== undefined).map((p) => p.box), out = []
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1 && back[n] === 0) { const p = nodeCentre(net, n); if (!pens.some((b) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z)) out.push(p) }
  return out
}
for (const n of process.argv.slice(2).map(Number)) {
  const [who, days] = ([['careful', 9], ['optimiser', 12], ['follower', 14]] as const)[n % 3]!
  const { park } = playRunning(n, who, { days, leaves: true, lines: 'good' }).run
  const row = ['bare', 'full'].map((how) => {
    const t = performance.now(), { level } = withOneNight(atTheDoor(nightOf(how === 'bare' ? withoutLines({ ...park, decor: [] }) : furnished(park), n as never).act)), ms = performance.now() - t, h = held(level)
    return `${how}: held ${h.length}${h.length > 11 ? ` at ${h[0]!.x.toFixed(0)},${h[0]!.z.toFixed(0)},${h[0]!.y.toFixed(1)}` : ''} broken ${level.own?.pieces.filter((p) => p.broken).length ?? 0}/${level.own?.pieces.length ?? 0} dug ${level.own?.pieces.filter((p) => p.dug).length ?? 0} ${ms.toFixed(0)} ms`
  })
  console.log(n, (park.lines ?? []).length, row.join(' | '))
}
