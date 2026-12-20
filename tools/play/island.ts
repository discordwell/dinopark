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
import { FEES, LETTERS, PREY, SECURITY } from '../../src/core/data/island.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { zooOf } from '../../src/core/island/play.ts'
import { islandStart } from '../../src/core/island/start.ts'
import type { Island, IslandRefusal, MonthReport } from '../../src/core/island/state.ts'
import { islandClick, islandView, type IslandClick, type IslandView, type Offer, type OpenView, type SignCount, type ZoneView } from '../../src/core/island/view.ts'
import {
  BUILD_WORD, BUY_AGAIN, CAN_BE_HUNTED, COVER_TITLE, FEEDS_TITLE, HOVER, ICE_WORD, ISLAND_LINES, LAND_WORD, LETTER_SHORT, MORNING_BAR, REFUSAL, SETTING_WORD, VIEW_LABEL,
  builds, guestsAgainstBeds, iceParts, islandMoney, letterLine, lotName, monthWord, penName, pieceName, switchPay, switchPrice,
} from '../../src/game/island/islandWords.ts'
import { zooSourceLive } from '../../src/core/island/zoo.ts'

/**
 * The fields each command takes, by name (the core's IslandAct), and what it is on the screen, in the screen's words. The
 * zoo's naming and painting (`paint`) has no button on the island's screen, so the tool has none.
 */
const COMMANDS: Readonly<Record<string, { readonly numbers: readonly string[]; readonly words: readonly string[]; readonly optional?: readonly string[]; readonly is: string }>> = {
  take: { numbers: ['zone'], words: [], is: 'wild land clicked twice: bought' },
  set: { numbers: ['zone'], words: ['to'], is: "a setting on the selected zone's switch" },
  build: { numbers: ['zone'], words: ['what'], is: 'a piece of the build bar, built on the zone' },
  runway: { numbers: [], words: [], is: `the build bar's ${BUILD_WORD.runway}, on the landing` },
  plant: { numbers: ['zone'], words: [], is: `the build bar's ${BUILD_WORD.field}` },
  pen: { numbers: ['zone', 'crate'], words: [], is: 'a crate by the plane, dropped on a zone of ours' },
  buyPen: { numbers: ['zone', 'heads'], words: ['species'], is: 'a lot from the animal bar, dropped on a zone as a pen' },
  herd: { numbers: ['zone', 'n'], words: ['kind'], is: 'a lot of plant-eaters from the animal bar, dropped loose' },
  pack: { numbers: ['zone', 'n'], words: ['kind'], optional: ['from'], is: 'a lot of meat-eaters from the animal bar, dropped loose' },
  keep: { numbers: ['zone'], words: [], optional: ['n'], is: "the Keep beside a zone's meat-eaters: off, −, +, or the suggested number" },
  single: { numbers: ['zone'], words: ['species'], is: `"${CAN_BE_HUNTED}", on a Hunt zone's build bar` },
  ice: { numbers: ['zone'], words: [], is: `"${ICE_WORD}", taken in hand and marked on ${LAND_WORD.high}` },
  stake: { numbers: [], words: [], is: `the next part of the ${ICE_WORD}, from the build bar` },
}

/** Where the look shows the words a command's word fields take. */
const WORDS_FROM: Readonly<Record<string, string>> = {
  to: "a setting on the zone's switch", what: 'a name on the build bar', species: 'an animal as the look names it', kind: 'an animal as the look names it',
}

/** One command's fields as a query, for the help: `do=buyPen&zone=<n>&heads=<n>&species=<an animal as the look names it>`. */
export function commandUsage(name: string): string {
  const spec = COMMANDS[name]!
  const fields = [...spec.numbers.map((f) => `${f}=<n>`), ...spec.words.map((f) => `${f}=<${WORDS_FROM[f] ?? 'a word'}>`), ...(spec.optional ?? []).map((f) => `[${f}=<n>]`)]
  return [`do=${name}`, ...fields].join('&')
}

const USAGE = [...Object.keys(COMMANDS).map((name) => `${commandUsage(name)}   ${COMMANDS[name]!.is}`), 'do=month   the month ends (on the screen, its clock runs out)'].join('\n  ')

