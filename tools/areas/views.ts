// Whose guests see staff areas on the islands and in the zoos of scripted players, and what helps: a row of hedge, tunnels, or other ground; and what each brings a month (jobs-4, K 2, 2026-12-30).
//   node tools/areas/views.ts isles 1-40 | zoos 1-24
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { tryAct } from '../../src/core/areas/acts.ts'
import { ownedOf } from '../../src/core/areas/bred.ts'
import { takenUp } from '../../src/core/areas/newPairs.ts'
import { bestOf } from '../../src/core/areas/places.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { handServed } from '../../src/core/areas/servedOn.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { screenKind } from '../../src/core/frontback/screen.ts'
import { GUEST_M, costsIn, tunnelsHide } from '../../src/core/frontback/serves.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'

const [what = 'isles', seeds = '1-2'] = process.argv.slice(2), n2 = (n: number): string => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`
const monthOf = (i: Isle): number => { const r = readIsle(i); return r.takesM - r.costsM }
function isle(seed: number, keepers: 'back' | 'tunnel'): void {
  const squares = seed % 2 === 1, now = playIsle(seed, landingZoo(seed), squares ? 'squares' : 'sensible', [6, 11, 16, 22][seed % 4]!, { breeds: squares ? 'none' : 'goal', keepers }).isle, rich = { ...now, cashM: 1e6 }
  for (const a of readIsle(now).areas) for (const p of a.site.pens.filter((x) => x.lack === 'eye')) {
    const hedge = screenKind(a.area.site, p.pen.id), dug = tunnelsHide(a.area.site, p.pen.id), t = dug && monthOf(dug.ids.reduce<Isle>((i, id) => { const o = tryAct({ ...i, cashM: 1e6 }, { do: 'site', area: a.area.id, action: { type: 'tunnel', id } }); return o.ok ? o.isle : i }, rich)) - monthOf(now)
    const who = ownedOf(now, 0).find((o) => o.at.kind === 'pen' && o.at.area === a.area.id && o.at.pen === p.pen.id)!, steps = bestOf(rich, a.area.id, handServed(now, takenUp(now, who, a.area.id)!.hand), 40, p.pen.corner)
    let step = steps.next()
    while (!step.done) step = steps.next()
    console.log(`${keepers} ${seed} ${a.area.id} ${p.pen.name}: ${hedge ?? 'no hedge'}; ${dug && t !== null ? `${dug.ids.length} tunnels $${dug.priceM.toFixed(1)}M ${n2(t)}${t * 24 < dug.priceM ? ' DEAR' : ''}` : 'no tunnel'}; ${step.value ? `move $${step.value.way.tried.priceM.toFixed(1)}M ${n2(step.value.way.tried.netM)}` : 'no place'}`)
  }
}
function zoo(seed: number): void {
  const who = (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[seed % 4]!, { run } = playRunning(seed, who, { leaves: true }), { park } = run
  for (const p of reading(park).pens.filter((x) => x.lack === 'eye')) {
    const hedge = screenKind(park, p.pen.id), dug = tunnelsHide(park, p.pen.id), after = dug && dug.ids.reduce((s, id) => costsIn(s, { type: 'tunnel', id }, p.pen.id)?.after ?? s, park), brings = after ? (drawsOf(after) - drawsOf(park)) * GUEST_M : 0
    console.log(`zoo ${seed} ${who} ${p.pen.name}: ${hedge ?? 'no hedge'}; ${dug ? `${dug.ids.length} tunnels $${dug.priceM.toFixed(1)}M ${n2(brings)}${brings * 24 < dug.priceM ? ' DEAR' : ''}` : 'no tunnel'}`)
  }
}
if (what === 'one') { const n = Number(seeds); if (process.argv[4] === 'zoos') zoo(n); else { isle(n, 'back'); isle(n, 'tunnel') } } else {
  const [a, b] = seeds.split('-').map(Number) as [number, number?], all = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), told: string[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(all.length, availableParallelism()) }, async () => {
    for (let i = next++; i < all.length; i = next++) told[i] = await new Promise<string>((done, fail) => {
      const p = spawn(process.execPath, [process.argv[1]!, 'one', String(all[i]), what], { stdio: ['ignore', 'pipe', 'inherit'] })
      let text = ''
      p.stdout.on('data', (d) => { text += d })
      p.on('close', (code) => (code === 0 ? done(text) : fail(new Error(`${what} ${all[i]}: exit ${code}`))))
    })
  }))
  const lines = told.join('').trim().split('\n').filter(Boolean)
  for (const l of lines) console.log(l)
  const n = (re: RegExp): number => lines.filter((l) => re.test(l)).length
  console.log(`\n${lines.length} see staff areas: a hedge ${n(/: hedge|: wall|: trees/)}; no hedge but tunnels ${n(/no hedge; \d+ tunnels/)} (one ${n(/no hedge; 1 tunnels/)}; not paid for in two years ${n(/no hedge; .*DEAR/)}); neither ${n(/no hedge; no tunnel/)}, of whom a move loses money or has no place ${n(/no hedge; no tunnel; (move \S+ -|no place)/)}`)
}
