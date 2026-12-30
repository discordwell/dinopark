// Who loses money on the islands of scripted players, why, and whether what the page says helps does (jobs-4, K 1, 2026-12-30).
//   node tools/areas/losers.ts look 7 11         one island as the page opens it with `areas=1&seed=7&days=11`: every zone, and what each thing brings
//   node tools/areas/losers.ts count 1-40        every loser of forty islands: the reasons, the largest first in guests, and what helps, with what the island has more by it a month
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { eachBrings, losesMoney } from '../../src/core/areas/eachBrings.ts'
import { helpsWith, lostBy, type Loses } from '../../src/core/areas/whyLoses.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle, type IsleReading } from '../../src/core/areas/reading.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { eggsForHim } from '../../src/core/areas/hatchery.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const [what = 'look', seed = '7', days = '11'] = process.argv.slice(2)
const n1 = (n: number): string => n.toFixed(2)
const nameOf = (isle: Isle, area: string, id: number): string => isle.areas.find((x) => x.id === area)!.site.pens.find((p) => p.id === id)?.name ?? `${id}`
const saysOf = (isle: Isle, l: Loses): string => `${l.why} ${n1(l.guests)}${l.whom ? ` (${l.whom.kind} ${nameOf(isle, l.whom.area, l.whom.id)} in ${l.whom.area})` : ''}`

function losers(isle: Isle, of: string): readonly string[] {
  const r = readIsle(isle), things = eachBrings(isle), out = [`things\t${things.length}`]
  for (const b of things.filter(losesMoney)) {
    const pen = b.kind === 'pen' ? r.areas.find((a) => a.area.id === b.area)!.site.pens.find((p) => p.pen.id === b.id)! : null
    const from = performance.now(), steps = helpsWith(isle, b)
    let turns = 0, step = steps.next()
    for (; !step.done; turns++) step = steps.next()
    const ms = performance.now() - from, h = step.value
    out.push([`loser\t${of} ${b.area}`, `${b.kind} ${pen ? `${pen.pen.name} ${pen.pen.species}, ${pen.stars} stars, ${pen.pen.fence}` : b.id}`, `${n1(b.bringsM)} - ${n1(b.costsM)} = ${n1(b.leavesM)}`,
      `WHY ${lostBy(isle, b).map((l) => saysOf(isle, l)).join(', ') || 'nothing'}`, `HELPS ${h ? `${h.how}${h.to ? ` ${h.to === b.area ? 'here' : h.to}` : ''} +${n1(h.netM)} for ${n1(h.priceM)}` : 'nothing'}`, `${ms.toFixed(0)} ms in ${turns}`].join(' | '))
  }
  return out
}
function look(isle: Isle): void {
  const line = (r: IsleReading): string => `held by ${r.heldBy}: wanted ${n1(r.wanted)}, rooms ${r.rooms} of ${r.beds}, seats ${r.seats}, guests ${n1(r.guests)}; takes ${n1(r.takesM)}, costs ${n1(r.costsM)}, lease ${n1(r.leaseM)}, a room ${n1(r.roomM)}`
  const r = readIsle(isle), all = eachBrings(isle)
  console.log(line(r))
  for (const a of r.areas) {
    console.log(`\n${a.area.id}: takes ${n1(a.takesM)}, costs ${n1(a.costsM)} (guards ${n1(a.guardsM)}, keepers ${n1(a.wagesM)}); wanted ${n1(a.wanted)}, rating ${a.rating} comfort ${a.comfort}, road ${n1(a.road)}`)
    a.pens.forEach((p, i) => { const s = a.site.pens[i]!; console.log(`  ${s.pen.name} ${s.pen.species} ${s.stars} stars, ${s.pen.fence}, nth ${s.nth}, lack ${s.lack}, guests ${n1(p.guests)}, walk ${n1(p.walk)}, loud ${p.loud}, dark ${p.dark}, seen in ${p.seenIn}, own ${p.own}, all round ${s.allRound}`) })
    for (const h of a.resorts) console.log(`  hotel ${h.resort.id}: rooms ${h.rooms} of ${h.beds}, ${h.loud ?? ''} ${n1(h.roomM)}`)
    for (const b of all.filter((x) => x.area === a.area.id)) console.log(`    ${b.kind} ${b.kind === 'pen' ? nameOf(isle, b.area, b.id) : b.id}: ${n1(b.bringsM)} - ${n1(b.costsM)} = ${n1(b.leavesM)}`)
  }
  for (const l of losers(isle, 'here')) console.log(l)
}
const isleOf = (n: number): Isle => { const squares = n % 2 === 1; return playIsle(n, landingZoo(n), squares ? 'squares' : 'sensible', [6, 11, 16, 22][n % 4]!, { breeds: squares ? 'none' : 'goal', keepers: 'tunnel' }).isle }

if (what === 'look') look(eggsForHim(playIsle(Number(seed), landingZoo(Number(seed)), 'squares', Number(days), { keepers: 'tunnel', breeds: 'none' }).isle))
else if (what === 'one') for (const l of losers(isleOf(Number(seed)), seed)) console.log(l)
else {
  const [a, b] = seed.split('-').map(Number) as [number, number?], seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), told: string[][] = []
  const child = (n: number): Promise<string[]> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, 'one', String(n)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('close', (code) => (code === 0 ? done(text.trim().split('\n')) : fail(new Error(`island ${n}: exit ${code}`))))
  })
  let next = 0
  await Promise.all(Array.from({ length: Math.min(seeds.length, availableParallelism()) }, async () => { for (let i = next++; i < seeds.length; i = next++) told[i] = await child(seeds[i]!) }))
  const lines = told.flat(), things = lines.reduce((n, l) => n + (l.startsWith('things\t') ? Number(l.split('\t')[1]) : 0), 0), all = lines.filter((l) => l.startsWith('loser\t')).map((l) => l.slice(6))
  for (const l of all) console.log(l)
  const count = (of: (l: string) => string): string => [...all.reduce((m, l) => m.set(of(l), (m.get(of(l)) ?? 0) + 1), new Map<string, number>())].sort((p, q) => q[1] - p[1]).map(([k, n]) => `${k} ${n}`).join(', ')
  const kind = (l: string): string => l.split(' | ')[1]!.split(' ')[0]!
  console.log(`\n${seeds.length} islands, ${things} things, ${all.length} lose money\nthe largest reason: ${count((l) => `${kind(l)}: ${/WHY (\w+)/.exec(l)![1]}`)}\nwhat helps: ${count((l) => `${kind(l)}: ${/HELPS (\w+)/.exec(l)![1]}`)}`)
}