/** A word as the screen says it (a build bar's name, a setting, an animal's name) to the core's own: "Guest shelter" is guestShelter. */
function coreWord(field: string, v: string): string {
  const key = (x: string): string => x.toLowerCase().replace(/[^a-z]/g, '')
  const table: Readonly<Record<string, string>> =
    field === 'what' ? BUILD_WORD : field === 'to' ? SETTING_WORD : Object.fromEntries(Object.entries(SPECIES).map(([id, sp]) => [id, sp.name]))
  return Object.entries(table).find(([id, word]) => key(word) === key(v) || key(id) === key(v))?.[0] ?? v
}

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
    out[f] = coreWord(f, v)
  }
  // keep: a number, or off (n absent or n=off).
  if (name === 'keep') out.n = q.has('n') && q.get('n') !== 'off' ? number('n') : null
  else for (const f of spec.optional ?? []) if (q.has(f)) out[f] = number(f)
  return out as IslandClick
}

// ---------------------------------------------------------------- the look: what the island's screen shows, in its words

const ARROW = { up: '↑', down: '↓', flat: '–' } as const
const species = (k: SpeciesId): string => SPECIES[k].name
/** A refusal as the hand's ticket says it (REFUSAL); one the screen leaves silent, in capitals as the rules name it. */
const refusalWords = (r: IslandRefusal): string => REFUSAL(r) ?? r.code.replace(/-/g, ' ').toUpperCase()
const priceOf = (o: Offer): string => (o.ok ? islandMoney(o.priceM) : o.refusal.code === 'cash' ? `${islandMoney(o.refusal.priceM)} (short)` : refusalWords(o.refusal))

/** A zone's sign as the far map shows it: each kind's head, count and arrow, the red heads; the chip's number on its band. */
function signWords(o: OpenView): string {
  const s = o.sign
  const kinds = s ? [s.prey, s.pack].filter((c): c is SignCount => c !== null) : []
  const parts = kinds.map((c) => `${species(c.kind)} ${c.n} ${ARROW[c.arrow]}${s?.pack === c && s.pack.red > 0 ? ` (${s.pack.red} red)` : ''}`)
  if (o.chip) parts.push(`chip ${o.chip.rating} (${o.chip.band === 'in' ? 'in' : o.chip.band === 'under' ? 'under' : 'over'} the green, ${SECURITY.bandLow} to ${SECURITY.bandHigh})`)
  return parts.join(', ')
}

/** What stands on a zone of ours, by the build bar's names (and the track the switch's hover names). */
function builtWords(z: ZoneView): string {
  const b = z.built
  if (!b) return ''
  const named: string[] = []
  for (const [k, v] of Object.entries(b)) {
    const word = k === 'resorts' ? BUILD_WORD.resort : k === 'stations' ? BUILD_WORD.station : k === 'track' ? 'track' : BUILD_WORD[k as keyof typeof BUILD_WORD]
    if (!word) continue
    if (v === true) named.push(word)
    else if (typeof v === 'number' && v > 0) named.push(v > 1 ? `${word} x${v}` : word)
  }
  return named.join(', ')
}

/**
 * Why a building on a zone earns nothing, where the rules know (month.ts): the restaurants serve only heads over a
 * keep, after the hunt zones take theirs; a stable lets guests ride only on Roam with FEES.rideHeads or more large
 * plant-eaters loose there; a zone with no resort next to it sends no guests to the beds.
 */
function idleWhy(island: Island, view: IslandView, z: ZoneView, last: MonthReport | null): string[] {
  const out: string[] = []
  const o = z.open
  if (!o || !z.built) return out
  if (z.built.restaurant && last && view.kitchen.served === 0) {
    const packs = view.zones.filter((x) => x.open?.sign?.pack)
    const kept = packs.filter((x) => x.open!.sign!.keep?.n != null)
    const moved = last.zones.reduce((t, x) => t + x.moved, 0)
    out.push(`its Restaurant served nobody last month: ${packs.length === 0 ? 'no zone has meat-eaters, and it serves only heads over a keep' : kept.length === 0 ? 'no keep is set, and it serves only heads over a keep' : moved > 0 ? 'the heads over the keep went to a zone on Hunt first' : 'no pack stood over its keep at the month\'s end'}`)
  }
  if (z.built.stable && !o.riding) {
    const zone = island.zones[z.zone] as unknown as { herd: { kind: string; n: number } | null }
    const large = zone?.herd && PREY[zone.herd.kind as keyof typeof PREY]?.large ? zone.herd.n : 0
    out.push(`no one rides from its Stable: ${o.setting !== 'roam' ? 'guests ride only on Roam' : `riding takes ${FEES.rideHeads} or more large plant-eaters loose here, and ${large} are`}`)
  }
  if (!z.take.adds.resortNear && z.resorts === 0) out.push('it sends no guests to the beds: no Resort stands on it or next to it')
  return out
}

