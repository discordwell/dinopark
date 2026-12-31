// Whether the numbers of the control screen hold, and whether CLEAR clears, over some hundred escapes and without a page: every animal that can get out of the islands and zoos it is given, each played by scripted hands.
//
//   node tools/areas/alarm.ts make CACHE            makes the islands first (tools/areas/alarm.ts)
//   node tools/play/controlNumbers.ts CACHE [--isles=1-24] [--zoos=1-12] [--every=2] [--at=7] [--each]     every second animal: some 300 escapes in a minute
//   ROOT=<folder>                                   the same of another checkout: before and after
//
//   --set=GUESTS.leaves=4.2                         the same with a number of data/control.ts otherwise
//   --clear                                         only what CLEAR does, by the two hands who press it: four times as fast, for choosing such a number
//
// The hands: nobody (`idle`), `first-timer`, `good` (commanders.ts), and `newcomer`, who does what two people did who had never seen it (2026-12-31): a click on the animal four seconds in, CLEAR two seconds later, and again
// whenever the button is ready and somebody is still near. Of him the numbers are asked; the deaths of all four.
//   guards   what his card said before the click (the soonest team's), what it said right after, and when they could fire
//   grew     each time a number on the screen grew by more than two seconds over the least it had said, and what had happened just then
//   clear    of each press: how many it called, how many of them were out of danger six seconds later, how many died who had been called; and presses an escape
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type * as Ahead from '../../src/core/control/ahead.ts'
import type * as Cases from '../../src/core/control/cases.ts'
import type * as Clearing from '../../src/core/control/clearing.ts'
import type * as Commanders from '../../src/core/control/commanders.ts'
import type * as Crew from '../../src/core/control/crew.ts'
import type * as Crowd from '../../src/core/control/crowd.ts'
import type * as Escapes from '../../src/core/control/escape.ts'
import type * as Forecast from '../../src/core/control/forecast.ts'
import type * as Ground from '../../src/core/control/ground.ts'
import type * as State from '../../src/core/control/state.ts'
import type * as Data from '../../src/core/data/control.ts'
import type * as Night from '../../src/core/areas/night.ts'
import type * as IsleEscapes from '../../src/core/areas/escapes.ts'
import type * as Soon from '../../src/core/areas/soonOn.ts'
import type * as Keep from '../../src/core/keep/isleKeep.ts'
import type * as Play from '../../src/core/running/play.ts'
import type * as Unrest from '../../src/core/running/unrest.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const range = (t: string): number[] => { if (t === 'none') return []; const [a, b] = t.split('-').map(Number) as [number, number?]; return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i) }
const ROOT = resolve(process.env.ROOT ?? join(import.meta.dirname, '../..')), from = async <T>(path: string): Promise<T> => (await import(join(ROOT, 'src/core', path))) as T
const { leadsOut } = await from<typeof Cases>('control/cases.ts'), { clearsFirst } = await from<typeof Clearing>('control/clearing.ts'), { commander } = await from<typeof Commanders>('control/commanders.ts')
const { hasIt } = await from<typeof Crew>('control/crew.ts'), crowd = await from<typeof Crowd>('control/crowd.ts'), { giveOrder, startEscape, stepEscape, takes } = await from<typeof Escapes>('control/escape.ts')
const forecast = await from<typeof Forecast>('control/forecast.ts'), { far } = await from<typeof Ground>('control/ground.ts'), { about, armed, loose } = await from<typeof State>('control/state.ts'), { CLEAR, QUIET, ticks } = await from<typeof Data>('data/control.ts')
const sets = args.filter((a) => a.startsWith('--set=')), numbers = (await from<typeof Data>('data/control.ts')) as unknown as Record<string, Record<string, number>>
for (const set of sets) { const [, of, key, value] = /^--set=(\w+)\.(\w+)=([\d.]+)$/.exec(set)!; numbers[of!]![key!] = Number(value) }
const { fieldOf } = await from<typeof Night>('areas/night.ts'), roads = await from<typeof IsleEscapes>('areas/escapes.ts'), { canLeave } = await from<typeof Soon>('areas/soonOn.ts'), { openIsle } = await from<typeof Keep>('keep/isleKeep.ts'), { playRunning } = await from<typeof Play>('running/play.ts'), { breakOf } = await from<typeof Unrest>('running/unrest.ts')

