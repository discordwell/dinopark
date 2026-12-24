import { readFileSync } from 'node:fs'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
const j = JSON.parse(readFileSync(process.argv[2]!, 'utf8'), (_, v) => (v && typeof v === 'object' && 'typed' in v ? new (globalThis as any)[v.typed](v.of) : v)), act = j.act?.level ? j.act : j, p = act.breach.player.at
console.log(p)
const d = (q: any): number => Math.hypot(q.x - p.x, q.z - p.z)
for (const [n, l] of [['scenery', breachScenery(act.level, act.park, act.risk).entities], ['frame', breachView(act, []).entities]] as const) for (const e of l) if (d(e.at) < 14) console.log(n, d(e.at).toFixed(1), e.key, e.asset, e.at.x.toFixed(1), e.at.y.toFixed(1), e.at.z.toFixed(1), e.variant ?? '')