function zoneLine(island: Island, view: IslandView, z: ZoneView, last: MonthReport | null): string {
  const o = z.open!
  const pens = z.pens.map((p) => `${penName(p)}${p.mendsAt !== undefined ? ' (broken)' : ''}`)
  const fields = o.fields.map((f) => (f.ripe ? 'Field (ripe)' : 'Field'))
  const built = [builtWords(z), ...fields].filter(Boolean).join(', ')
  const why = idleWhy(island, view, z, last)
  return [`zone ${z.zone} ${LAND_WORD[z.terrain]}, ${SETTING_WORD[o.setting]}`, signWords(o), built && `built ${built}`, pens.length ? `pens ${pens.join(', ')}` : '', o.riding ? 'guests ride' : '', ...why]
    .filter(Boolean)
    .join('; ')
}

/** The selected zone: its switch with each setting's hover, its keep, its build bar and its ticks (07 section 21). */
function selectedLines(view: IslandView, z: ZoneView): string[] {
  const o = z.open!
  const lines = [`Selected: zone ${z.zone} (its switch open).`]
  lines.push(`  Switch (do=set&zone=${z.zone}&to=<setting>): ${o.switch.map((s) => (s.lit ? `${SETTING_WORD[s.setting]} (lit)` : `${SETTING_WORD[s.setting]} ${s.offer.ok ? switchPrice(s.offer.priceM) : priceOf(s.offer)} ${switchPay(s.payM)}`)).join(' | ')}`)
  lines.push(`  Hovering each: ${o.switch.filter((s) => !s.lit).map((s) => `${SETTING_WORD[s.setting]}: ${[builds(s.builds), guestsAgainstBeds(Math.round(s.wanted), s.beds), `chip ${s.rating}`].filter(Boolean).join(', ')}`).join(' | ')}`)
  const keep = o.sign?.keep
  if (keep) lines.push(`  Keep (do=keep&zone=${z.zone}&n=<n> or n=off): ${keep.n ?? 'off'}, suggested ${keep.suggested}`)
  const landing = z.zone === view.landing.zone
  const pieces = [
    ...o.build.filter((p) => p.what !== 'track').filter((p) => p.lit || p.what === 'resort' || (p.adds > 0 && (p.offer.ok || p.offer.refusal.code === 'cash')) || (p.what === 'restaurant' && z.built?.restaurant === true))
      .filter((p) => !(p.what === 'resort' && !p.offer.ok && p.offer.refusal.code !== 'cash'))
      .map((p) => ({ word: pieceName(BUILD_WORD[p.what as keyof typeof BUILD_WORD], p.adds), offer: p.offer, lit: p.lit })),
    ...(o.plantLit || o.plant.ok || o.plant.refusal.code === 'cash' ? [{ word: BUILD_WORD.field, offer: o.plant, lit: o.plantLit }] : []),
    ...(landing && !view.landing.runway ? [{ word: BUILD_WORD.runway, offer: view.landing.buildRunway, lit: view.landing.seatsFull }] : []),
  ]
  const sorted = [...pieces.filter((p) => p.lit), ...pieces.filter((p) => !p.lit)]
  if (sorted.length) lines.push(`  Build bar (do=build&zone=${z.zone}&what=<name>; Field is do=plant&zone=${z.zone}, Runway do=runway): ${sorted.map((p) => `${p.word} ${priceOf(p.offer)}${p.lit ? ' (lit)' : ''}`).join(', ')}`)
  if (o.setting === 'hunt') {
    const want = view.hunter?.wants?.species
    const ticks = o.tick.filter((t) => t.species === want || o.singles.includes(t.species))
    if (ticks.length) lines.push(`  ${CAN_BE_HUNTED} (do=single&zone=${z.zone}&species=<animal>): ${ticks.map((t) => `${species(t.species)} ${o.singles.includes(t.species) ? '(ticked)' : priceOf(t.offer)}`).join(', ')}`)
  }
  return lines
}

