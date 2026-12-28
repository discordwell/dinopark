/**
 * How far his areas by night are the areas as he left them (src/core/areas/matches.ts): what of the day stands at its place, is missing or has moved, and what the night has besides, by what brought it. Advice.
 *   node tools/areas/matches.ts SAVE            a kept game that stands in a night (the browser's items as JSON, between SAVE and END or bare)
 *   node tools/areas/matches.ts --isles=5,6,7 [--days=14]     islands scripted players made
 *   [--list=KIND,...]   and where each of these is that does not stand where it stood
 */
import { readFileSync } from 'node:fs'
import { matchesOf, type Matched } from '../../src/core/areas/matches.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'

const args = process.argv.slice(2), option = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const save = args.find((a) => !a.startsWith('--')), list = option('list')?.split(',') ?? []
const kept = (file: string): Isle => {
  const items = JSON.parse(readFileSync(file, 'utf8').replace(/^[^{]*/, '').replace(/[^}]*$/, '')) as Record<string, string>
  return openIsle((JSON.parse(items['dinopark.game']!) as { stands: { isle: string } }).stands.isle)!.run.isle
}
const isles: readonly (readonly [string, Isle])[] = save !== undefined ? [[save, kept(save)]] : (option('isles') ?? '5').split(',').map((n) => [`island ${n}`, playIsle(Number(n), landingZoo(Number(n)), 'sensible', Number(option('days') ?? 14)).isle] as const)

for (const [name, isle] of isles) {
  const j = startJourney(isle)
  for (const [n, id] of j.areas.entries()) {
    const { level, park } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
    const all = matchesOf(isle.areas.find((a) => a.id === id)!, { level, park }), of = (how: Matched['how']): Matched[] => all.filter((m) => m.how === how)
    const table = (ms: readonly Matched[], key: (m: Matched) => string = (m) => m.kind): string => { const c = new Map<string, number>(); for (const m of ms) c.set(key(m), (c.get(key(m)) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none' }
    console.log(`\n${name}, ${id}: ${of('same').length} at their place, ${of('moved').length} moved, ${of('missing').length} missing, ${of('harmed').length} an animal has been at, ${of('added').length} besides`)
    console.log('  moved   ', table(of('moved')))
    console.log('  missing ', table(of('missing')))
    for (const from of ['land', 'his', 'escape', 'night'] as const) console.log(`  besides, ${from}:`.padEnd(20), table(of('added').filter((m) => m.from === from)))
    for (const m of all) if (m.how !== 'same' && list.includes(m.kind)) console.log(`    ${m.kind} ${m.how} at ${Math.round(m.at.x)},${Math.round(m.at.z)}${m.by === undefined ? '' : ` by ${m.by.toFixed(1)} m`}`)
  }
}