/** Absent in a checkout from before it. */
const ahead = existsSync(join(ROOT, 'src/core/control/ahead.ts')) ? await from<typeof Ahead>('control/ahead.ts') : null

type Escape = State.Escape
type Beast = State.Beast
type Unit = State.Unit
type Hand = 'idle' | 'first-timer' | 'good' | 'newcomer'
const short = args.includes('--clear'), HANDS: readonly Hand[] = short ? ['good', 'newcomer'] : ['idle', 'first-timer', 'good', 'newcomer']
const NATURES = ['hunter', 'tyrant', 'grazer', 'runner'] as const

/** `danger`: who were in danger as he pressed: within 25 m of the place, or, of a quiet one, near enough to press it. `out`: those of them who no longer were six seconds later, `nearer`: who had gone toward where it was. */
interface Press { readonly danger: number; readonly out: number; readonly nearer: number; readonly died: number }
interface Grew { readonly what: 'reach' | 'stops' | 'attacks'; readonly by: number; readonly why: string; readonly told: boolean }
interface Row {
  readonly name: string; readonly nature: State.Beast['wild']['nature']; readonly rain: boolean; readonly road: number | null; readonly pair: boolean; readonly killed: Readonly<Record<Hand, number>>; readonly lost: Readonly<Record<Hand, number>>
  /** Seconds: the card before the click, right after it, and until they could fire; NaN: nothing was said, or it never came to it. */
  readonly before: number; readonly after: number; readonly took: number; readonly sleptSaid: number; readonly slept: number
  /** The same three of one who only clicks. */
  readonly alone: readonly [number, number, number]
  /** Seconds into it at which it slept or lay dead; 180: nobody stopped it. */
  readonly stopped: number
  readonly grew: readonly Grew[]; readonly presses: readonly Press[]; /** Of those he called, who died of it, each counted once. */ readonly calledDied: number
}

/** What the card of a team says of when it has the animal. Until 2026-12-31 it was the road alone before the click, and nothing for those who wait at a station. NaN: no number stands there. */
const cardSays = (e: Escape, u: Unit, b: Beast): number => {
  if (!ahead) return u.aim ? (u.mode === 'stand' ? NaN : forecast.arrives(e, u, b)) : u.comesAt > e.tick ? (u.comesAt - e.tick) / 10 : NaN
  const has = ahead.hasIn(e, u)
  return has ? has.seconds : u.had >= 0 || u.aim ? NaN : ahead.ifSent(e, u, b)
}
const stops = (e: Escape, b: Beast): number => (ahead ? ahead.stopIn(e, b) : forecast.stopOf(e, b))?.seconds ?? NaN
const team = (e: Escape, b: Beast): Unit | undefined => e.units.filter((u) => u.kind === 'team' && armed(u)).map((u) => ({ u, s: ahead ? ahead.ifSent(e, u, b) : forecast.arrives(e, u, b) })).sort((p, q) => p.s - q.s)[0]?.u