/** A wild zone hovered: the land and its price, what it adds, and how to buy it (R163 (1)). */
function hoverLines(z: ZoneView): string[] {
  if (z.land === 'town') return [`Hover: zone ${z.zone}: ${HOVER.town}.`]
  const a = z.take.adds
  const marks = [a.guestEscape ? `the ${BUILD_WORD.guestEscape} mark (the coast)` : '', a.high ? LAND_WORD.high : '', a.resortNear ? `the ${BUILD_WORD.resort} mark (one next door)` : ''].filter(Boolean)
  return [
    `Hover: zone ${z.zone}: ${HOVER.wild(z.terrain, z.priceM)}; ${FEEDS_TITLE} ${a.feeds}; ${VIEW_LABEL} ${a.view}; ${COVER_TITLE} ${a.cover}${marks.length ? `; ${marks.join(', ')}` : ''}.`,
    z.take.ok ? `  do=take&zone=${z.zone} buys it (${BUY_AGAIN.toLowerCase()} on the screen).` : `  Taking it: ${refusalWords(z.take.refusal)}.`,
  ]
}

/** The top bar: the open letter (with the resort's or runway's mark when beds or seats are full), or the goal after the morning. */
function topBar(view: IslandView): string {
  const bar = view.bar
  if (bar.kind === 'letter') {
    const L = bar.letter
    const full = view.landing.seatsFull ? ` [the ${BUILD_WORD.runway} mark, ringed red: every seat full]` : view.landing.bedsFull ? ` [the ${BUILD_WORD.resort} mark, ringed red: every bed full]` : ''
    const next = bar.next === 'ice' ? ' [a mammoth beside it]' : bar.next === 'rex' ? ' [a T. rex beside it]' : ''
    return `Top bar: ${letterLine(L.id, Math.round(L.count), L.ask, L.by)}${full}${next}.`
  }
  if (bar.kind === 'mammoths') return `Top bar: ${MORNING_BAR.mammoths(bar.landsAt, bar.parts, bar.of)}.`
  if (bar.kind === 'town') return `Top bar: ${MORNING_BAR.town(bar.priceM)}.`
  return 'Top bar: empty.'
}

/**
 * The island's screen in words (25 lines or fewer): the corner, the top bar, what rose over the map at the month's
 * end, each zone of ours as the far map signs it, the wild land next to ours by its land, the crates, the animal bar
 * and the build bar. Prices of wild land and a zone's switch show as on the screen, on a hover or a selected zone:
 * `selected` is the zone op=look&zone=<n> points at.
 */
