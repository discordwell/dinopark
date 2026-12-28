// Plays small breaks (src/core/control) with scripted hands and prints what each comes to: nobody at the desk, a first-timer, one who holds
// on to darts, one who fires from the first, one who reads the numbers, and that one with gates and clearing. No browser and no picture: it
// says whether what one does matters, never whether the screen reads (tools/proof/hand.ts is for that).
//
//   node tools/play/control.ts [--seeds=4] [--kinds=first,hunter,...] [--parks=young,late,grown,isle] [--each]
//   node tools/play/control.ts --numbers     how true the red number is: what it said ten, five and three seconds before a death, with nobody at the desk
//   ISLE=<a kept island's text>              plays the areas of that island too (--parks=isle)
//
// young: zoos of a scripted follower, their first keepers just come and a round on; late: the three test parks; grown: twelve whole zoos of a scripted optimiser, most with a tyrannosaur.
import { readFileSync } from 'node:fs'
import { REFERENCE_PARK_NAMES, referencePark } from '../../src/core/testing/referenceParks.ts'
import { ORDER, caseOf } from '../../src/core/control/cases.ts'
import { commander, type Bent, type CommanderName } from '../../src/core/control/commanders.ts'
import { playEscape, startEscape, stepEscape } from '../../src/core/control/escape.ts'
import { dangerOf } from '../../src/core/control/forecast.ts'
import { resultOf, type EscapeResult } from '../../src/core/control/result.ts'
import type { Case, CaseKind } from '../../src/core/control/state.ts'
import { fieldOf } from '../../src/core/areas/night.ts'
import { roadTo } from '../../src/core/areas/escapes.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { parkAtRound } from '../../src/core/frontback/play.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'

const flag = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const seeds = Number(flag('seeds') ?? 4)
const kinds = (flag('kinds')?.split(',') ?? ORDER) as readonly CaseKind[]
const groups = (flag('parks') ?? 'young,late').split(',')
interface Ground { readonly name: string; readonly park: FbPark; readonly road?: number }
function islands(): Ground[] {
  const s = readFileSync(process.env.ISLE!, 'utf8'), kept = JSON.parse(s.slice(s.indexOf('SAVE{') + 4, s.lastIndexOf('}END') + 1)) as Record<string, string>
  const { isle } = openIsle((JSON.parse(kept['dinopark.game']!) as { stands: { isle: string } }).stands.isle)!.run
  return isle.areas.map((a) => ({ name: a.id, park: fieldOf(a), road: roadTo(isle, a.id) }))
}
const GROUNDS: Readonly<Record<string, readonly Ground[]>> = {
  young: groups.includes('young') ? [3, 7, 11, 16, 22].flatMap((s) => [2, 3].map((r) => ({ name: `${s}/${r}`, park: parkAtRound(s, 'follower', r) }))) : [],
  late: groups.includes('late') ? REFERENCE_PARK_NAMES.map((n) => ({ name: n, park: referencePark(n).park })) : [],
  grown: groups.includes('grown') ? [4, 5, 9, 12, 16, 21, 24, 27, 30, 33, 36, 39].map((s) => ({ name: `g${s}`, park: parkAtRound(s, 'optimiser', 6) })) : [],
  isle: groups.includes('isle') ? islands() : [],
}
const HANDS: readonly (readonly [string, CommanderName, Bent])[] = [
  ['nobody', 'idle', {}],
  ['first-timer', 'first-timer', {}],
  ['darts to the end', 'good', { arms: 'stun', gates: false, clears: false }],
  ['live rounds at once', 'good', { arms: 'lethal', gates: false, clears: false }],
  ['by the numbers', 'good', { gates: false, clears: false }],
  ['  and gates, clearing', 'good', {}],
]
const cases = (group: string, kind: CaseKind): { readonly g: Ground; readonly c: Case }[] =>
  GROUNDS[group]!.flatMap((g) => Array.from({ length: seeds }, (_, s) => caseOf(g.park, kind, (s + 1) * 7919)).flatMap((c) => (c ? [{ g, c: { ...c, ...(g.road === undefined ? {} : { road: g.road }) } }] : [])))

if (process.argv.includes('--numbers')) {
  const off: Record<number, number[]> = { 10: [], 5: [], 3: [] }
  for (const group of groups) for (const kind of ['hunter', 'pair', 'large', 'first'] as const) for (const { g, c } of cases(group, kind)) {
    const e = startEscape(g.park, c), said: { tick: number; beast: number; seconds: number }[] = []
    while (!e.over) {
      for (const b of e.beasts) { const d = dangerOf(e, b); if (d && (d.kind === 'has' || d.kind === 'bolts') && d.guests.length) said.push({ tick: e.tick, beast: b.id, seconds: d.seconds }) }
      stepEscape(e)
      for (const h of e.events) if (h.kind === 'killed') for (const before of [10, 5, 3]) { const was = said.find((x) => x.beast === h.beast && x.tick === e.tick - 1 - before * 10); if (was) off[before]!.push(was.seconds - before) }
    }
  }
  for (const before of [10, 5, 3]) { const xs = off[before]!.sort((a, b) => a - b), at = (k: number): string => (xs[Math.floor(xs.length * k)] ?? NaN).toFixed(1); console.log(`${before} s before a death the number was off by ${at(0.5)} s in the middle, ${at(0.1)} to ${at(0.9)} in four of five (${xs.length} deaths)`) }
  process.exit()
}

console.log('kind    ground hand                    breaks  dead a break  none dead  lost  our hurt  $M    seconds: middle, most')
for (const kind of kinds) for (const group of groups) {
  const all = cases(group, kind)
  if (!all.length) continue
  for (const [label, name, bent] of HANDS) {
    const rs: EscapeResult[] = all.map(({ g, c }) => resultOf(playEscape(g.park, c, commander(name, bent))))
    const mean = (f: (r: EscapeResult) => number): number => rs.reduce((n, r) => n + f(r), 0) / rs.length, s = rs.map((r) => r.seconds).sort((a, b) => a - b), share = (f: (r: EscapeResult) => boolean): string => `${Math.round(100 * mean((r) => (f(r) ? 1 : 0)))}%`
    console.log(`${kind.padEnd(7)} ${group.padEnd(6)} ${label.padEnd(22)} ${String(rs.length).padStart(7)}  ${mean((r) => r.killed).toFixed(2).padStart(12)}  ${share((r) => r.killed === 0).padStart(9)}  ${share((r) => r.animals.some((a) => a.fate === 'dead' || a.fate === 'gone')).padStart(4)}  ${mean((r) => r.menHurt).toFixed(1).padStart(8)}  ${mean((r) => r.billM).toFixed(1)}  ${s[s.length >> 1]}, ${s.at(-1)}`)
    if (process.argv.includes('--each')) console.log('   ' + all.map(({ g, c }, i) => `${g.name}:${c.seed / 7919} ${rs[i]!.killed}/${rs[i]!.seconds}s/${rs[i]!.animals.map((a) => a.fate).join('+')}`).join('  '))
  }
}