/** Metres of the place that was called, whatever ring a version draws. */
const NEAR = 25
/** They have it: they fire, or its darts are in already and it stands in their reach. */
const fires = (e: Escape, u: Unit, b: Beast): boolean => e.events.some((h) => h.kind === 'shot' && h.unit === u.id && h.beast === b.id) || (b.downAt >= 0 && loose(b) && (u.mode === 'stand' || u.mode === 'walk') && hasIt(e, u, b, u.arms))
/** Only the click, four seconds in: what the number is worth while nobody does anything else. */
function sender(e: Escape): readonly [number, number, number] {
  const b = e.beasts[0]!, clicks = ticks(4)
  while (!e.over && e.tick < clicks) stepEscape(e)
  const u = loose(b) ? team(e, b) : undefined, before = u ? cardSays(e, u, b) : NaN
  if (!u || !giveOrder(e, { kind: 'send', unit: u.id, aim: { beast: b.id } })) return [NaN, NaN, NaN]
  const after = cardSays(e, u, b)
  let at = -1
  while (!e.over && loose(b) && at < 0) { const now = e.tick; stepEscape(e); if (fires(e, u, b)) at = now }
  return [before, after, at < 0 ? NaN : (at - clicks) / 10]
}
function newcomer(e: Escape): { readonly e: Escape; readonly row: Omit<Row, 'name' | 'nature' | 'rain' | 'road' | 'pair' | 'killed' | 'lost' | 'alone'> } {
  const b = e.beasts[0]!, clicks = ticks(4), grew: Grew[] = [], open: { readonly tick: number; readonly ids: readonly number[]; readonly in: readonly { readonly id: number; readonly far: number }[]; readonly still: (id: number) => boolean; readonly from: State.Spot; out: number; nearer: number }[] = []
  let before = NaN, after = NaN, sent: Unit | undefined, had = -1, slept = -1, saidAt = 0, sleptSaid = NaN, order = -1e9
  const least = new Map<string, number>(), was = new Map<string, string>()
  const watch = (what: Grew['what'], key: string, n: number, state: string): void => {
    const low = least.get(key)
    if (Number.isFinite(n)) {
      if (low !== undefined && n > low + 2) {
        const why = e.tick - order < 12 ? 'his order' : was.get(key) !== state ? 'it turned, or they did' : 'crept up'
        grew.push({ what, by: n - low, why, told: (what === 'reach' && sent !== undefined && !!ahead?.laterBy(e, sent)) || (what === 'stops' && !!ahead?.stopsLaterBy(e, b)) })
        least.set(key, n)
      } else least.set(key, Math.min(low ?? Infinity, n))
    }
    was.set(key, state)
  }
  while (!e.over) {
    if (e.tick === clicks && loose(b)) {
      sent = team(e, b)
      if (sent && short) giveOrder(e, { kind: 'send', unit: sent.id, aim: { beast: b.id } })
      else if (sent) { before = cardSays(e, sent, b); if (giveOrder(e, { kind: 'send', unit: sent.id, aim: { beast: b.id } })) { after = cardSays(e, sent, b); order = e.tick } }
    }
    if (e.tick >= clicks + ticks(2) && e.beasts.some((x) => loose(x) && x.wild.nature !== 'runner')) {
      const to = e.tick >= e.callsAt ? clearsFirst(e) : null
      if (to && to.beast !== null && takes(e, { kind: 'clear', at: to.at })) {
        const ids = e.guests.filter((g) => about(g) && far(g.at, to.at) < CLEAR.metres).map((g) => g.id)
        const by = e.beasts[to.beast]!, quiet = by.wild.nature === 'grazer', still = (id: number): boolean => { const g = e.guests[id]!; return about(g) && far(g.at, quiet ? by.at : to.at) < (quiet ? QUIET.pressM : NEAR) }
        const all = { tick: e.tick, ids, in: ids.filter(still).map((id) => ({ id, far: far(e.guests[id]!.at, by.at) })), still, from: by.at, out: -1, nearer: 0 }
        if (giveOrder(e, { kind: 'clear', at: to.at })) { open.push(all); order = e.tick }
      }
    }
    stepEscape(e)
    for (const o of open) if (o.out < 0 && e.tick - o.tick === ticks(6)) { o.out = o.in.filter(({ id }) => e.guests[id]!.mood !== 'dead' && !o.still(id)).length; o.nearer = o.in.filter(({ id, far: was }) => about(e.guests[id]!) && far(e.guests[id]!.at, o.from) < was - 3).length }
    if (sent && had < 0 && fires(e, sent, b)) had = e.tick - 1
    if (!loose(b) && slept < 0 && b.tookBy >= 0) slept = e.tick
    if (short) continue
    if (sent && loose(b)) watch('reach', 'reach', cardSays(e, sent, b), `${b.prey}|${sent.mode === 'ride'}`)
    if (loose(b)) {
      const stop = stops(e, b), red = forecast.dangerOf(e, b)
      if (e.tick > clicks && Number.isFinite(stop) && !Number.isFinite(sleptSaid)) { sleptSaid = stop; saidAt = e.tick }
      watch('stops', 'stops', stop, `${sent?.mode}|${b.prey}`)
      watch('attacks', 'attacks', red && red.guests.length ? red.seconds : NaN, `${b.prey}`)
    } else if (slept < 0 && b.tookBy >= 0) slept = e.tick
  }
  return { e, row: {
    before, after, took: had > 0 ? (had - clicks) / 10 : NaN, sleptSaid, slept: slept > 0 ? (slept - saidAt) / 10 : NaN, grew,
    stopped: slept > 0 ? slept / 10 : 180,
    calledDied: new Set(open.flatMap((o) => o.ids.filter((id) => e.guests[id]!.mood === 'dead'))).size,
    presses: open.map((o) => ({ danger: o.in.length, out: Math.max(0, o.out), nearer: o.nearer, died: o.ids.filter((id) => e.guests[id]!.mood === 'dead').length })),
  } }
}

