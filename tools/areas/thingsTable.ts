/** Adds up what `nightGround.ts --things` wrote, as tables in Markdown: node tools/areas/thingsTable.ts FILE ... */
import { readFileSync } from 'node:fs'
import type { How, ZoneRow } from './thingsRun.ts'

const lines = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n')), rows = lines.filter((l) => l.startsWith('INV ')).map((l) => JSON.parse(l.slice(4)) as ZoneRow)
const HOWS: readonly How[] = ['same', 'anew', 'block', 'moved', 'changed', 'missing']
const sorted = (of: readonly number[]): number[] => [...of].sort((a, b) => a - b), at = (of: readonly number[], share: number): number => sorted(of)[Math.min(of.length - 1, Math.floor(of.length * share))] ?? 0
const sum = (of: readonly number[]): number => of.reduce((a, b) => a + b, 0), pct = (a: number, b: number): string => (b === 0 ? '' : `${((100 * a) / b).toFixed(a / b < 0.1 ? 1 : 0)}%`)
const say = (...cells: (string | number)[]): void => console.log(`| ${cells.join(' | ')} |`)
const head = (...cells: string[]): void => { say(...cells); say(...cells.map(() => '---')) }

const seeds = new Set(rows.map((r) => r.name.split(':')[0])), broke = lines.filter((l) => l.startsWith('ERR'))
console.log(`${rows.length} zones of ${seeds.size} islands, ${rows.filter((r) => r.furnished).length} of them of a player who builds everything; ${broke.length} could not be laid\n`)
for (const b of broke.slice(0, 5)) console.log(`    ${b.slice(0, 300)}`)
const faults = rows.flatMap((r) => r.unnamed.map((u) => `${r.name}: ${u}`))
console.log(`**Differences that stand in no list: ${faults.length}**, in ${rows.filter((r) => r.unnamed.length > 0).length} zones`)
for (const f of faults.slice(0, 40)) console.log(`    ${f}`)
const lost = rows.flatMap((r) => (r.lost ?? []).map((u) => `${r.name}: ${u}`))
console.log(`**Places the night sends him to and he does not get to: ${lost.length}**; pens that are not sunk: ${sum(rows.map((r) => r.level ?? 0))}`)
for (const f of lost.slice(0, 40)) console.log(`    ${f}`)

const kinds = [...new Set(rows.flatMap((r) => Object.keys(r.things)))].sort()
console.log('\n## What the day has\n')
head('kind', 'zones', 'by day', ...HOWS, 'moved or off by, m (middle, most)', 'most given reasons')
const total: Partial<Record<How, number>> = {}
for (const kind of kinds) {
  const has = rows.filter((r) => HOWS.some((h) => (r.things[kind]?.n[h] ?? 0) > 0))
  if (has.length === 0) continue
  const n = (h: How): number => sum(has.map((r) => r.things[kind]!.n[h] ?? 0)), all = sum(HOWS.map(n)), by = has.flatMap((r) => r.things[kind]!.by), why = new Map<string, number>()
  for (const r of has) for (const [w, k] of Object.entries(r.things[kind]!.why)) { const plain = w.replace(/\d+(\.\d+)?/g, '#'); why.set(plain, (why.get(plain) ?? 0) + k) }
  if (!kind.includes(', its ')) for (const h of HOWS) total[h] = (total[h] ?? 0) + n(h)
  say(kind, has.length, all, ...HOWS.map((h) => (n(h) === 0 ? '' : `${n(h)} (${pct(n(h), all)})`)), by.length === 0 ? '' : `${at(by, 0.5)}, ${Math.max(...by)}`, [...why].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, k]) => `${w} (${k})`).join('; '))
}
const all = sum(HOWS.map((h) => total[h] ?? 0))
say('**together**', rows.length, all, ...HOWS.map((h) => `${total[h] ?? 0} (${pct(total[h] ?? 0, all)})`), '', '')