export function islandText(island: Island, view: IslandView, last: MonthReport | null, selected: number | null = null): string {
  const lines = [`${monthWord(view.month)}. ${islandMoney(view.cashM)}. Threat meter: needle at ${Math.round(view.threat * 100)}%.`]
  if (view.cut) lines.push(ISLAND_LINES.dayOver)
  const L = last?.letter
  const before = view.decided.find((d) => last && d.month === last.month)
  if (L && before && last && (L.how === 'first' || L.how === 'bridge' || L.how === 'bridged' || L.how === 'missed')) {
    const ask = LETTERS.find((x) => x.id === before.id)?.ask ?? 0
    const say = L.how === 'missed' ? LETTER_SHORT.missed : L.how === 'bridged' ? LETTER_SHORT.bridge : LETTER_SHORT.met
    lines.push(`Top bar, a moment: ${say(last.month, Math.round(last.filled), ask)}`)
  }
  lines.push(topBar(view))
  const h = view.hunter
  if (h) lines.push(`The hunter's ladder: ${h.ladder.map((r, i) => `${species(r.species)} ${islandMoney(r.payM)}${r.paid ? ' (ticked)' : i === h.step ? ' (lit)' : ''}`).join(', ')}.`)
  if (last) {
    const rose: string[] = []
    for (const z of view.zones) {
      const kills = z.open?.lastMonth?.killsM ?? 0
      if (kills > 0) rose.push(`+${islandMoney(kills)} over zone ${z.zone}`)
      const g = Math.round(z.open?.guestsChange ?? 0)
      if (g !== 0) rose.push(`${g > 0 ? '+' : '−'}${Math.abs(g)} over zone ${z.zone}'s sign`)
      if (z.open?.lastMonth?.crashed) rose.push(`zone ${z.zone} flashing`)
    }
    if (last.kitchenM > 0) rose.push(`+${islandMoney(last.kitchenM)} over the Restaurant`)
    if (last.grantM > 0) rose.push(`+${islandMoney(last.grantM)} into the cash`)
    if (last.questPaidM > 0) rose.push(`+${islandMoney(last.questPaidM)} under the hunter's ladder`)
    lines.push(`At the month's end: ${rose.join('; ') || 'nothing rose over the map'}.`)
  }
  if (view.morning) lines.push(`The morning: ${view.morning.lost.map((l) => `−${l.heads} ${species(l.species)} in zone ${l.zone}`).join(', ') || 'nothing lost'}${view.morning.stripShut ? '; the airstrip shut' : ''}.`)
  lines.push('Zones of ours (op=look&zone=<n> selects one, or hovers wild land):')
  for (const z of view.zones.filter((x) => x.land === 'ours')) lines.push(`  ${zoneLine(island, view, z, last)}`)
  const ours = new Set(view.zones.filter((x) => x.land === 'ours').map((x) => x.zone))
  const next = view.zones.filter((x) => x.land === 'wild' && (x.take.ok || x.take.refusal.code === 'cash'))
  lines.push(`Wild land next to ours: ${next.map((x) => `${x.zone} ${LAND_WORD[x.terrain]}`).join(', ') || 'none'}; the ${HOVER.town} is zone ${view.town}.${ours.size ? '' : ''}`)
  if (view.ice) lines.push(view.ice.zone === null ? `${ICE_WORD} (do=ice&zone=<n>, on ${LAND_WORD.high}): ${view.ice.mark.map((x) => `zone ${x.zone} ${priceOf(x.offer)}`).join(', ')}.` : `${ICE_WORD} on zone ${view.ice.zone}: ${iceParts(view.ice.parts, view.ice.of)}; the next (do=stake) ${priceOf(view.ice.stake.offer)}.`)
  if (view.crates.length) lines.push(`Crates (do=pen&zone=<n>&crate=<n>): ${view.crates.map((c) => `${c.crate} ${c.name} (${species(c.species)})`).join(', ')}.`)
  const rexOffered = view.rexAsked || view.hunter?.wants?.species === 'tyrannosaurus' || island.zones.some((z) => (z as unknown as { pack?: { kind: string } | null }).pack?.kind === 'tyrannosaurus')
  const lots = view.animals.filter((a) => a.kind !== 'tyrannosaurus' || rexOffered)
  if (lots.length && !view.cut) lines.push(`Animal bar (loose: do=herd or do=pack&zone=<n>&kind=<animal>&n=<heads>; penned: do=buyPen&zone=<n>&species=<animal>&heads=<heads>): ${lots.map((a) => `${lotName(a.kind, a.heads)} ${islandMoney(a.priceM)}`).join(', ')}.`)
  const sel = selected === null ? null : view.zones[selected] ?? null
  if (sel === null) {
    const resort = view.zones[view.landing.zone]?.open?.build.find((p) => p.what === 'resort')
    if (resort?.lit) lines.push(`Build bar (do=build&zone=<n>&what=resort): ${BUILD_WORD.resort} ${priceOf(resort.offer)} (lit).`)
  } else if (sel.land === 'ours' && sel.open) lines.push(...selectedLines(view, sel))
  else lines.push(...hoverLines(sel))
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
      `Month ${view.month}, cash ${islandMoney(view.cashM)}${view.cut ? `, cut by ${view.cut.by} in month ${view.cut.month}` : ', not cut'}.`,
      `Letters: ${view.decided.map((d) => `${d.id} ${d.how} in month ${d.month}`).join('; ') || 'none decided'}.`,
      `Months: ${months.map((x) => `${x.month}: net ${islandMoney(x.netM)}, ${x.filled} guests`).join('; ') || 'none'}.`,
    ].join('\n') + '\n'
    writeFileSync(join(out, 'summary.txt'), text)
    writeFileSync(join(out, 'summary.json'), JSON.stringify({ seed, zoo: zooPlayer, month: view.month, cashM: view.cashM, cut: view.cut, decided: view.decided, months }, null, 2) + '\n')
    return text
  }
  const look = (zone: number | null = null): string => {
    const text = islandText(island, islandView(island), last, zone)
    write({ kind: 'look', zone, text })
    return text
  }
  const run = (op: string, q: URLSearchParams): string => {
    switch (op) {
      case 'look': return look(q.has('zone') ? Number(q.get('zone')) : null)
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
        const said = `Done${r.priceM ? `, ${islandMoney(r.priceM)}` : ''}.${island.cut ? ' The day is cut: the night is next (node tools/play/night.ts plays the reference islands).' : ''}\n`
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