function play(name: string, park: FbPark, pens: readonly number[], road: Pick<State.Case, 'road' | 'enters'>, seed: number, rain: boolean): Row {
  const c: State.Case = { ...breakOf(park, pens, seed, rain), ...road }
  const first = startEscape(park, c), begin = (): Escape => (ahead ? ahead.copyOf(first) : startEscape(park, c))
  const ends = HANDS.map((hand) => { if (hand !== 'newcomer') { const e = begin(), orders = commander(hand); while (!e.over) { for (const o of orders(e)) giveOrder(e, o); stepEscape(e) } return { hand, e, row: null } } return { hand, ...newcomer(begin()) } })
  const of = (f: (e: Escape) => number): Record<Hand, number> => Object.fromEntries(ends.map(({ hand, e }) => [hand, f(e)])) as Record<Hand, number>
  return { name, nature: ends[0]!.e.beasts[0]!.wild.nature, rain, road: road.road ?? null, pair: pens.length > 1, killed: of((e) => e.killed), lost: of((e) => e.beasts.filter((b) => b.fate === 'dead' || b.fate === 'gone').length), ...ends.at(-1)!.row!, alone: short ? [NaN, NaN, NaN] : sender(begin()) }
}

function ofGame(cache: string, game: string, seed: number): Row[] {
  const rows: Row[] = [], all = (name: string, park: FbPark, pens: readonly number[], road: (pen: number) => Pick<State.Case, 'road' | 'enters'>): void => pens.forEach((pen, i) => {
    if ((i + seed) % Number(flag('every', '2'))) return
    // Every fifth in a storm; of every sixth another goes with it.
    const other = i % 6 === 5 ? pens[(i + 1) % pens.length] : undefined
    rows.push(play(`${name}:${pen}`, park, other === undefined || other === pen ? [pen] : [pen, other], road(pen), seed * 1000 + pen, i % 5 === 4))
  })
  if (game === 'isle') { const { isle } = openIsle(readFileSync(join(cache, `${seed}.json`), 'utf8'))!.run; for (const a of isle.areas) all(`isle ${seed} ${a.id}`, fieldOf(a), canLeave(a), (pen) => ('roadFor' in roads ? roads.roadFor(isle, a.id, pen) : { road: (roads as unknown as { othersRoad(i: typeof isle, id: typeof a.id): number }).othersRoad(isle, a.id) })) } else {
    // Kept as well: twenty seconds to make, and the same ground for before and after, for escapes are played while it is made.
    const at = join(cache, `zoo-${seed}.bin`)
    if (!existsSync(at)) writeFileSync(at, serialize(playRunning(seed, seed % 2 ? 'careful' : 'optimiser', { days: 6 + (seed % 6), leaves: true, coasters: 'good' }).run.park))
    const park = deserialize(readFileSync(at)) as FbPark
    all(`zoo ${seed}`, park, park.pens.map((p) => p.id).filter((pen) => leadsOut(park, pen)), () => ({}))
  }
  return rows
}

