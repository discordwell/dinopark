// One scripted island, day by day: node tools/areas/trace.ts [seed] [player] [minutes] [--desk=good] [--night] [--set=DEARER.areaM=20]
import './numbers.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import type { CommanderName } from '../../src/core/control/commanders.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { orderOf } from '../../src/core/areas/wishes.ts'
import { drawArea } from './show.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--'))
const desk = (process.argv.find((x) => x.startsWith('--desk='))?.split('=')[1] ?? null) as CommanderName | null
const seed = Number(args[0] ?? 1), player = (args[1] ?? 'sensible') as IslePlayer, days = (Number(args[2] ?? 60) * 60 * RUN_CLOCK.ticksASecond) / DAY_TICKS
const zoo = landingZoo(seed)
console.log(`zoo $${zoo.cashM.toFixed(1)}M, crates ${zoo.crates.map((c) => `${c.name} ${c.species}`).join(', ')}`)
const t0 = Date.now()
const g = playIsle(seed, zoo, player, days, { desk, night: process.argv.includes('--night') })
const said = (a: (typeof g.acts)[number]['act']): string => {
  if (a.do === 'site') return `${a.area}:${a.action.type}${'species' in a.action ? ` ${a.action.species}` : 'kind' in a.action ? ` ${a.action.kind}` : ''}`
  return `${'area' in a ? `${a.area}:` : ''}${a.do}${'kind' in a ? ` ${a.kind}` : ''}${'line' in a && a.line ? ` ${a.line.length}` : ''}`
}
const told = (x: (typeof g.happened)[number]): string =>
  x.kind === 'letter' ? `LETTER ${x.id} ${x.how} +${x.paidM.toFixed(1)}` : x.kind === 'wish' ? `WISH ${x.id} +${x.paidM}` : x.kind === 'out' ? `OUT at ${x.area}` : x.kind === 'back' ? `${x.result.kind}: ${x.result.killed} hurt, $${x.result.billM}M, ${x.result.seconds} s` : `${x.kind}${'n' in x ? ` ${x.n}` : ''}`
const dayOf = (tick: number): number => Math.floor(tick / DAY_TICKS) + 1
for (const r of g.rows) {
  const did = g.acts.filter((a) => dayOf(a.tick) === r.day).map((a) => `${said(a.act)} $${a.priceM.toFixed(1)}`).join('; ')
  console.log(`day ${String(r.day).padStart(2)} (min ${((r.day * DAY_TICKS) / 600).toFixed(1).padStart(4)}) $${r.cashM.toFixed(1).padStart(6)}M, ${r.guests} guests of ${r.wanted.toFixed(0)} wanting, ${r.rooms} rooms (${r.heldBy}) +${r.inM.toFixed(1)} -${r.outM.toFixed(1)}  ${did}`)
  const h = g.happened.filter((x) => dayOf(x.tick) === r.day && !['dawn', 'dusk', 'plane', 'born'].includes(x.kind))
  if (h.length) console.log(`      ${h.map(told).join('; ')}`)
}
for (const a of g.isle.areas) console.log(`\n${a.id}\n${drawArea(a)}\nranges ${JSON.stringify(a.ranges)}`)
const minute = (tick: number): string => (tick / RUN_CLOCK.ticksASecond / 60).toFixed(0)
for (const a of g.isle.areas) {
  const met = g.happened.flatMap((x) => (x.kind === 'wish' && x.heart === a.id ? [`${x.id} ${minute(x.tick)}`] : []))
  console.log(`wishes, ${a.id}: ${met.join(', ')}; open: ${orderOf(g.isle, a.id as HeartId)[g.isle.wishes[a.id] ?? 0] ?? 'none'}`)
}
console.log(`letters: ${g.happened.flatMap((x) => (x.kind === 'letter' ? [`${x.id} ${x.how} ${minute(x.tick)}`] : [])).join(', ')}`)
console.log(`${Date.now() - t0} ms`)
