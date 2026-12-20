// The island's day played by the core's own commands, a month at a time, with no browser: for testing its balance.
// tools/play/README.md says how to play it.
//
//   node tools/play/island.ts [seed] [port] [--zoo=follower] [--out=dir]
//     seed: the island's seed (default 1); port: default 47892; --zoo: the scripted player whose zoo you land with
//   curl 'localhost:47892/?op=look'                      the month, the money, every zone of ours and its buttons, the letters
//   curl 'localhost:47892/?op=act&do=take&zone=19'       one of the core's island commands, by name (IslandAct in
//   curl 'localhost:47892/?op=act&do=month'              src/core/island/state.ts); do=month ends the month
//   curl 'localhost:47892/?op=state'                     the whole island as JSON, for an analyst; op=end, op=close
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { ISLAND_PLAYERS, type IslandPlayer } from '../../src/core/data/islandPlayers.ts'
import { LETTERS } from '../../src/core/data/island.ts'
import { letterDate } from '../../src/core/island/month.ts'
import { zooOf } from '../../src/core/island/play.ts'
import { islandStart } from '../../src/core/island/start.ts'
import type { Island, IslandRefusal, MonthReport } from '../../src/core/island/state.ts'
import { islandClick, islandView, type IslandClick, type IslandView, type Offer, type ZoneView } from '../../src/core/island/view.ts'
import { zooSourceLive } from '../../src/core/island/zoo.ts'

/** The fields each command takes, by name: the core's IslandAct, its numbers and its words. */
const COMMANDS: Readonly<Record<string, { readonly numbers: readonly string[]; readonly words: readonly string[]; readonly optional?: readonly string[] }>> = {
  take: { numbers: ['zone'], words: [] },
  set: { numbers: ['zone'], words: ['to'] },
  build: { numbers: ['zone'], words: ['what'] },
  runway: { numbers: [], words: [] },
  plant: { numbers: ['zone'], words: [] },
  pen: { numbers: ['zone', 'crate'], words: [] },
  buyPen: { numbers: ['zone', 'heads'], words: ['species'] },
  herd: { numbers: ['zone', 'n'], words: ['kind'] },
  pack: { numbers: ['zone', 'n'], words: ['kind'], optional: ['from'] },
  keep: { numbers: ['zone'], words: [], optional: ['n'] },
  single: { numbers: ['zone'], words: ['species'] },
  paint: { numbers: ['zone', 'pen'], words: [] },
  ice: { numbers: ['zone'], words: [] },
  stake: { numbers: [], words: [] },
}

/** Where the look shows the words a command's word fields take. */
const WORDS_FROM: Readonly<Record<string, string>> = {
  to: 'a setting on the zone\'s switch', what: 'a name on the zone\'s build line', species: 'an animal as the look names it', kind: 'an animal as the look names it',
}

/** One command's fields as a query, for the help: `do=buyPen&zone=<n>&heads=<n>&species=<an animal as the look names it>`. */
export function commandUsage(name: string): string {
  const spec = COMMANDS[name]!
  const fields = [...spec.numbers.map((f) => `${f}=<n>`), ...spec.words.map((f) => `${f}=<${WORDS_FROM[f] ?? 'a word'}>`), ...(spec.optional ?? []).map((f) => `[${f}=<n>]`)]
  return [`do=${name}`, ...fields].join('&')
}

const USAGE = [...Object.keys(COMMANDS).map(commandUsage), 'do=month'].join('\n  ')

/** An act's words to the core's click: `do=month` is the month's end. Unknown names and missing fields are refused here. */
export function parseIslandAct(q: URLSearchParams): IslandClick {
  const name = q.get('do') ?? ''
  if (name === 'month') return { do: 'endMonth' }
  const spec = COMMANDS[name]
  if (!spec) throw new Error(`unknown do=${name}; the commands:\n  ${USAGE}`)
  const out: Record<string, unknown> = { do: name }
  const number = (field: string): number => {
    const v = Number(q.get(field))
    if (!q.has(field) || !Number.isInteger(v)) throw new Error(`do=${name} needs ${field}= as a whole number: ${commandUsage(name)}`)
    return v
  }
  for (const f of spec.numbers) out[f] = number(f)
  for (const f of spec.words) {
    const v = q.get(f)
    if (!v) throw new Error(`do=${name} needs ${f}=: ${commandUsage(name)}`)
    out[f] = v
  }
  // keep: a number, or off (n absent or n=off).
  if (name === 'keep') out.n = q.has('n') && q.get('n') !== 'off' ? number('n') : null
  else for (const f of spec.optional ?? []) if (q.has(f)) out[f] = number(f)
  return out as IslandClick
}

