/**
 * Whose the hunters of a night are (R427): what an island owns that hunts in pairs, by its pens and its ranges, and how many of them each leg of its night has about at once.
 *
 *   node tools/play/whose.ts <seed[-seed]> [days=18] [player=sensible]     scripted islands, a row of JSON a night
 *   node tools/play/whose.ts --kept FILE...                                games of players as the page keeps them (`SAVE{...}END`, or the browser's text); --first: their first leg alone
 *   node tools/play/whose.ts --play <sneak|driver|shoot> <seed> [days=18]  one night played by a scripted player: what it cost him and whom he met
 *   node tools/play/whose.ts --table FILE...                               the rows of either as a table
 *
 * `own`: [raptors, crested ones] of the whole island, those with a name and those of the ranges. `legs`: each leg's pairs, its animals, and how many more those are than he owns.
 * `met`: the pairs that came to know of him or were within thirty metres of him in the open, by kind. ISLES: the folder the islands are kept in.
 */
import { readFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { cutJourney, layingOf, onToLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isleOf, playNight } from './ways.ts'

const KINDS = ['velociraptor', 'dilophosaurus'] as const
interface Leg { readonly leg: string; readonly pairs: number; readonly heads: number; readonly kinds: readonly number[]; readonly over: number }
interface Row { readonly isle: string; readonly day: number; readonly named: readonly number[]; readonly range: readonly number[]; readonly legs: readonly Leg[] }
interface Played { readonly way: string; readonly seed: number; readonly ended: string | null; readonly minutes: number; readonly hurts: number; readonly again: number; readonly fired: number; readonly found: number; readonly down: number; readonly met: number; readonly kinds: readonly number[] }

/** A player's game as the page keeps it: its island, or why there is none in it. */
export function keptIsle(file: string): Isle | string {
  const t = readFileSync(file, 'utf8'), from = t.indexOf('{'), to = t.lastIndexOf('}')
  if (from < 0) return 'no save in it'
  const all = JSON.parse(t.slice(from, to + 1)) as Record<string, string>, text = all['dinopark.game'] ?? Object.entries(all).find(([k]) => /^dinopark\.game/.test(k))?.[1]
  if (text === undefined) return 'no game in it'
  const { stands } = JSON.parse(text) as { readonly stands: { readonly at: string; readonly isle?: string } }
  return stands.isle === undefined ? `it stands at ${stands.at}` : (openIsle(stands.isle)?.run.isle ?? 'its island does not open')
}

/** The first leg of an island's night, as the page has it after the opening. */
export function firstLeg(isle: Isle): BreachAct | null {
  const cut = cutJourney(isle)
  return cut === null ? null : { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
}

function row(name: string, isle: Isle, first = false): Row {
  const named = KINDS.map((k) => isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => p.species === k).length, 0) + (isle.lost ?? []).filter((l) => l.animal.species === k).length)
  const range = KINDS.map((k) => isle.areas.reduce((n, a) => n + a.ranges.reduce((m, r) => m + (r.pack?.kind === k ? r.pack.n : 0), 0), 0)), own = [...named, ...range].reduce((a, b) => a + b, 0)
  const legs: Leg[] = []
  for (let act = firstLeg(isle); act !== null; ) {
    const { leg } = act.journey!, packs = act.level.packs.filter((p) => p.species !== 'compy'), heads = packs.reduce((n, p) => n + p.count, 0)
    legs.push({ leg: leg.kind === 'area' ? leg.area : 'road', pairs: packs.length, heads, kinds: KINDS.map((k) => packs.reduce((n, p) => n + (p.species === k ? p.count : 0), 0)), over: Math.max(0, heads - own) })
    act = first || (leg.kind === 'road' && leg.road.to.includes('town')) ? null : onToLeg(isle, act, 1)
  }
  return { isle: name, day: isle.day, named, range, legs }
}