console.log('\n## The same by what it is, its size and height left out\n')
const GROUPS: readonly (readonly [string, RegExp])[] = [['his ways, by the square', /^(walk|staff|trail)$/], ['what the land has', /^(clump|tree|river|ridge|crag)$/], ['lamps, benches, stands by the walk', /^(lamp|beside)$/], ['pens and their keepers\' doors', /^(pen|emptyPen|keepersDoor)$/], ['ranges', /^range$/], ['rides', /^(coaster|line|passing|glass)$/], ['garden', /^garden/], ['houses', /./]]
head('what', 'by day', ...HOWS)
const groupOf = (kind: string): string => GROUPS.find(([, re]) => re.test(kind))![0], counted = kinds.filter((k) => !k.includes(', its ') && rows.some((r) => HOWS.some((h) => (r.things[k]?.n[h] ?? 0) > 0)))
for (const [plain, of] of [['all zones', rows], ['zones of the scripted players alone', rows.filter((r) => !r.furnished)]] as const) for (const [name] of [...GROUPS, ['**all**', /./] as const]) {
  const mine = counted.filter((k) => (name.startsWith('**') || groupOf(k) === name)), n = (h: How): number => sum(of.flatMap((r) => mine.map((k) => r.things[k]?.n[h] ?? 0))), whole = sum(HOWS.map(n))
  if (whole > 0) say(`${name}, ${plain}`, whole, ...HOWS.map((h) => (n(h) === 0 ? '' : `${n(h)} (${pct(n(h), whole)})`)))
}

console.log('\n## What the night has besides\n')
head('kind', 'zones', 'how many', 'brought by')
for (const kind of kinds) {
  const has = rows.filter((r) => (r.things[kind]?.n.added ?? 0) > 0), from = new Map<string, number>()
  if (has.length === 0) continue
  for (const r of has) for (const [w, k] of Object.entries(r.things[kind]!.why)) if (w.startsWith('added: ')) from.set(w.slice(7), (from.get(w.slice(7)) ?? 0) + k)
  say(kind, has.length, sum(has.map((r) => r.things[kind]!.n.added!)), [...from].map(([w, k]) => `${w} (${k})`).join('; '))
}

console.log('\n## The ground by day and by night, every fourth metre\n')
head('where', 'places', 'within 0.3 m', 'within 1 m', 'farther')
for (const where of [...new Set(rows.flatMap((r) => Object.keys(r.ground)))]) { const [a, b, c] = [0, 1, 2].map((i) => sum(rows.map((r) => r.ground[where]?.[i] ?? 0))) as [number, number, number], n = a + b + c; say(where, n, pct(a, n), pct(b, n), pct(c, n)) }

const S = rows.map((r) => r.sight), lined = sum(S.map((s) => s.lines))
console.log(`\nLines of sight 25 to 40 m long that the ground alone breaks, for one who creeps: ${pct(sum(S.map((s) => s.night)), lined)} by the night's heights, ${pct(sum(S.map((s) => s.day)), lined)} by the day's (${lined} lines).`)