const REFUSAL_WORDS: Readonly<Record<string, string>> = {
  'not-next-to-ours': 'NOT NEXT TO OURS', ours: 'OURS', town: 'THE TOWN (after the morning)', 'not-ours': 'NOT OURS YET', same: 'NOW', most: 'HAS THE MOST',
  night: 'NOT UNTIL THE MORNING', locked: 'LOCKED', 'needs-roam': 'NEEDS ROAM', 'not-coast': 'NOT ON THE COAST', none: 'NONE LEFT', 'not-asked': 'NOT ASKED YET',
  'not-high': 'NOT HIGH LAND', 'not-allowed': 'NOT ALLOWED',
}
const refusalWords = (r: IslandRefusal): string =>
  r.code === 'cash' ? `NEED $${r.priceM.toFixed(1)}M` : r.code === 'other-kind' ? `${r.kind.toUpperCase()} LIVES THERE` : (REFUSAL_WORDS[r.code] ?? r.code.toUpperCase())
const offer = (o: Offer): string => (o.ok ? `$${o.priceM.toFixed(1)}M` : refusalWords(o.refusal))
const m = (x: number): string => `$${x.toFixed(1)}M`

function zoneLines(z: ZoneView): string[] {
  const head = `zone ${z.zone} (x ${z.x}, y ${z.y}) ${z.land}, ${z.terrain}`
  if (z.land !== 'ours' || z.open === null || z.built === null) {
    const adds = z.take.adds
    return [`${head}: take ${offer(z.take)} (price ${m(z.priceM)}; adds feeds ${adds.feeds}, cover ${adds.cover}, view ${adds.view}${adds.high ? ', high' : ''}${adds.resortNear ? ', a resort near' : ''})`]
  }
  const o = z.open
  const b = z.built
  const built = Object.entries(b).flatMap(([k, v]) => (v === true ? [k] : typeof v === 'number' && v > 0 ? [`${k} x${v}`] : []))
  const lines = [`${head}: ${o.setting}; guests last month ${Math.round(z.guests)}${z.open.guestsChange ? ` (${z.open.guestsChange > 0 ? '+' : ''}${Math.round(z.open.guestsChange)})` : ''}${o.chip ? `; rating ${o.chip.rating} (${o.chip.band})` : ''}`]
  lines.push(`    built: ${built.join(', ') || 'nothing'}`)
  if (z.pens.length) lines.push(`    pens: ${z.pens.map((p, i) => `#${i} ${p.species} x${p.heads} "${p.name}"${p.fromZoo ? ' (from the zoo)' : ''}${p.mendsAt !== undefined ? ` broken until month ${p.mendsAt}` : ''}`).join('; ')}`)
  if (o.sign) {
    const s = o.sign
    const count = (c: NonNullable<typeof s.prey>): string => `${c.kind} ${c.n} (next ${c.next}, ${c.arrow})`
    lines.push(`    sign: ${[s.prey ? `herd ${count(s.prey)}` : null, s.pack ? `pack ${count(s.pack)}, red ${s.pack.red}${s.pack.starvesIn !== null ? `, starves in ${s.pack.starvesIn} months` : ''}` : null, s.keep ? `keep ${s.keep.n ?? 'off'} (suggested ${s.keep.suggested})` : null].filter(Boolean).join('; ')}`)
  }
  lines.push(`    switch (do=set&zone=${z.zone}&to=<setting>): ${o.switch.map((s) => `${s.setting}${s.lit ? ' (now)' : ` ${offer(s.offer)}${s.builds.length ? ` builds ${s.builds.join(' and ')}` : ''}${s.stable ? ' and a stable' : ''}`} pays ${m(s.payM)}/month, guests ${Math.round(s.guests)} (wanted ${Math.round(s.wanted)}, beds ${s.beds}), rating ${s.rating}`).join(' | ')}`)
  lines.push(`    build (do=build&zone=${z.zone}&what=<name>; plant is do=plant): ${o.build.map((p) => `${p.what} ${offer(p.offer)}${p.adds ? ` (+${p.adds} security)` : ''}${p.lit ? ' (lit)' : ''}`).join(', ')}; plant ${offer(o.plant)}${o.plantLit ? ' (lit)' : ''}${o.fields.length ? `; fields ${o.fields.map((f) => `${f.planted}${f.ripe ? ' ripe' : ''}`).join(', ')}` : ''}`)
  if (o.hunt) lines.push(`    hunt: up to ${o.hunt.most} shot a month at ${m(o.hunt.killM)} each; last month ${o.hunt.shot} shot for ${m(o.hunt.killsM)}`)
  if (o.tick.length) lines.push(`    can be hunted: ${o.tick.map((t) => `${t.species} ${offer(t.offer)}`).join(', ')}`)
  return lines
}

export function islandText(island: Island, view: IslandView, last: MonthReport | null): string {
  const lines = [`Month ${view.month} (the clock's month ${view.clockMonth}). Cash ${m(view.cashM)}. Guests in beds ${Math.round(view.guests)} of ${view.beds} beds (${Math.round(view.wanted)} wanted to come). Threat ${view.threat.toFixed(2)}.`]
  if (last) {
    const took = last.zones.reduce((s, z) => s + z.takingsM, 0) + last.kitchenM
    lines.push(`Last month (${last.month}): in ${m(took)} (the zones ${m(took - last.kitchenM)}, the restaurants ${m(last.kitchenM)}), out ${m(took - last.netM)} (upkeep and bills), net ${m(last.netM)}${last.grantM ? `; a letter paid ${m(last.grantM)}` : ''}${last.questPaidM ? `; the hunter paid ${m(last.questPaidM)}` : ''}.`)
  } else lines.push('No month has ended yet.')
  lines.push(`Letters: ${LETTERS.map((l, i) => {
    const decided = view.decided.find((d) => d.id === l.id)
    return `${l.id} asks ${l.ask} guests by month ${view.letter?.id === l.id ? view.letter.by : letterDate(island, i)}${decided ? ` (${decided.how} in month ${decided.month})` : view.letter?.id === l.id ? ` (open, ${Math.round(view.letter.count)} now${view.letter.bridged ? ', bridged' : ''}${view.letter.stalled ? ', stalled' : ''})` : ''}`
  }).join('; ')}.`)
  const bar = view.bar
  lines.push(`Top bar: ${bar.kind === 'letter' ? `the ${bar.letter.id} letter` : bar.kind === 'town' ? `the town, ${m(bar.priceM)}` : bar.kind === 'mammoths' ? `the mammoths, ${bar.parts} of ${bar.of} parts` : 'the night'}.${view.bridge.ahead ? ` Short at the date, the bridge comes: ${view.bridge.months} months and ${m(view.bridge.loanM)}.` : ''}`)
  const l = view.landing
  lines.push(`Landing: zone ${l.zone}, ${l.seats} seats a month, ${l.beds} beds${l.bedsFull ? ' (full)' : ''}${l.seatsFull ? ', seats full' : ''}; runway ${l.runway ? 'built' : offer(l.buildRunway)}.`)
  if (view.ice) lines.push(`Ice Age: asked in month ${view.ice.asked}; ${view.ice.zone === null ? `mark a high zone: ${view.ice.mark.map((x) => `zone ${x.zone} ${offer(x.offer)}`).join(', ')}` : `zone ${view.ice.zone}, ${view.ice.parts} of ${view.ice.of} parts, ${view.ice.stakesLeft} stakes left this month, stake ${offer(view.ice.stake.offer)}`}.`)
  if (view.hunter) lines.push(`The hunter: came in month ${view.hunter.came}, step ${view.hunter.step}${view.hunter.wants ? `, wants a ${view.hunter.wants.species} (pays ${m(view.hunter.wants.payM)} and ${m(view.hunter.wants.killM)} the kill)` : ', paid in full'}.`)
  if (view.kitchen.restaurants) lines.push(`Restaurants ${view.kitchen.restaurants}, serving ${view.kitchen.covers} heads a month; last month ${view.kitchen.served} for ${m(view.kitchen.takeM)}.`)
  if (view.cut) lines.push(`The day is cut (${view.cut.by}, month ${view.cut.month}): the night is next.`)
  lines.push('Zones of ours:')
  for (const z of view.zones.filter((z) => z.land === 'ours')) lines.push(...zoneLines(z).map((x) => `  ${x}`))
  const near = view.zones.filter((z) => z.land !== 'ours' && (z.take.ok || z.take.refusal.code === 'cash'))
  lines.push(`Zones you can take now or for more money (${near.length}; do=take&zone=<n>):`)
  for (const z of near) lines.push(...zoneLines(z).map((x) => `  ${x}`))
  lines.push(`Other zones: ${view.zones.length - near.length - view.zones.filter((z) => z.land === 'ours').length} (not next to ours, or the town, zone ${view.town}).`)
  if (view.crates.length) lines.push(`Crates by the plane (do=pen&zone=<n>&crate=<n>): ${view.crates.map((c) => `crate ${c.crate}: ${c.species} x${c.heads} "${c.name}" (${c.stars} stars), drop ${c.drop.map((d) => `zone ${d.zone} ${offer(d.offer)}`).join(', ')}`).join('; ')}.`)
  if (view.animals.length) lines.push(`Animal bar (a lot each; loose is do=herd&zone=<n>&kind=<animal>&n=<heads> for a plant-eater, do=pack for a meat-eater; penned is do=buyPen&zone=<n>&species=<animal>&heads=<heads>): ${view.animals.map((a) => `${a.kind} ${a.heads} heads, ${a.drop.map((d) => `zone ${d.zone} loose ${offer(d.loose.offer)} or penned ${offer(d.pen.offer)}`).join(', ')}`).join('; ')}.`)
  return lines.join('\n') + '\n'
}

function main(): void {
  const args = process.argv.slice(2)
  const flags = new Map(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=') as [string, string]))
  // The tool's choice (2026-12-20): seed 1, port 47892, and the follower's zoo (07 section 20's first player) by default.
  const [seedArg = '1', portArg = '47892'] = args.filter((a) => !a.startsWith('--'))
  const seed = Number(seedArg)
  const zooPlayer = (flags.get('zoo') ?? 'follower') as IslandPlayer
  if (!ISLAND_PLAYERS.includes(zooPlayer) || zooPlayer === 'optimiser') throw new Error(`--zoo must be one of ${ISLAND_PLAYERS.filter((p) => p !== 'optimiser').join(', ')}`)
  let island = islandStart(seed, zooOf(zooPlayer as Exclude<IslandPlayer, 'optimiser'>, seed, zooSourceLive(zooPlayer, seed)))
  let last: MonthReport | null = null
  let out = resolve(flags.get('out') ?? `.audit/play/island-${seed}`)
  for (let n = 2; !flags.has('out') && existsSync(out); n++) out = resolve(`.audit/play/island-${seed}-${n}`)
  mkdirSync(out, { recursive: true })
  const write = (line: Record<string, unknown>): void => appendFileSync(join(out, 'transcript.jsonl'), JSON.stringify({ month: island.month, cashM: island.cashM, ...line }) + '\n')
  const months: { month: number; netM: number; cashM: number; filled: number }[] = []
  const summary = (): string => {
    const view = islandView(island)
    const text = [
      `Island seed ${seed}, landed with the ${zooPlayer}'s zoo.`,
      `Month ${view.month}, cash ${m(view.cashM)}${view.cut ? `, cut by ${view.cut.by} in month ${view.cut.month}` : ', not cut'}.`,
      `Letters: ${view.decided.map((d) => `${d.id} ${d.how} in month ${d.month}`).join('; ') || 'none decided'}.`,
      `Months: ${months.map((x) => `${x.month}: net ${m(x.netM)}, ${x.filled} guests`).join('; ') || 'none'}.`,
    ].join('\n') + '\n'
    writeFileSync(join(out, 'summary.txt'), text)
    writeFileSync(join(out, 'summary.json'), JSON.stringify({ seed, zoo: zooPlayer, month: view.month, cashM: view.cashM, cut: view.cut, decided: view.decided, months }, null, 2) + '\n')
    return text
  }
  const look = (): string => {
    const text = islandText(island, islandView(island), last)
    write({ kind: 'look', text })
    return text
  }
  const run = (op: string, q: URLSearchParams): string => {
    switch (op) {
      case 'look': return look()
      case 'act': {
        const click = parseIslandAct(q)
        const r = islandClick(island, click)
        write({ kind: 'act', click, ok: r.ok, ...(r.ok ? { priceM: r.priceM } : { refusal: r.refusal }) })
        if (!r.ok) return `Refused: ${refusalWords(r.refusal)}.\n`
        island = r.island
        if (r.month) {
          last = r.month
          months.push({ month: r.month.month, netM: r.month.netM, cashM: island.cashM, filled: r.month.filled })
        }
        const said = `Done${r.priceM ? `, ${m(r.priceM)}` : ''}.${island.cut ? ' The day is cut: the night is next (node tools/play/night.ts plays the reference islands).' : ''}\n`
        return said + look()
      }
      case 'state': return JSON.stringify(island) + '\n'
      case 'end': return summary()
      case 'close':
        summary()
        setTimeout(() => process.exit(0), 50)
        return 'closing\n'
      default: return `ops: look | act&<command> | state | end | close\ncommands:\n  ${USAGE}\n`
    }
  }
  createServer((request, response) => {
    const q = new URL(request.url ?? '/', 'http://localhost').searchParams
    try {
      response.end(run(q.get('op') ?? 'help', q))
    } catch (error) {
      response.writeHead(400).end(`${error instanceof Error ? error.message : String(error)}\n`)
    }
  }).listen(Number(portArg), '127.0.0.1', () => console.log(`island seed ${seed} at port ${portArg}; transcript in ${out}`))
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main()