function play(way: string, seed: number, days: number): Played {
  const met = new Map<string, number>()
  const watch = ({ breach: b, journey }: BreachAct): void => {
    const on = journey!.seen.length + (journey!.leg.kind === 'road' ? 0.5 : 0), open = b.player.underground === null && b.player.inside === null
    for (const m of b.prowl ?? []) {
      const key = `${on}:${m.pack}`
      if (met.has(key)) continue
      const pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
      if (pair.length > 0 && (m.knows !== 'unaware' || (open && pair.some((a) => distance(a.at, b.player.at) < 30)))) met.set(key, KINDS.indexOf(pair[0]!.kind as (typeof KINDS)[number]))
    }
  }
  const r = playNight(seed, days, way as Parameters<typeof playNight>[2], 120, () => {}, undefined, undefined, undefined, watch) as unknown as Omit<Played, 'met' | 'kinds' | 'down'> & { readonly downAll: number }
  return { way, seed, ended: r.ended, minutes: r.minutes, hurts: r.hurts, again: r.again, fired: r.fired, found: r.found, down: r.downAll, met: met.size, kinds: KINDS.map((_, i) => [...met.values()].filter((k) => k === i).length) }
}

function table(rows: readonly (Row | Played)[]): void {
  const laid = rows.filter((r): r is Row => 'legs' in r), played = rows.filter((r): r is Played => 'way' in r)
  for (const r of laid) console.log(`${r.isle.padEnd(28)} day ${String(r.day).padStart(2)}  named ${r.named.join('+')}  range ${r.range.join('+')}  ${r.legs.map((l) => `${l.leg.slice(0, 5)} ${l.pairs}p ${l.heads}${l.over ? ` OVER ${l.over}` : ''}`).join(' | ')}`)
  const legs = laid.flatMap((r) => r.legs), over = legs.filter((l) => l.over > 0), all = (f: (l: Leg) => number): number => legs.reduce((n, l) => n + f(l), 0)
  if (laid.length > 0) console.log(`${laid.length} nights, ${legs.length} legs: more about at once than he owns on ${over.length} (areas ${over.filter((l) => l.leg !== 'road').length} of ${legs.filter((l) => l.leg !== 'road').length}); ${all((l) => l.over)} of ${all((l) => l.heads)} animals`)
  for (const way of [...new Set(played.map((r) => r.way))]) {
    const of = played.filter((r) => r.way === way), mean = (f: (r: Played) => number): string => (of.reduce((s, r) => s + f(r), 0) / of.length).toFixed(2)
    console.log(`${way}, ${of.length} nights: hurts ${mean((r) => r.hurts)}, begins again ${mean((r) => r.again)}, shots ${mean((r) => r.fired)}, rounds found ${mean((r) => r.found)}, down ${mean((r) => r.down)}, minutes ${mean((r) => r.minutes)}, pairs met ${mean((r) => r.met)} (raptors ${mean((r) => r.kinds[0]!)}, crested ${mean((r) => r.kinds[1]!)}), not to the town ${of.filter((r) => r.ended !== 'town').map((r) => `${r.seed} ${r.ended}`).join(', ') || 'none'}`)
  }
}

if (import.meta.main) {
  const flags = process.argv.slice(2).filter((a) => a.startsWith('--')), args = process.argv.slice(2).filter((a) => !a.startsWith('--')), has = (f: string): boolean => flags.includes(f)
  if (has('--table')) table(args.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row | Played)))
  else if (has('--kept')) for (const f of args) { const isle = keptIsle(f); console.log(typeof isle === 'string' ? `${f}: ${isle}` : JSON.stringify(row(f.split('/').slice(-3).filter((p) => p !== 'kept').join('/'), isle, has('--first')))) }
  else if (has('--play')) console.log(JSON.stringify(play(args[0]!, Number(args[1]), Number(args[2] ?? 18))))
  else {
    const [from, to] = args[0]!.split('-').map(Number), days = Number(args[1] ?? 18)
    for (let seed = from!; seed <= (to ?? from!); seed++) console.log(JSON.stringify(row(`${seed}`, isleOf(seed, days))))
  }
}