// ---------------------------------------------------------------- the tables

const med = (xs: readonly number[], k = 0.5): number => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))]! : NaN }
const f1 = (n: number): string => (Number.isFinite(n) ? n.toFixed(1) : '-'), pc = (n: number, of: number): string => (of ? `${Math.round((100 * n) / of)} %` : '-'), sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)
function tables(rows: readonly Row[]): void {
  console.log(`${rows.length} escapes: ${NATURES.map((n) => `${n} ${rows.filter((r) => r.nature === n).length}`).join(', ')}; in rain ${rows.filter((r) => r.rain).length}, two at once ${rows.filter((r) => r.pair).length}, guards by the road ${rows.filter((r) => (r.road ?? 0) > 0).length}\n`)
  if (!short) console.log('| Guards | a number before the click | before, middle | right after | it took | before: off by, middle and nine of ten | after: the same | within 2 s: before | after |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const [says, three] of [['who only clicks', (r: Row) => r.alone], ['who clears as well', (r: Row) => [r.before, r.after, r.took] as const]] as const) for (const n of NATURES) {
    const of = rows.filter((r) => r.nature === n).map(three).filter((x) => Number.isFinite(x[2])), b = of.map((x) => Math.abs(x[0] - x[2])), a = of.map((x) => Math.abs(x[1] - x[2]))
    if (of.length) console.log(`| ${says}, ${n}, ${of.length} reached | ${pc(of.filter((x) => Number.isFinite(x[0])).length, of.length)} | ${f1(med(of.map((x) => x[0])))} | ${f1(med(of.map((x) => x[1])))} | ${f1(med(of.map((x) => x[2])))} | ${f1(med(b))}, ${f1(med(b, 0.9))} | ${f1(med(a))}, ${f1(med(a, 0.9))} | ${pc(b.filter((x) => x <= 2).length, of.length)} | ${pc(a.filter((x) => x <= 2).length, of.length)} |`)
  }
  if (!short) {
    console.log('\n| A number grew by more than 2 s | times | an escape | the most | by his order | it turned, or they did | crept up | the screen says why |\n| --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const w of ['reach', 'stops', 'attacks'] as const) { const g = rows.flatMap((r) => r.grew.filter((x) => x.what === w)), why = (y: string): number => g.filter((x) => x.why === y).length; console.log(`| ${{ reach: 'Guards in', stops: 'Asleep in', attacks: 'Attacks in' }[w]} | ${g.length} | ${(g.length / rows.length).toFixed(2)} | ${f1(Math.max(0, ...g.map((x) => x.by)))} | ${why('his order')} | ${why('it turned, or they did')} | ${why('crept up')} | ${g.filter((x) => x.told).length} |`) }
    const slept = rows.filter((r) => Number.isFinite(r.slept) && Number.isFinite(r.sleptSaid)).map((r) => Math.abs(r.slept - r.sleptSaid))
    console.log(`\n"Asleep in" as it was first said against when it slept: off by ${f1(med(slept))} in the middle, ${f1(med(slept, 0.9))} in nine of ten (${slept.length}).\n`)
  }
  console.log('| CLEAR, the newcomer | presses | an escape: middle, most | in danger at a press | out of it 6 s later | went toward it | died who were called | nobody in danger |\n| --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const n of ['hunter', 'tyrant', 'grazer'] as const) { const of = rows.filter((r) => r.nature === n && !r.pair), p = of.flatMap((r) => r.presses), d = sum(p.map((x) => x.danger)); if (p.length) console.log(`| ${n} (${of.length}) | ${p.length} | ${med(of.map((r) => r.presses.length))}, ${Math.max(0, ...of.map((r) => r.presses.length))} | ${f1(d / p.length)} | ${pc(sum(p.map((x) => x.out)), d)} | ${pc(sum(p.map((x) => x.nearer)), d)} | ${sum(of.map((r) => r.calledDied))} | ${p.filter((x) => x.danger === 0).length} |`) }
  const hunted = rows.filter((r) => r.nature === 'hunter' && !r.pair).map((r) => r.stopped)
  console.log(`\nA hunter is stopped, by the newcomer, after ${f1(med(hunted))} s in the middle, ${f1(med(hunted, 0.9))} in nine of ten; never ${hunted.filter((x) => x >= 180).length} of ${hunted.length}.`)
  console.log(`\n| Dead an escape (all) | ${HANDS.join(' | ')} |\n| --- | ${HANDS.map(() => '---').join(' | ')} |`)
  for (const n of [...NATURES, 'two at once'] as const) { const of = rows.filter((r) => (n === 'two at once' ? r.pair : r.nature === n && !r.pair)); if (of.length) console.log(`| ${n} (${of.length}) | ${HANDS.map((h) => `${(sum(of.map((r) => r.killed[h])) / of.length).toFixed(2)} (${sum(of.map((r) => r.killed[h]))})`).join(' | ')} |`) }
  console.log(`| all (${rows.length}) | ${HANDS.map((h) => `${(sum(rows.map((r) => r.killed[h])) / rows.length).toFixed(2)} (${sum(rows.map((r) => r.killed[h]))})`).join(' | ')} |`)
  console.log(`| animals lost, dead or gone | ${HANDS.map((h) => sum(rows.map((r) => r.lost[h]))).join(' | ')} |`)
}

const [cache = ''] = args.filter((a) => !a.startsWith('--')), one = flag('one', '')
if (one) for (const job of one.split(',')) { const [game, seed] = job.split(':') as [string, string]; console.log(JSON.stringify([job, ofGame(cache, game, Number(seed))], (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? null : v))) } else {
  // Each process plays its share of the games, one after another: to start one for each took as long as the playing.
  const jobs = [...range(flag('isles', '1-24')).filter((s) => existsSync(join(cache, `${s}.json`))).map((s) => `isle:${s}`), ...range(flag('zoos', '1-12')).map((s) => `zoo:${s}`)], at = Number(flag('at', '7')), got = new Map<string, Row[]>()
  await Promise.all(Array.from({ length: Math.min(at, jobs.length) }, (_, k) => new Promise<void>((done) => {
    const p = spawn(process.execPath, [import.meta.filename, cache, `--one=${jobs.filter((_, i) => i % at === k).join()}`, `--every=${flag('every', '2')}`, ...sets, ...(short ? ['--clear'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('close', (code) => { if (code) console.log(`${k}: exit ${code}`); for (const line of text.split('\n').filter((x) => x.startsWith('["'))) { const [job, rows] = JSON.parse(line, (key, v) => (v === null && key !== 'road' ? NaN : v)) as [string, Row[]]; got.set(job, rows) } done() })
  })))
  const rows = jobs.flatMap((j) => got.get(j) ?? [])
  if (got.size < jobs.length) console.log(`only ${got.size} of ${jobs.length} games were played`)
  tables(rows)
  if (args.includes('--each')) for (const r of rows) console.log(`${r.name} ${r.nature}${r.rain ? ' rain' : ''}${r.pair ? ' two' : ''} road ${r.road}: before ${f1(r.before)} after ${f1(r.after)} took ${f1(r.took)}; grew ${r.grew.map((g) => `${g.what}+${f1(g.by)} ${g.why}`).join(', ')}; presses ${r.presses.map((p) => `${p.danger}/${p.out}/${p.died}`).join(' ')}; dead ${HANDS.map((h) => r.killed[h]).join('/')}`)
}
