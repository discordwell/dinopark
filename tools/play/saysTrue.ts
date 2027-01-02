/**
 * At night, what is read is so: every board, letter over a gate, mark and arrow on every sheet, and tag on a hall's board, over whole islands (the four nights of 2027-01-02: a gate named to one who stood in it, a board in a pit, a pointer turned away
 * from its tower, an arrow across the way he walked, an animal IN that was gone). Of each: does it name what is there, does it point to it (within 20 degrees), is it seen from where it is to be read, and does the way it shows lead there on foot? No
 * night is played: each leg is laid, and what is shown is held against where its thing stands and where he can walk (saysTrueOf.ts). Advice, run with each release; it stops nothing.
 *
 *   node tools/play/saysTrue.ts [--islands=sensible:6,rich:1241-1243] [--jobs=5] [--legs=landing,road] [--json=FILE] [--top=40] [--rows]
 *   node tools/play/saysTrue.ts --night=FILE.json[.gz] [--lay]                 one kept night (`?state=`'s); `--lay`: its leg laid again by today's rules
 *   node tools/play/saysTrue.ts compare BEFORE.json AFTER.json                 two such counts side by side
 *
 * Three islands take about a minute and a half with five jobs. Islands and their days as in tunnelDoors.ts (ISLES: the folder they are kept in).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { eachLeg, islesAsked, nightOf, serve, throughVite } from './legsAtOnce.ts'
import type { Lie } from './saysTrueOf.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const has = (name: string): boolean => process.argv.includes(`--${name}`)
type Row = Lie & { readonly isle: string; readonly leg: string }
interface Found { readonly lies: readonly Lie[]; readonly asked: number }
const tool = (): Promise<typeof import('./saysTrueOf.ts')> => throughVite('/tools/play/saysTrueOf.ts')

const ASKS = { names: 'names what is not so', points: 'points aside', seen: 'is not seen', leads: 'leads not there' } as const
const line = (l: Lie): string => `${l.read.padEnd(8)}${ASKS[l.ask].padEnd(21)}${l.what}, ${l.ask === 'points' ? `by ${l.by.toFixed(0)} degrees` : l.by === 0 ? '' : `${l.by.toFixed(1)} m`}${l.places > 1 ? `, from ${l.places} places` : ''}  ${l.at.x.toFixed(1)},${l.at.z.toFixed(1)}${l.to === undefined ? '' : ` -> ${l.to.x.toFixed(1)},${l.to.z.toFixed(1)}`}`
/** What it is, whatever its name. */
const kindOf = (l: Lie): string => `${l.read.padEnd(8)}${ASKS[l.ask].padEnd(21)}${l.read === 'letters' ? l.what.replace(/"[^"]*"/, 'a name').replace(/where .* lies/, 'where another lies') : l.what.replace(/^[A-Z][a-z]+ [a-z]+,/, 'a tall thing’s,').replace(/for an? [a-z]+|an? [a-z]+ for/g, 'for one')}`
interface Sum { n: number; places: number; where: string }
function summed(rows: readonly Row[]): Map<string, Sum> {
  const by = new Map<string, Sum>()
  for (const r of rows) { const k = kindOf(r), s = by.get(k); if (s === undefined) by.set(k, { n: 1, places: r.places, where: `${r.isle} ${r.leg} ${r.at.x.toFixed(0)},${r.at.z.toFixed(0)}` }); else { s.n++; s.places += r.places } }
  return by
}

if (process.argv[1] !== import.meta.filename) { /* read by another tool */ } else if (has('work')) {
  const { saysTrue } = await tool()
  serve((act): Found => saysTrue(act))
} else if (process.argv[2] === 'compare') {
  const [a, b] = [3, 4].map((i) => JSON.parse(readFileSync(process.argv[i]!, 'utf8')) as Row[]) as [Row[], Row[]], [was, is] = [summed(a), summed(b)]
  console.log(`What is read and is not so: before ${a.length}; after ${b.length}`)
  for (const k of [...new Set([...was.keys(), ...is.keys()])].sort((x, y) => (was.get(y)?.n ?? 0) - (was.get(x)?.n ?? 0) || (is.get(y)?.n ?? 0) - (is.get(x)?.n ?? 0))) { const [p, q] = [was.get(k), is.get(k)]; console.log(`${k.padEnd(96)} ${String(p?.n ?? 0).padStart(4)} -> ${String(q?.n ?? 0).padStart(4)}   ${q?.where ?? p?.where}`) }
} else if (arg('night', '') !== '') {
  const file = arg('night', ''), { saysTrue } = await tool(), { lies, asked } = saysTrue(await nightOf(file, has('lay')))
  console.log(`${file}: ${asked} asked`)
  for (const l of lies) console.log(line(l))
  process.exit(0)
} else {
  const isles = islesAsked(arg('islands', 'sensible:6,sensible:9,sensible:10')), wants = arg('legs', '').split(',').filter(Boolean), rows: Row[] = [], from = performance.now()
  let asked = 0
  const legs = await eachLeg<Found>(import.meta.filename, isles, (leg) => wants.length === 0 || wants.some((q) => leg.startsWith(q)), Number(arg('jobs', '5')), ({ task, result, seconds }, nth, of) => {
    rows.push(...result.lies.map((l) => ({ ...l, isle: task.isle, leg: task.leg })))
    asked += result.asked
    if (has('say')) console.log(`${nth}/${of} ${task.isle} ${task.leg}: ${result.lies.length}, ${seconds.toFixed(0)} s`)
  })
  rows.sort((a, b) => a.isle.localeCompare(b.isle) || a.leg.localeCompare(b.leg))
  if (arg('json', '') !== '') writeFileSync(arg('json', ''), JSON.stringify(rows))
  if (has('rows')) for (const r of rows) console.log(`${r.isle} ${r.leg}: ${line(r)}`)
  console.log(`${isles.length} islands, ${legs} legs, ${asked} times asked, ${((performance.now() - from) / 1000).toFixed(0)} s. What is read and is not so: ${rows.length}.`)
  for (const [k, s] of [...summed(rows)].sort((a, b) => b[1].n - a[1].n).slice(0, Number(arg('top', '40')))) console.log(`${k.padEnd(96)} ${String(s.n).padStart(4)}  ${s.where}`)
}
