// One scripted island, month by month: node tools/areas/trace.ts [seed] [player] [months]
import { CLOCK } from '../../src/core/data/areas.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/game/island/islandStart.ts'
import { drawArea } from './show.ts'

const seed = Number(process.argv[2] ?? 1), player = (process.argv[3] ?? 'sensible') as IslePlayer, months = Number(process.argv[4] ?? 40)
const zoo = landingZoo(seed)
console.log(`zoo $${zoo.cashM.toFixed(1)}M, crates ${zoo.crates.map((c) => c.name + ' ' + c.species).join(', ')}`)
const t0 = Date.now()
const g = playIsle(seed, zoo, player, months)
const said = (a: (typeof g.acts)[number]['act']): string => a.do === 'site' ? `${a.area}:${a.action.type}${'species' in a.action ? ' ' + a.action.species : 'kind' in a.action ? ' ' + a.action.kind : ''}` : `${'area' in a ? a.area + ':' : ''}${a.do}${'kind' in a ? ' ' + a.kind : ''}${'line' in a && a.line ? ' ' + a.line.length : ''}`
for (const r of g.rows) {
  const lo = (r.month - 1) * CLOCK.days, hi = r.month * CLOCK.days
  console.log(`${String(r.month).padStart(3)} $${r.cashM.toFixed(1).padStart(6)}M in beds ${r.guests.toFixed(0).padStart(4)} of ${r.wanted.toFixed(0)} wanting, ${r.rooms} rooms (${r.heldBy}) +${r.takesM.toFixed(1)} -${r.costsM.toFixed(1)}  ${g.acts.filter((a) => a.day >= lo && a.day < hi).map((a) => `${said(a.act)} $${a.priceM.toFixed(1)}`).join('; ')}`)
  const h = g.happened.filter((x) => x.day > lo && x.day <= hi && x.kind !== 'month' && x.kind !== 'born')
  if (h.length) console.log(`      ${h.map((x) => (x.kind === 'letter' ? `LETTER ${x.id} ${x.how} +${x.paidM}` : x.kind === 'wish' ? `WISH ${x.id} +${x.paidM}` : x.kind === 'out' ? `OUT ${x.name} ${x.steps} steps -${x.billM.toFixed(1)}` : `${x.kind} ${'n' in x ? x.n : ''}`)).join('; ')}`)
}
for (const a of g.isle.areas) console.log(`\n${a.id}\n${drawArea(a)}\nranges ${JSON.stringify(a.ranges)}`)
console.log(`${Date.now() - t0} ms`)