const B = rows.map((r) => r.below), add = (of: (b: (typeof B)[number]) => number): number => sum(B.map(of)), zones = (of: (b: (typeof B)[number]) => boolean): number => B.filter(of).length, flat = (of: (b: (typeof B)[number]) => readonly number[]): number[] => B.flatMap(of)
const spread = (of: readonly number[]): string => (of.length === 0 ? 'none' : `middle ${at(of, 0.5)}, nine in ten under ${at(of, 0.9)}, longest ${Math.max(...of)}, together ${sum(of)}`), pens = add((b) => b.pens)
console.log('\n## His staff paths as tunnels\n')
head('what', 'number')
say('pens that live', pens)
say('a staff path comes to them', `${add((b) => b.reached)} (${pct(add((b) => b.reached), pens)})`)
say('and joins them to a yard', `${add((b) => b.joined)} (${pct(add((b) => b.joined), pens)})`)
say('metres from a yard\'s door to the hatch, along his path', spread(flat((b) => b.ways)))
say('of those, ways under the river / through rock / past another pen\'s gate', `${add((b) => b.wayWet)} / ${add((b) => b.wayRock)} / ${add((b) => b.wayShared)}`)
say('dug freely, neither river nor rock: pens come to', `${flat((b) => b.dug).length} (${pct(flat((b) => b.dug).length, pens)}); metres: ${spread(flat((b) => b.dug))}`)
say('cannot: for the river alone / rock alone / both / at all', `${add((b) => b.cannot.river)} / ${add((b) => b.cannot.rock)} / ${add((b) => b.cannot.either)} / ${add((b) => b.cannot.atAll)}`)
say('pens the night gives a hatch today', `${add((b) => b.hatches)} (${pct(add((b) => b.hatches), pens)})`)
say('their tunnels today, metres', spread(flat((b) => b.tunnels)))
say('of their gates, those where his path comes to the pen', `${add((b) => b.gatesAtLane)} (${pct(add((b) => b.gatesAtLane), add((b) => b.hatches))})`)
for (const [name, of] of [['open or a walk', flat((b) => b.openSides)], ['a walk alone', flat((b) => b.walkSides)]] as const) say(`pens by how many sides have ${name} all along`, [0, 1, 2, 3, 4].map((k) => `${k}: ${of.filter((x) => x === k).length} (${pct(of.filter((x) => x === k).length, pens)})`).join(', '))
say('squares of staff path', `${add((b) => b.squares)}; zones with none ${zones((b) => b.squares === 0)}`)
say('squares of it that are also his walk / water / the trail', `${add((b) => b.underWalk)} in ${zones((b) => b.underWalk > 0)} zones / ${add((b) => b.underWater)} in ${zones((b) => b.underWater > 0)} / ${add((b) => b.underTrail)} in ${zones((b) => b.underTrail > 0)}`)
say('zones with rings / blocks of four / dead ends', `${zones((b) => b.rings > 0)} / ${zones((b) => b.blocks > 0)} / ${zones((b) => b.deadEnds > 0)} (${add((b) => b.deadEnds)} ends)`)
say('zones whose path falls into parts', `${zones((b) => b.parts > 1)}; with a pen in a part without a yard ${zones((b) => b.partsWithoutYard > 0)}`)
say('zones by yards', [...new Set(B.map((b) => b.yards))].sort().map((k) => `${k}: ${zones((b) => b.yards === k)}`).join(', '))
say('zones by arms with a pen that leave the first yard\'s door', [...new Set(B.map((b) => b.arms))].sort().map((k) => `${k}: ${zones((b) => b.arms === k)}`).join(', '))
say('the night\'s hall: metres from its middle to the nearest yard', spread(B.flatMap((b) => (b.hallOff === null ? [] : [b.hallOff]))))
say('as large a hall under a yard, clear of pens and on his land', `${zones((b) => b.hallFits === true)} of ${zones((b) => b.hallFits !== null)} zones; without a hall tonight ${zones((b) => b.hallFits === null)}`)
const over = (of: 'overHis' | 'overNights'): string => { const keys = [...new Set(B.flatMap((b) => Object.keys(b[of])))] as (keyof (typeof B)[number]['overHis'])[], n = (k: (typeof keys)[number]): number => sum(B.map((b) => b[of][k] ?? 0)), whole = sum(keys.map(n)); return keys.sort((a, b) => n(b) - n(a)).map((k) => `${k} ${pct(n(k), whole)}`).join(', ') }
say('over his paths, as tunnels', over('overHis'))
say('over the night\'s tunnels today', over('overNights'))

console.log('\n## What the night takes from the open trenches\n')
head('what', 'number')
say('zones with a trench', `${zones((b) => b.trench > 0)} of ${B.length}`)
say('metres of it a zone', spread(B.map((b) => b.trench).filter((x) => x > 0)))
say('stairs out of them / footbridges over them / courts before gates with no path', `${add((b) => b.stairs)} / ${add((b) => b.bridges)} / ${add((b) => b.courts)}`)
say('his shortest ways from the zone\'s gate to a keepers\' gate; those with 10 m or more in a trench', `${add((b) => b.goes)}, ${add((b) => b.goesIn)} (${pct(add((b) => b.goesIn), add((b) => b.goes))}); metres ${add((b) => b.goMetres)}, in a trench ${add((b) => b.goMetresIn)} (${pct(add((b) => b.goMetresIn), add((b) => b.goMetres))})`)
say('rounds of hunters outside pens, those that go through one', `${add((b) => b.rounds)}, ${add((b) => b.roundsIn)} (${pct(add((b) => b.roundsIn), add((b) => b.rounds))}) in ${zones((b) => b.roundsIn > 0)} zones`)
say('metres they walk, in a trench', `${add((b) => b.roundMetres)}, ${add((b) => b.roundMetresIn)} (${pct(add((b) => b.roundMetresIn), add((b) => b.roundMetres))})`)
