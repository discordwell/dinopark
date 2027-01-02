/**
 * What a choice on the control screen is worth, by the rules alone: sixty escapes, each played on by the same few hands, by the best orders a search finds, and by the best that do without one kind of order.
 *
 *   node tools/play/worth.ts parks DIR [--part=1/4]                 the parks they happen in: zoos and islands of scripted builders, kept in the middle of each month
 *   node tools/play/worth.ts make DIR [--part=1/4]                  the sixty (`PLAN`): a zoo or an island of a scripted builder as it stood, and who gets out in it. Every kind of animal; a third in a storm; a third with no station more
 *                                                                  than stood there, a third with one as near to the gate as there is ground for, a third with one as far off
 *   node tools/play/worth.ts play DIR [--part=1/4] [--runs=45,80,130] [--tries=400] [--brief]      (brief: not the best without each kind of order) every hand on each of them, for each HUNT.runsM; into DIR/<n>.<runs>.json, and what is there already stays
 *   node tools/play/worth.ts hands DIR [--part=1/4] [--beginner=1.2,4,1.5]   the scripted hands again, on what has been played already, the searches as they were
 *   node tools/play/worth.ts late DIR [--part=1/4] [--tries=150]    the best for one who gives no order in the first 10 or 20 seconds, with lethal and without: DIR/<n>.late.json
 *   node tools/play/worth.ts decides DIR [--part=1/4]               how much of an escape there is something to decide in: DIR/<n>.decides.json
 *   node tools/play/worth.ts storm DIR [--part=1/4]                 each of the sixty as a storm's: what it comes to with the zone closed for it, and open to guests with each of four hands: DIR/<n>.storm.json
 *   ... --set=CLEAR.every=20,HUNT.turns=0.4                         any of these under other numbers than the game's (data/control.ts)
 *   node tools/play/worth.ts looks DIR                              whether it looks lost: of each, the first red number with the guards' beside it, before anything is ordered, and what the best makes of it
 *   node tools/play/worth.ts table DIR                              the tables
 *
 * "Best" is by this order: fewest guests dead, then fewest animals dead or gone, fewest men hurt, least money, soonest over (`score`). The search changes, adds and drops orders of the best it has (so many `tries`), from all the
 * scripted hands on; it finds good orders and proves of none that there is no better, so "lost whatever he does" is "no orders were found".
 * Guests and money afterwards: the kept game is played on for two months with nobody building, once as if nothing had got out, and once for each different end.
 * The beginner is what strangers did on the page (`BEGINNER`); who looks before CLEAR sends guards as he does, and presses only where fewer die for it (`isWorth`).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { areaAct } from '../../src/core/areas/acts.ts'
import { escapeOver, isOut, roadFor } from '../../src/core/areas/escapes.ts'
import { fieldOf } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { tickIsle, walkOf, type IsleRun } from '../../src/core/areas/run.ts'
import { areaOf, withArea } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { copyOf, ifSent, trackOf } from '../../src/core/control/ahead.ts'
import { leadsOut } from '../../src/core/control/cases.ts'
import { clearsFirst } from '../../src/core/control/clearing.ts'
import { commander } from '../../src/core/control/commanders.ts'
import { giveOrder, startEscape, stepEscape, takes } from '../../src/core/control/escape.ts'
import { dangerOf } from '../../src/core/control/forecast.ts'
import { far, gateOf, squareAt, type Spot } from '../../src/core/control/ground.ts'
import { resultOf, type EscapeResult } from '../../src/core/control/result.ts'
import { about, armed, loose, type Case, type Escape, type Order } from '../../src/core/control/state.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import * as NUMBERS from '../../src/core/data/control.ts'
import { STORM } from '../../src/core/data/storm.ts'
import { goesAt, type Storm } from '../../src/core/running/storm.ts'
import { CELL_WORLD_METRES } from '../../src/core/data/scale.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { N, TURNS, animalPriceM, buildingsOf, doorOf, penById, xOf, yOf, type FbPark, type Turn } from '../../src/core/frontback/park.ts'
import { cellMiddle } from '../../src/core/control/ground.ts'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { keepZoo, openZoo, type ZooKept } from '../../src/core/keep/zooKeep.ts'
import { createRng, type Rng } from '../../src/core/rng.ts'
import { breakOut, endEscape } from '../../src/core/running/escapes.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { setPark } from '../../src/core/running/rounds.ts'
import { cashOf, type Run } from '../../src/core/running/state.ts'
import { tickRun } from '../../src/core/running/step.ts'
import { breakOf } from '../../src/core/running/unrest.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { nextFor } from '../../src/core/view/controlCard.ts'
import { flag } from './newcomerHelper.ts'

const { HUNT, WILD, ticks } = NUMBERS
for (const one of flag('set', '').split(',').filter(Boolean)) {
  const [, of, name, n] = /^(\w+)\.(\w+)=([\d.]+)$/.exec(one) ?? [], it = (NUMBERS as unknown as Record<string, Record<string, unknown>>)[of ?? '']
  if (!it || typeof it[name!] !== 'number') throw new Error(`no such number: ${one}`)
  it[name!] = Number(n)
}
const [mode, dir] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string]
const [part, parts] = flag('part', '1/1').split('/').map(Number) as [number, number]
const ESCAPES = 60
const mine = (): number[] => Array.from({ length: ESCAPES }, (_, i) => i).filter((i) => i % parts === part - 1)

// ---------------------------------------------------------------- the sixty

type Where = 'zoo' | 'isle'
type Station = 'none' | 'near' | 'far'
const many = (of: Readonly<Partial<Record<SpeciesId, number>>>): SpeciesId[] => {
  // By turns, so that no kind has all its storms or stations together.
  const left = new Map(Object.entries(of) as [SpeciesId, number][]), all: SpeciesId[] = []
  while ([...left.values()].some((n) => n > 0)) for (const [s, n] of left) if (n > 0) { all.push(s); left.set(s, n - 1) }
  return all
}
const PLAN: readonly { readonly where: Where; readonly species: SpeciesId; readonly rain: boolean; readonly station: Station; readonly two: boolean; /** The how manyeth of its kind there: each has an island or a zoo of its own, as far as they go round. */ readonly nth: number }[] = ([
  // No scripted zoo has a tyrannosaur or a diplodocus, and a station cannot be built in one: there the lab's guards come, and nobody else.
  ['zoo', many({ velociraptor: 5, dilophosaurus: 4, triceratops: 4, stegosaurus: 3, gallimimus: 2 })],
  ['isle', many({ velociraptor: 9, dilophosaurus: 8, tyrannosaurus: 8, gallimimus: 6, triceratops: 4, diplodocus: 4, stegosaurus: 3 })],
] as const).flatMap(([where, all]) => all.map((species, i) => ({ where, species, i }))).map(({ where, species, i }, n, list) => {
  const hunts = WILD[species].nature === 'hunter' || WILD[species].nature === 'tyrant', nth = list.slice(0, n).filter((x) => x.where === where && x.species === species).length
  // Weather and station go round apart from each other and from the kinds; of what hunts every third has another with it, as in two of five escapes of a scripted island.
  return { where, species, rain: (i + Math.floor(i / 3)) % 3 === 1, station: where === 'zoo' ? 'none' as const : (['none', 'near', 'far'] as const)[i % 3]!, two: hunts && nth % 3 === 1, nth }
})

interface Kept { readonly n: number; readonly where: Where; readonly seed: number; readonly month: number; readonly area?: HeartId; readonly case: Case; readonly who: readonly SpeciesId[]; readonly station: Station; /** Metres in a line from the gate to the nearest station, or null. */ readonly stationM: number | null; readonly game: string }
const nameOf = (n: number): string => String(n + 1).padStart(2, '0')
const keptAt = (n: number): Kept => JSON.parse(gunzipSync(readFileSync(join(dir, `${nameOf(n)}.case.json.gz`))).toString()) as Kept

class Enough extends Error {}
const until = (play: (stop: () => never) => void): void => { try { play(() => { throw new Enough() }) } catch (e) { if (!(e instanceof Enough)) throw e } }

/** The parks: so many zoos by each of three builders in turn, from their fifth month on, and so many islands from their seventh. In the middle of a month there are people in every zone. */
const ZOOS = 24, ISLES = 12, MIDDLE = 0.4
const BUILDERS: readonly Builder[] = ['follower', 'optimiser', 'careful']
const parkFile = (where: Where, seed: number, month: number): string => join(dir, `park-${where}-${String(seed).padStart(2, '0')}-${String(month).padStart(2, '0')}.json.gz`)
function parksOf(where: Where, seed: number): void {
  const [from, to] = where === 'zoo' ? [5, 14] : [7, 15], keep = (month: number, text: string): void => writeFileSync(parkFile(where, seed, month), gzipSync(text))
  if (existsSync(join(dir, `park-${where}-${String(seed).padStart(2, '0')}.done`))) return
  let next = from
  const due = (tick: number): boolean => next <= to && tick >= (next - 1 + MIDDLE) * MONTH_TICKS
  if (where === 'zoo') until((stop) => playRunning(seed, BUILDERS[seed % 3]!, { days: to + 1, leaves: true, onTick(r) { if (next > to) stop(); if (due(r.tick) && r.parties.length > 0 && !r.escape) keep(next++, JSON.stringify(keepZoo({ run: r, entries: null }))) } }))
  else until((stop) => playIsle(seed, landingZoo(seed), 'squares', to, { desk: 'first-timer', keepers: 'back', onTick(r) { if (next > to) stop(); if (due(r.tick) && !r.escape) keep(next++, encodeIsle({ run: r }, 1)) } }))
  writeFileSync(join(dir, `park-${where}-${String(seed).padStart(2, '0')}.done`), '')
  console.log(`${where} ${seed}: months ${from} to ${next - 1}`)
}
const parkFiles = (where: Where): { readonly file: string; readonly seed: number; readonly month: number }[] => readdirSync(dir).sort().flatMap((f) => { const m = new RegExp(`^park-${where}-(\\d\\d)-(\\d\\d)\\.json`).exec(f); return m ? [{ file: join(dir, f), seed: Number(m[1]), month: Number(m[2]) }] : [] })

/** One station more, as near to a place as there is ground for it, or as far off: the first that can be built, tried in that order. */
function withStation<T>(how: 'near' | 'far', from: Spot, builds: (corner: number, turn: Turn) => T | null): T | null {
  const middle = (corner: number): Spot => ({ x: (xOf(corner) + 1) * CELL_WORLD_METRES, y: (yOf(corner) + 1) * CELL_WORLD_METRES })
  const all = Array.from({ length: N }, (_, corner) => ({ corner, d: far(middle(corner), from) })).sort((p, q) => (how === 'near' ? p.d - q.d : q.d - p.d))
  for (const { corner } of all) for (const turn of TURNS) { const built = builds(corner, turn); if (built) return built }
  return null
}
/** Who goes with it: the nearest other that hunts, else anybody near by. */
function beside(park: FbPark, pen: number, may: (pen: number) => boolean): number | null {
  const at = gateOf(park, pen).out, near = park.pens.filter((p) => p.id !== pen && may(p.id)).map((p) => ({ p, d: far(gateOf(park, p.id).out, at) })).filter((x) => x.d < 330).sort((a, b) => a.d - b.d)
  return (near.find(({ p }) => WILD[p.species].nature === 'hunter') ?? near[0])?.p.id ?? null
}
const stationM = (field: FbPark, pen: number): number | null => { const all = buildingsOf(field, 'station').map((b) => far(cellMiddle(doorOf(b)), gateOf(field, pen).out)); return all.length ? Math.round(Math.min(...all)) : null }

function make(n: number): void {
  const want = PLAN[n]!, files = parkFiles(want.where), seeds = [...new Set(files.map((f) => f.seed))], turns = createRng(n).fork('park')
  const from = (seed: number): number => (seeds.indexOf(seed) - want.nth * 5 + 10 * seeds.length) % seeds.length
  for (const { file, seed, month } of files.map((f) => ({ f, at: from(f.seed) + turns.next() })).sort((a, b) => Math.floor(a.at) - Math.floor(b.at) || a.at - b.at).map((x) => x.f)) {
    const text = gunzipSync(readFileSync(file)).toString(), caseSeed = createRng(seed).fork(`worth:${n}`).int(2147483648)
    if (!text.includes(`"${want.species}"`)) continue
    if (want.where === 'zoo') {
      const r = openZoo(JSON.parse(text) as ZooKept)!.run, pens = r.park.pens.filter((p) => p.species === want.species && leadsOut(r.park, p.id))
      if (!pens.length) continue
      const pen = pens[caseSeed % pens.length]!.id, other = want.two ? beside(r.park, pen, (id) => leadsOut(r.park, id)) : null
      if (want.two && other === null) continue
      if (want.station !== 'none') {
        const park = withStation<FbPark>(want.station, gateOf(r.park, pen).out, (corner, turn) => { const out = act({ ...r.park, cashM: 500 }, { type: 'building', kind: 'station', corner, turn }); return out.ok ? out.park : null })
        if (!park) continue
        setPark(r, { ...park, cashM: r.park.cashM })
      }
      const c = breakOf(r.park, other === null ? [pen] : [pen, other], caseSeed, want.rain)
      return writes({ n, where: 'zoo', seed, month, case: c, who: c.pens.map((id) => penById(r.park, id)!.species), station: want.station, stationM: stationM(r.park, pen), game: JSON.stringify(keepZoo({ run: r, entries: null })) })
    }
    const r = openIsle(text)!.run, at = r.isle.areas.flatMap((a) => { const mine = a.site.pens.filter((p) => p.species === want.species); if (!mine.length) return []; const field = fieldOf(a); return mine.filter((p) => leadsOut(field, p.id)).map((p) => ({ area: a.id, pen: p.id })) })
    if (!at.length) continue
    const { area, pen } = at[caseSeed % at.length]!, field = (): FbPark => fieldOf(areaOf(r.isle, area)!), other = want.two ? beside(areaOf(r.isle, area)!.site, pen, (id) => leadsOut(field(), id)) : null
    if (want.two && other === null) continue
    if (want.station !== 'none') {
      const rich = { ...r.isle, cashM: 500 }, found = withStation<IsleRun['isle']>(want.station, gateOf(field(), pen).out, (corner, turn) => { const out = areaAct(rich, { do: 'site', area, action: { type: 'building', kind: 'station', corner, turn } }, r.tick); return out.ok ? out.isle : null })
      if (!found) continue
      r.isle = withArea({ ...found, cashM: r.isle.cashM }, areaOf(found, area)!)
    }
    const pens = other === null ? [pen] : [pen, other], site = areaOf(r.isle, area)!.site, c: Case = { ...breakOf(site, pens, caseSeed, want.rain), ...roadFor(r.isle, area, pen) }
    return writes({ n, where: 'isle', seed, month, area, case: c, who: pens.map((id) => penById(site, id)!.species), station: want.station, stationM: stationM(field(), pen), game: encodeIsle({ run: r }, 1) })
  }
  console.log(`${nameOf(n)}: no park has ${JSON.stringify(want)}`)
}
function writes(k: Kept): void {
  writeFileSync(join(dir, `${nameOf(k.n)}.case.json.gz`), gzipSync(JSON.stringify(k)))
  const park = fieldIn(k), e = startEscape(park, k.case), b = e.beasts[0]!, soon = Math.min(...e.units.filter((u) => u.kind === 'team').map((u) => ifSent(e, u, b)))
  console.log(`${nameOf(k.n)} ${k.where} ${k.seed}, month ${k.month}${k.area ? `, ${k.area}` : ''}: ${k.who.join(' + ')}${k.case.rain ? ' in a storm' : ''}; station ${k.station}${k.stationM === null ? '' : ` ${k.stationM} m`}, ${e.units.length - 1} teams, guards in ${Number.isFinite(soon) ? soon.toFixed(0) : 'never'} s, ${e.gates.length} gates`)
}
type Game = { readonly zoo: Run } | { readonly isle: IsleRun }
function gameOf(k: Kept): Game {
  if (k.where === 'zoo') { const z = openZoo(JSON.parse(k.game) as ZooKept); if (!z) throw new Error(`${k.n}: no zoo`); return { zoo: z.run } }
  const i = openIsle(k.game)
  if (!i) throw new Error(`${k.n}: no island`)
  return { isle: i.run }
}
const fieldIn = (k: Kept): FbPark => { const g = gameOf(k); return 'zoo' in g ? g.zoo.park : fieldOf(areaOf(g.isle.isle, k.area!)!) }

// ---------------------------------------------------------------- hands

/** What is done, and from which tick on it is tried; for CLEAR whom it is for is settled then, as the button does. */
type Do = { readonly at: number } & ({ readonly do: 'order'; readonly order: Order } | { readonly do: 'clear'; /** As a hand presses that looks before it does (`isWorth`). */ readonly looks?: true } | { readonly do: 'click' })
interface Played { readonly result: EscapeResult; readonly orders: number; readonly score: number; /** The tick each thing was done at, or -1: it could not be. */ readonly done: readonly number[] }
/** A CLEAR that is pressed while nobody can be sent away waits so long. */
const WAITS = ticks(30)
/** Ticks from one look at the button to the next, of a hand that looks. */
const LOOKS_EVERY = 5

const lost = (r: EscapeResult): number => r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').length
export const score = (r: EscapeResult): number => r.killed * 1e8 + lost(r) * 1e7 + r.menHurt * 1e6 + Math.round(r.billM * 100) * 1e3 + r.seconds
/** Whom a click on the animal sends: who can fire at it soonest and is not after it already (controlScreen.ts `soonest`). */
function soonest(e: Escape, b: Escape['beasts'][number]): number | null {
  const free = e.units.filter((u) => u.kind === 'team' && armed(u) && (u.comesAt <= e.tick || u.comesAt > 0)), fresh = free.filter((u) => !(u.aim && 'beast' in u.aim && u.aim.beast === b.id))
  return (fresh.length ? fresh : free).map((u) => ({ id: u.id, s: ifSent(e, u, b) })).sort((p, q) => p.s - q.s || p.id - q.id)[0]?.id ?? null
}
/** Whether who looks presses CLEAR now: where fewer die for it, by the escape played to its end with no order more. */
function isWorth(e: Escape, at: Spot): boolean {
  const dead = (press: boolean): number => { const on = copyOf(e); if (press) giveOrder(on, { kind: 'clear', at }); while (!on.over) stepEscape(on); return on.killed - e.killed }, none = dead(false)
  return none > 0 && dead(true) < none
}
/** Played with these; given up once it cannot be better than `bound`. */
function plays(park: FbPark, c: Case, all: readonly Do[], bound = Infinity): Played | null {
  const e = startEscape(park, c), left = all.map((d, i) => ({ d, i })).sort((p, q) => p.d.at - q.d.at), done = all.map(() => -1)
  let next = 0
  const waits: number[] = []
  while (!e.over) {
    while (next < left.length && left[next]!.d.at <= e.tick) {
      const { d, i } = left[next++]!
      if (d.do === 'clear') waits.push(i)
      else if (d.do === 'click') { const b = nextFor(e), u = b && soonest(e, b); if (b && u !== null && giveOrder(e, { kind: 'send', unit: u, aim: { beast: b.id } })) done[i] = e.tick }
      else if (giveOrder(e, d.order)) done[i] = e.tick
    }
    let worth: boolean | undefined
    for (const i of [...waits]) {
      const d = all[i]!
      if (e.tick - d.at > WAITS) { waits.splice(waits.indexOf(i), 1); continue }
      const to = e.tick >= e.callsAt ? clearsFirst(e) : null
      if (!to || (d.do === 'clear' && d.looks && (e.tick % LOOKS_EVERY !== 0 || !(worth ??= isWorth(e, to.at))))) continue
      if (giveOrder(e, { kind: 'clear', at: to.at })) { done[i] = e.tick; waits.splice(waits.indexOf(i), 1) }
    }
    stepEscape(e)
    if (e.killed * 1e8 > bound) return null
  }
  const result = resultOf(e)
  return { result, orders: e.orders.length, score: score(result), done }
}

const click = (at: number): Do => ({ at, do: 'click' }), clear = (at: number): Do => ({ at, do: 'clear' }), order = (at: number, o: Order): Do => ({ at, do: 'order', order: o })
/** The first gate it comes by, with nobody to hinder it, that can be shut before it is there. */
function gateFirst(park: FbPark, c: Case, at: number): number | null {
  const e = startEscape(park, c), b = e.beasts[0]!, track = trackOf(e, b)
  for (const [t, { at: p }] of track.entries()) { if (t < at + ticks(3)) continue; const g = e.gates.findIndex((x) => x.line.includes(squareAt(p))); if (g >= 0) return g }
  return null
}
/** What nine strangers did on the page, in the middle (2027-01-02, newcomerDay.ts `escapes`): guards at the animal 1.2 s after the screen was up, at no plant-eater; where there are two animals and two teams the other team at 4 s; CLEAR at 1.5 s, and again each time it was lit. Time stood still for them while they read: `reads` is the same by one who takes 8 s to read first. */
const BEGINNER = flag('beginner', '1.2,4,1.5').split(',').map(Number) as [number, number, number], READS = ticks(8)
const LATER = ticks(10)
const HANDS = ['nobody', 'click', 'click, CLEAR', 'lethal', 'gate', 'click late', 'click, CLEAR late', 'lethal late', 'beginner', 'beginner, reads 8 s first', 'CLEAR whenever lit', 'click, CLEAR whenever lit', 'looks before CLEAR', 'looks before CLEAR, reads 8 s first', 'by the numbers'] as const
type Hand = (typeof HANDS)[number]
function stranger(park: FbPark, c: Case, late: number, looks = false): readonly Do[] {
  const e = startEscape(park, c), [first, second, clears] = BEGINNER.map((s) => ticks(s) + late) as [number, number, number], calm = e.beasts.every((b) => b.wild.nature === 'grazer')
  return [...(calm ? [] : [click(first)]), ...(e.beasts.length > 1 && e.units.filter((u) => u.kind === 'team').length > 1 ? [click(second)] : []), ...Array.from({ length: 29 }, (_, i): Do => ({ at: clears + i * 60, do: 'clear', ...(looks ? { looks: true as const } : {}) }))]
}
function handOf(name: Hand, park: FbPark, c: Case): readonly Do[] | null {
  const lethal = (at: number): Do[] => [order(at, { kind: 'arms', arms: 'lethal' }), click(at)]
  // The button is pressed each time it is lit: one press after the other waits for that.
  const whenever = Array.from({ length: 29 }, (_, i) => clear(i * 60))
  switch (name) {
    case 'nobody': return []
    case 'click': return [click(0)]
    case 'click, CLEAR': return [click(0), clear(0)]
    case 'lethal': return lethal(0)
    case 'gate': { const gate = gateFirst(park, c, 0); return gate === null ? null : [order(0, { kind: 'gate', gate, shut: true }), click(0)] }
    case 'CLEAR whenever lit': return whenever
    case 'click, CLEAR whenever lit': return [click(0), ...whenever]
    case 'by the numbers': return scripted(park, c, {})
    case 'click late': return [click(LATER)]
    case 'click, CLEAR late': return [click(LATER), clear(LATER)]
    case 'lethal late': return lethal(LATER)
    case 'beginner': return stranger(park, c, 0)
    case 'beginner, reads 8 s first': return stranger(park, c, READS)
    case 'looks before CLEAR': return stranger(park, c, 0, true)
    case 'looks before CLEAR, reads 8 s first': return stranger(park, c, READS, true)
  }
}

// ---------------------------------------------------------------- the search

/** Which orders may be used: each kind of choice can be taken away, to see what it is worth. */
type Without = 'nothing' | 'CLEAR' | 'gates' | 'lethal' | 'stun' | 'places' | 'a second team'
const WITHOUT: readonly Without[] = ['nothing', 'CLEAR', 'gates', 'lethal', 'stun', 'places', 'a second team']
const SPAN = ticks(70)
interface Field { readonly units: readonly number[]; readonly beasts: readonly number[]; readonly gates: number; readonly spots: readonly Spot[] }
function fieldFor(park: FbPark, c: Case): Field {
  const e = startEscape(park, c), spots: Spot[] = [e.crowd, e.exit, ...e.gates.map((g) => cellMiddle(g.line[0]!))]
  for (const b of e.beasts) { const t = trackOf(e, b); for (let i = 20; i < t.length; i += 40) spots.push(t[i]!.at) }
  return { units: e.units.filter((u) => u.kind === 'team').map((u) => u.id), beasts: e.beasts.map((b) => b.id), gates: e.gates.length, spots }
}
const may = (d: Do, w: Without): boolean => d.do !== 'order' ? !(d.do === 'clear' && w === 'CLEAR') : d.order.kind === 'gate' ? w !== 'gates' : d.order.kind === 'clear' ? w !== 'CLEAR' : d.order.kind === 'arms' ? (d.order.arms === 'lethal' ? w !== 'lethal' : w !== 'stun') : !('spot' in d.order.aim && w === 'places')
function fits(all: readonly Do[], w: Without, f: Field): Do[] {
  const of = all.filter((d) => may(d, w))
  if (w === 'stun') return [order(0, { kind: 'arms', arms: 'lethal' }), ...of.filter((d) => !(d.do === 'order' && d.order.kind === 'arms'))]
  if (w !== 'a second team') return of
  const one = of.find((d) => d.do === 'order' && d.order.kind === 'send'), id = one && one.do === 'order' && one.order.kind === 'send' ? one.order.unit : f.units[0]!
  return of.filter((d) => d.do !== 'click' && !(d.do === 'order' && d.order.kind === 'send' && d.order.unit !== id))
}
function changed(all: readonly Do[], rng: Rng, f: Field): Do[] {
  const pick = <T>(xs: readonly T[]): T => xs[rng.int(xs.length)]!, at = (): number => Math.floor(rng.next() ** 1.7 * SPAN), out = [...all], roll = rng.next()
  if (out.length && roll < 0.35) { const i = rng.int(out.length), d = out[i]!; out[i] = { ...d, at: Math.max(0, d.at + Math.round((rng.next() - 0.5) * (rng.next() < 0.5 ? 12 : 120))) }; return out }
  if (out.length > 1 && roll < 0.5) { out.splice(rng.int(out.length), 1); return out }
  const kind = rng.next()
  if (kind < 0.25) out.push(clear(at()))
  else if (kind < 0.6) out.push(order(at(), { kind: 'send', unit: pick(f.units), aim: rng.next() < 0.6 ? { beast: pick(f.beasts) } : { spot: pick(f.spots) } }))
  else if (kind < 0.8) out.push(order(at(), { kind: 'arms', arms: rng.next() < 0.6 ? 'lethal' : 'stun', ...(rng.next() < 0.5 ? { unit: pick(f.units) } : {}) }))
  else if (f.gates > 0) out.push(order(at(), { kind: 'gate', gate: rng.int(f.gates), shut: rng.next() < 0.8 }))
  else out.push(clear(at()))
  return out
}
interface Best { readonly all: readonly Do[]; readonly played: Played; readonly tried: number }
/** Nothing better is thought of: nobody dead, every animal alive and in the park, no man hurt, the least that is ever paid. */
const clean = (p: Played): boolean => p.score < 1e6 && p.result.billM <= 0.15
function best(park: FbPark, c: Case, w: Without, from: readonly (readonly Do[])[], tries: number, seed: number, soonest = 0): Best {
  const rng = createRng(seed).fork(`best:${w}`), f = fieldFor(park, c)
  let top: Best | null = null, tried = 0
  const pool: Best[] = []
  const look = (all: readonly Do[]): void => {
    tried++
    const played = plays(park, c, all, top ? top.played.score + 1e8 : Infinity)
    if (!played) return
    const it = { all, played, tried }
    pool.push(it)
    pool.sort((p, q) => p.played.score - q.played.score || p.all.length - q.all.length)
    pool.length = Math.min(pool.length, 6)
    top = pool[0]!
  }
  for (const all of from) look(fits(all, w, f))
  const base = tried
  while (tried < base + tries && !(tried > base + tries / 8 && clean(top!.played))) {
    let all = [...pool[Math.min(pool.length - 1, Math.floor(rng.next() ** 2 * pool.length))]!.all]
    for (let n = 1 + rng.int(3); n > 0; n--) all = changed(all, rng, f)
    look(fits(all, w, f).map((d) => (d.at < soonest ? { ...d, at: soonest } : d)))
  }
  // What it can do without is left out again: an order that changes nothing is none.
  let lean = top! as Best
  for (let i = lean.all.length - 1; i >= 0; i--) { const all = lean.all.filter((_, k) => k !== i), played = plays(park, c, fits(all, w, f), lean.played.score + 1e8); if (played && played.score <= lean.played.score + 30) lean = { all: fits(all, w, f), played, tried } }
  return lean
}
/** The orders of a scripted hand, to begin the search with. */
function scripted(park: FbPark, c: Case, bent: Parameters<typeof commander>[1], ahead = 0): readonly Do[] {
  const e = startEscape(park, c), hand = commander('good', bent)
  while (!e.over) { for (const o of hand(e)) giveOrder(e, o); stepEscape(e) }
  return e.orders.map(({ tick, order: o }) => order(Math.max(0, tick - ahead), o))
}

// ---------------------------------------------------------------- two months on

interface After { readonly guests: number; readonly cashM: number }
/** Guests and money two months after it: of the zoo those who came, of the island those on it, in the middle; `r` null: nothing had got out. */
function twoMonths(k: Kept, r: EscapeResult | null): After {
  const g = gameOf(k), TWO = 2 * MONTH_TICKS
  if ('zoo' in g) {
    const run = g.zoo
    let guests = 0, had = run.today.guests, day = run.today.day
    if (r) { breakOut(run, k.case); endEscape(run, r) }
    for (let i = 0; i < TWO; i++) { tickRun(run); if (run.today.day !== day) { day = run.today.day; had = 0 } guests += run.today.guests - had; had = run.today.guests }
    return { guests, cashM: cashOf(run) }
  }
  const run = g.isle
  let guests = 0
  if (r) { if (!isOut(run, k.area!, k.case) || !escapeOver(run, r)) throw new Error(`${k.n}: the island does not take its end`) }
  for (let i = 0; i < TWO; i++) { tickIsle(run); guests += run.isle.guests }
  return { guests: guests / TWO, cashM: run.isle.cashM }
}

/** The same with a storm over the zone in these two months, closed for it or not, and its animal out in it. Nothing else gets out meanwhile. `r` null: no storm. */
function stormMonths(k: Kept, r: EscapeResult | null, shut: boolean): After {
  const g = gameOf(k), TWO = 2 * MONTH_TICKS, from = 'zoo' in g ? g.zoo.tick : g.isle.tick, on = from + Math.round(STORM.told * MONTH_TICKS), pen = k.case.pens[0]!
  const storm: Storm = { ...(k.area ? { area: k.area } : {}), pen, on, told: from, ...(shut ? { shut: true as const } : {}) }, over = on + Math.round(STORM.lasts * MONTH_TICKS), c: Case = { ...k.case, rain: true, ...(shut ? { empty: true as const } : {}) }
  const storms = (tick: number) => (r && tick < over ? { n: 1, since: 0, now: storm } : { n: 1, since: tick })
  let guests = 0
  if ('zoo' in g) {
    const run = g.zoo
    let had = run.today.guests, day = run.today.day
    for (let i = 0; i < TWO; i++) {
      run.storms = storms(run.tick); run.unrest = new Map()
      if (r && run.tick === goesAt(storm)) { breakOut(run, c); endEscape(run, r) }
      tickRun(run)
      if (run.today.day !== day) { day = run.today.day; had = 0 }
      guests += run.today.guests - had; had = run.today.guests
    }
    return { guests, cashM: cashOf(run) }
  }
  const run = g.isle
  for (let i = 0; i < TWO; i++) {
    run.isle = { ...run.isle, storms: storms(run.tick), unrest: [], big: null }
    if (r && run.tick === goesAt(storm)) { if (!isOut(run, k.area!, c) || !escapeOver(run, r)) throw new Error(`${k.n}: the island does not take its end`) }
    tickIsle(run)
    guests += run.isle.guests
  }
  return { guests: guests / TWO, cashM: run.isle.cashM }
}
interface Storms { readonly n: number; readonly rows: Readonly<Record<string, { readonly killed: number; readonly lost: number; readonly guests: number; readonly moneyM: number }>> }
const OPEN = ['nobody', 'click', 'beginner', 'click, CLEAR whenever lit'] as const
function asStorm(n: number): void {
  const k = keptAt(n), park = fieldIn(k), none = stormMonths(k, null, false), c: Case = { ...k.case, rain: true }
  const row = (r: EscapeResult, shut: boolean) => { const then = stormMonths(k, r, shut); return { killed: r.killed, lost: lost(r), guests: none.guests ? (none.guests - then.guests) / none.guests : 0, moneyM: then.cashM - none.cashM - r.animals.reduce((m, a) => m + (a.fate === 'dead' || a.fate === 'gone' ? animalPriceM(park, a.species!) : 0), 0) } }
  const rows = { closed: row(plays(park, { ...c, empty: true }, [])!.result, true), ...Object.fromEntries(OPEN.map((h) => [h, row(plays(park, c, handOf(h, park, c)!)!.result, false)])) }
  writeFileSync(join(dir, `${nameOf(n)}.storm.json`), JSON.stringify({ n, rows } satisfies Storms))
  console.log(`${nameOf(n)}: ${Object.entries(rows).map(([h, r]) => `${h} ${r.killed} dead, $${r.moneyM.toFixed(1)}M`).join('; ')}`)
}

// ---------------------------------------------------------------- one of the sixty

interface Row { readonly killed: number; readonly faults: string; readonly menHurt: number; readonly fates: readonly string[]; readonly lost: number; readonly billM: number; readonly seconds: number; readonly orders: number; /** Share of two months' guests it costs, and $M of the purse after them, the animal bought again. */ readonly guests: number; readonly moneyM: number; readonly did?: readonly string[] }
interface Of { readonly n: number; readonly runs: number; readonly hands: Readonly<Partial<Record<Hand, Row>>>; readonly best: Row; readonly late: Row; readonly without: Readonly<Partial<Record<Without, Row>>> }
const says = (d: Do, e: Escape): string => `${(d.at / 10).toFixed(1)} s ${d.do !== 'order' ? d.do : d.order.kind === 'send' ? `team ${d.order.unit} ${'beast' in d.order.aim ? `at ${e.beasts[d.order.aim.beast]!.species}` : `to ${Math.round(d.order.aim.spot.x)},${Math.round(d.order.aim.spot.y)}`}` : d.order.kind === 'arms' ? `${d.order.arms}${d.order.unit === undefined ? '' : ` team ${d.order.unit}`}` : d.order.kind === 'gate' ? `gate ${d.order.gate} ${d.order.shut ? 'shut' : 'open'}` : 'clear'}`

/** One of the sixty at a distance, and what each end of it comes to after two months. */
function at(n: number, runs: number): { readonly park: FbPark; readonly c: Case; readonly e: Escape; row(p: Played, did?: readonly Do[]): Row } {
  ;(HUNT as { runsM: number }).runsM = runs
  const k = keptAt(n), park = fieldIn(k), c = k.case, e = startEscape(park, c), none = twoMonths(k, null), after = new Map<string, After>()
  return { park, c, e, row(p, did) {
    const { result: r } = p, key = JSON.stringify([r.killed, r.deaths?.map((d) => d.fault), r.menHurt, r.billM, r.rounds, r.animals.map((a) => [a.fate, a.led, a.killed, a.hurt])])
    let then = after.get(key)
    if (!then) after.set(key, (then = twoMonths(k, r)))
    const again = r.animals.reduce((m, a) => m + (a.fate === 'dead' || a.fate === 'gone' ? animalPriceM(park, a.species!) : 0), 0)
    return { killed: r.killed, faults: (r.deaths ?? []).map((d) => d.fault[0]).join(''), menHurt: r.menHurt, fates: r.animals.map((a) => a.fate), lost: lost(r), billM: r.billM, seconds: r.seconds, orders: p.orders, guests: none.guests ? (none.guests - then.guests) / none.guests : 0, moneyM: then.cashM - none.cashM - again, ...(did ? { did: did.map((d) => says(d, e)) } : {}) }
  } }
}
/** Where a search begins: the scripted hands, those who read the numbers, as soon as they may and a few seconds sooner, and everybody sent at once. */
function begins({ park, c, e }: ReturnType<typeof at>): (readonly Do[])[] {
  const teams = e.units.filter((u) => u.kind === 'team').map((u) => u.id), all = teams.map((u, i) => order(0, { kind: 'send', unit: u, aim: { beast: i % e.beasts.length } })), three = [clear(0), clear(60), clear(120)]
  // Of who looks before he presses it is what he did: to look again at each try made a search of a minute one of an hour.
  const did = (of: readonly Do[]): readonly Do[] => { if (!of.some((d) => d.do === 'clear' && d.looks)) return of; const { done } = plays(park, c, of)!; return of.flatMap((d, i) => (done[i]! < 0 ? [] : [d.do === 'clear' ? clear(done[i]!) : d])) }
  return [...HANDS.flatMap((h) => { const of = handOf(h, park, c); return of ? [did(of)] : [] }), ...([{}, { arms: 'lethal' }, { arms: 'stun' }, { gates: false }, { clears: false }] as const).flatMap((bent) => [scripted(park, c, bent), scripted(park, c, bent, 30)]), [order(0, { kind: 'arms', arms: 'lethal' }), ...all, ...three], [...all, ...three]]
}
const handsOf = (o: ReturnType<typeof at>): Of['hands'] => Object.fromEntries(HANDS.flatMap((h) => { const all = handOf(h, o.park, o.c); return all ? [[h, o.row(plays(o.park, o.c, all)!)]] : [] }))

function play(n: number, runs: number, tries: number): void {
  const file = join(dir, `${nameOf(n)}.${runs}.json`)
  if (existsSync(file)) return
  const o = at(n, runs), { park, c } = o, hands = handsOf(o), from = begins(o), top = best(park, c, 'nothing', from, tries, n), late = plays(park, c, top.all.map((d) => ({ ...d, at: d.at + LATER })))!
  const without: Partial<Record<Without, Row>> = {}
  if (runs === 45 && !process.argv.includes('--brief')) for (const w of WITHOUT.slice(1)) { const b = best(park, c, w, [top.all, ...from], Math.round(tries / 2), n); without[w] = o.row(b.played, b.all) }
  const all: Of = { n, runs, hands, best: o.row(top.played, top.all), late: o.row(late), without }
  writeFileSync(file, JSON.stringify(all, null, 1))
  console.log(`${nameOf(n)} runs ${runs}: nobody ${hands.nobody!.killed}, click ${hands.click!.killed}, best ${all.best.killed} dead ${all.best.fates.join('+')}; ${all.best.did!.join(', ')}`)
}
/** The scripted hands again on what has been played: one was added, or the beginner is another. */
function again(n: number): void {
  for (const runs of [45, 80, 130]) {
    const file = join(dir, `${nameOf(n)}.${runs}.json`)
    if (existsSync(file)) writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')) as Of, hands: handsOf(at(n, runs)) }, null, 1))
  }
  console.log(`${nameOf(n)}: hands`)
}

/** What lethal is worth to one who is late: the best that gives no order before so many seconds. */
interface Late { readonly n: number; readonly of: readonly { readonly from: number; readonly best: Row; readonly noLethal: Row }[] }
function isLate(n: number, tries: number): void {
  const file = join(dir, `${nameOf(n)}.late.json`)
  if (existsSync(file)) return
  const o = at(n, 45), starts = begins(o)
  const of = [10, 20].map((from) => {
    const later = starts.map((all) => all.map((d) => ({ ...d, at: d.at + ticks(from) }))), held = starts.map((all) => all.map((d) => ({ ...d, at: Math.max(d.at, ticks(from)) })))
    const without = best(o.park, o.c, 'lethal', [...later, ...held], tries, n, ticks(from)), top = best(o.park, o.c, 'nothing', [without.all, ...later, ...held], tries, n, ticks(from))
    return { from, best: o.row(top.played, top.all), noLethal: o.row(without.played, without.all) }
  })
  writeFileSync(file, JSON.stringify({ n, of } satisfies Late, null, 1))
  console.log(`${nameOf(n)}: ${of.map((x) => `${x.from} s late: ${x.best.killed} dead${x.best.lost ? ', animal lost' : ''}, without lethal ${x.noLethal.killed}`).join('; ')}`)
}

// ---------------------------------------------------------------- what there is to decide

/**
 * Along an escape in which he has clicked once, at its first tick, and does no more: every two seconds, each thing he could order then. `can`: something of it does anything at all; `tells`: one of them changes what comes of it (the dead,
 * the animals, men hurt, or the bill by a tenth of a million), against doing no more.
 */
const EVERY = 20
interface Decides { readonly n: number; readonly seconds: number; readonly rows: readonly { readonly second: number; readonly can: number; readonly tells: readonly string[]; readonly better: readonly string[] }[] }
function decides(n: number): void {
  const file = join(dir, `${nameOf(n)}.decides.json`)
  if (existsSync(file)) return
  const k = keptAt(n), park = fieldIn(k), c = k.case, base = plays(park, c, [click(0)])!, rows: { second: number; can: number; tells: string[]; better: string[] }[] = []
  const what = (r: EscapeResult): string => [r.killed, r.menHurt, r.animals.map((a) => a.fate).join(), Math.round(r.billM * 10)].join('|'), was = what(base.result)
  const e = startEscape(park, c)
  const u0 = ((b) => b && soonest(e, b))(nextFor(e))
  while (!e.over) {
    if (e.tick % EVERY === 0 && e.clearAt < 0 && e.tick > 0) {
      const tries: [string, Do][] = []
      for (const u of e.units) if (u.kind === 'team' && armed(u)) for (const b of e.beasts) if (loose(b) && !(u.aim && 'beast' in u.aim && u.aim.beast === b.id)) tries.push([`send ${u.id === u0 ? 'the first' : 'another'}`, order(e.tick, { kind: 'send', unit: u.id, aim: { beast: b.id } })])
      for (const arms of ['lethal', 'stun'] as const) tries.push([arms, order(e.tick, { kind: 'arms', arms })])
      e.gatesNow.forEach((g, i) => tries.push(['gate', order(e.tick, { kind: 'gate', gate: i, shut: !g.shut })]))
      if (e.tick >= e.callsAt && clearsFirst(e)) tries.push(['CLEAR', clear(e.tick)])
      const real = tries.filter(([, d]) => d.do !== 'order' || takes(e, d.order)), tells = new Set<string>(), better = new Set<string>()
      for (const [name, d] of real) { const p = plays(park, c, [click(0), d])!; if (what(p.result) !== was) { tells.add(name); if (Math.floor(p.score / 1e5) < Math.floor(base.score / 1e5)) better.add(name) } }
      rows.push({ second: e.tick / 10, can: real.length, tells: [...tells], better: [...better] })
    }
    if (e.tick === 0 && u0 !== null) { const b = nextFor(e)!; giveOrder(e, { kind: 'send', unit: u0, aim: { beast: b.id } }) }
    stepEscape(e)
  }
  writeFileSync(file, JSON.stringify({ n, seconds: base.result.seconds, rows } satisfies Decides))
  console.log(`${nameOf(n)}: ${base.result.seconds} s, ${rows.filter((r) => r.tells.length).length} of ${rows.length} moments in which an order changes what comes of it`)
}

/** What he sees before he has done anything: as the first of them threatens somebody, in how many seconds it has him, and in how many guards sent now could fire at it. */
function looks(): void {
  let before = 0, saved = 0, hunts = 0
  console.log('| | who | it attacks in | guards in | dead with nobody there, one click, the best |\n| --- | --- | --- | --- | --- |')
  for (let n = 0; n < ESCAPES; n++) {
    const file = join(dir, `${nameOf(n)}.45.json`)
    if (!existsSync(file)) continue
    const k = keptAt(n), e = startEscape(fieldIn(k), k.case), red = (): { readonly b: Escape['beasts'][number]; readonly s: number } | undefined => e.beasts.flatMap((b) => { const d = dangerOf(e, b); return d && (d.kind === 'has' || d.kind === 'bolts') && d.guests.length ? [{ b, s: d.seconds }] : [] }).sort((p, q) => p.s - q.s)[0]
    while (!red() && e.tick < ticks(20)) stepEscape(e)
    const it = red(), o = JSON.parse(readFileSync(file, 'utf8')) as Of
    if (!it) { console.log(`| ${nameOf(n)} | ${k.who.join(' + ')} | nobody in the first 20 s | | ${o.hands.nobody!.killed}, ${o.hands.click!.killed}, ${o.best.killed} |`); continue }
    const guards = Math.min(...e.units.filter((u) => u.kind === 'team').map((u) => ifSent(e, u, it.b)))
    hunts++
    if (it.s < guards) { before++; if (o.best.killed === 0) saved++ }
    console.log(`| ${nameOf(n)} | ${k.who.join(' + ')} | ${it.s.toFixed(0)} s | ${Number.isFinite(guards) ? `${guards.toFixed(0)} s` : 'never'} | ${o.hands.nobody!.killed}, ${o.hands.click!.killed}, ${o.best.killed} |`)
  }
  console.log(`\nIn ${before} of ${hunts} it has somebody before guards can fire; in ${saved} of those the best loses nobody.`)
}

// ---------------------------------------------------------------- the tables

const mean = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN), mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
const read = <T>(f: string): T => JSON.parse(readFileSync(join(dir, f), 'utf8')) as T
function table(): void {
  const files = readdirSync(dir), cases = new Map(files.filter((f) => f.endsWith('.case.json.gz')).map((f) => { const n = Number(f.slice(0, 2)) - 1; return [n, keptAt(n)] as const }))
  const ofs = (runs: number): Of[] => files.filter((f) => f.endsWith(`.${runs}.json`)).sort().map((f) => read<Of>(f))
  const GROUPS: readonly (readonly [string, (k: Kept) => boolean])[] = [
    ['all', () => true], ['hunters', (k) => WILD[k.who[0]!].nature === 'hunter'], ['tyrannosaurs', (k) => k.who[0] === 'tyrannosaurus'], ['plant-eaters', (k) => WILD[k.who[0]!].nature === 'grazer'], ['runners', (k) => k.who[0] === 'gallimimus'],
    ['in a storm', (k) => k.case.rain], ['by day', (k) => !k.case.rain], ['two out', (k) => k.who.length > 1], ['zoos', (k) => k.where === 'zoo'], ['islands', (k) => k.where === 'isle'], ['no station more', (k) => k.station === 'none'], ['station near', (k) => k.station === 'near'], ['station far', (k) => k.station === 'far'],
  ]
  const line = (name: string, rows: readonly Row[]): string => `| ${name} | ${rows.length} | ${rows.reduce((n, r) => n + r.killed, 0)} (${mean(rows.map((r) => r.killed)).toFixed(2)}) | ${rows.filter((r) => r.killed === 0).length} | ${rows.reduce((n, r) => n + r.menHurt, 0)} | ${rows.filter((r) => r.lost > 0).length} | ${(100 * mean(rows.map((r) => r.guests))).toFixed(1)} % | ${mean(rows.map((r) => r.billM)).toFixed(2)} | ${mean(rows.map((r) => r.moneyM)).toFixed(1)} | ${mid(rows.map((r) => r.seconds))} |`
  const HEAD = '| hand | escapes | dead (an escape) | none dead | men hurt | an animal dead or gone in | guests lost, two months | bill $M | purse after two months $M | seconds, middle |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'
  for (const runs of [45, 80, 130]) {
    const all = ofs(runs)
    if (!all.length) continue
    console.log(`\n## HUNT.runsM = ${runs}, ${all.length} escapes\n`)
    for (const [name, is] of runs === 45 ? GROUPS : GROUPS.slice(0, 5)) {
      const of = all.filter((o) => is(cases.get(o.n)!))
      if (!of.length) continue
      console.log(`\n**${name}**\n\n${HEAD}`)
      for (const h of HANDS) { const rows = of.flatMap((o) => (o.hands[h] ? [o.hands[h]!] : [])); if (rows.length) console.log(line(h, rows)) }
      console.log(line('best found', of.map((o) => o.best)))
      console.log(line('best, 10 s late', of.map((o) => o.late)))
    }
  }
  const all = ofs(45)
  const worse = (a: Row, b: Row): boolean => a.killed > b.killed || (a.killed === b.killed && (a.lost > b.lost || (a.lost === b.lost && a.menHurt > b.menHurt)))
  console.log('\n## Without one kind of order (runsM 45)\n\n| the best without | escapes in which it is worse | by more dead | dead in all | animals lost in | men hurt |\n| --- | --- | --- | --- | --- | --- |')
  console.log(`| nothing | | | ${all.reduce((n, o) => n + o.best.killed, 0)} | ${all.filter((o) => o.best.lost).length} | ${all.reduce((n, o) => n + o.best.menHurt, 0)} |`)
  for (const w of WITHOUT.slice(1)) { const of = all.filter((o) => o.without[w]); console.log(`| ${w} | ${of.filter((o) => worse(o.without[w]!, o.best)).length} of ${of.length} | ${of.filter((o) => o.without[w]!.killed > o.best.killed).length} | ${of.reduce((n, o) => n + o.without[w]!.killed, 0)} | ${of.filter((o) => o.without[w]!.lost).length} | ${of.reduce((n, o) => n + o.without[w]!.menHurt, 0)} |`) }
  console.log('\n## Each by itself (runsM 45): dead, animals, seconds\n\n| | who | where | station | guards | nobody | click | click, CLEAR | lethal | gate | beginner | best | its orders |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  const cell = (r: Row | undefined): string => (r ? `${r.killed}${r.lost ? ` ${r.fates.filter((f) => f === 'dead' || f === 'gone').join('+')}` : ''}${r.menHurt ? ` ${r.menHurt}m` : ''}, ${r.seconds} s` : '-')
  for (const o of all) {
    const k = cases.get(o.n)!, e = startEscape(fieldIn(k), k.case), soon = Math.min(...e.units.filter((u) => u.kind === 'team').map((u) => ifSent(e, u, e.beasts[0]!)))
    console.log(`| ${nameOf(o.n)} | ${k.who.join(' + ')}${k.case.rain ? ', storm' : ''} | ${k.where} ${k.seed} | ${k.station}${k.stationM === null ? '' : ` ${k.stationM} m`} | ${Number.isFinite(soon) ? `${soon.toFixed(0)} s` : 'never'} | ${(['nobody', 'click', 'click, CLEAR', 'lethal', 'gate', 'beginner'] as const).map((h) => cell(o.hands[h])).join(' | ')} | ${cell(o.best)} | ${o.best.did!.join(', ') || 'none'} |`)
  }
  const lates = files.filter((f) => f.endsWith('.late.json')).sort().map((f) => read<Late>(f))
  if (lates.length) {
    console.log('\n## The best of one who gives no order in the first seconds (runsM 45)\n\n| no order before | escapes | dead | none dead | animals lost in | men hurt | the same without lethal: dead | escapes in which lethal saves somebody |\n| --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const i of [0, 1]) { const of = lates.map((l) => l.of[i]!); console.log(`| ${of[0]!.from} s | ${of.length} | ${of.reduce((n, x) => n + x.best.killed, 0)} | ${of.filter((x) => x.best.killed === 0).length} | ${of.filter((x) => x.best.lost).length} | ${of.reduce((n, x) => n + x.best.menHurt, 0)} | ${of.reduce((n, x) => n + x.noLethal.killed, 0)} | ${of.filter((x) => x.noLethal.killed > x.best.killed).length} |`) }
  }
  const storms = files.filter((f) => f.endsWith('.storm.json')).sort().map((f) => read<Storms>(f))
  if (storms.length) {
    const hands = ['closed', ...OPEN] as const
    console.log(`\n## Each as a storm's, the zone closed for it or not (${storms.length}): purse after two months against no storm, $M, in the middle and on average; dead in all\n\n| | ${hands.join(' | ')} | closing is dearer than open and the strangers' hand |\n| --- |${' --- |'.repeat(hands.length + 1)}`)
    for (const [name, is] of GROUPS) { const of = storms.filter((x) => is(cases.get(x.n)!)); if (of.length) console.log(`| ${name} | ${hands.map((h) => { const rows = of.map((x) => x.rows[h]!); return `${mid(rows.map((r) => r.moneyM)).toFixed(1)}, ${mean(rows.map((r) => r.moneyM)).toFixed(1)}; ${rows.reduce((m, r) => m + r.killed, 0)}` }).join(' | ')} | ${of.filter((x) => x.rows.closed!.moneyM < x.rows.beginner!.moneyM).length} of ${of.length} |`) }
  }
  const d = files.filter((f) => f.endsWith('.decides.json')).sort().map((f) => read<Decides>(f))
  if (!d.length) return
  console.log(`\n## What there is to decide, after one click at the first tick (${d.length} escapes, every ${EVERY / 10} s)\n\n| | seconds, middle | moments in which an order does anything | in which one changes what comes of it | in which one makes it better | the last moment in which one changes it, s |\n| --- | --- | --- | --- | --- | --- |`)
  for (const [name, is] of GROUPS) {
    const of = d.filter((x) => is(cases.get(x.n)!)), rows = of.flatMap((x) => x.rows), share = (f: (r: Decides['rows'][number]) => boolean): string => `${Math.round((100 * rows.filter(f).length) / rows.length)} %`
    if (of.length) console.log(`| ${name} | ${mid(of.map((x) => x.seconds))} | ${share((r) => r.can > 0)} | ${share((r) => r.tells.length > 0)} | ${share((r) => r.better.length > 0)} | ${mid(of.map((x) => Math.max(0, ...x.rows.filter((r) => r.tells.length).map((r) => r.second))))} |`)
  }
  const kinds = [...new Set(d.flatMap((x) => x.rows.flatMap((r) => r.tells)))]
  console.log(`\nWhich orders change it, in how many of the ${d.length}: ${kinds.map((x) => `${x} ${d.filter((y) => y.rows.some((r) => r.tells.includes(x))).length} (better in ${d.filter((y) => y.rows.some((r) => r.better.includes(x))).length})`).join(', ')}`)
}

if (mode === 'parks') { mkdirSync(dir, { recursive: true }); ([...Array.from({ length: ISLES }, (_, i) => ['isle', i + 1]), ...Array.from({ length: ZOOS }, (_, i) => ['zoo', i + 1])] as [Where, number][]).filter((_, i) => i % parts === part - 1).forEach(([w, seed]) => parksOf(w, seed)) }
else if (mode === 'make') { for (const n of mine()) if (!existsSync(join(dir, `${nameOf(n)}.case.json.gz`))) make(n) }
else if (mode === 'play') { for (const runs of flag('runs', '45').split(',').map(Number)) for (const n of mine()) play(n, runs, Number(flag('tries', '400'))) }
else if (mode === 'hands') { for (const n of mine()) again(n) }
else if (mode === 'late') { for (const n of mine()) isLate(n, Number(flag('tries', '150'))) }
else if (mode === 'decides') { for (const n of mine()) decides(n) }
else if (mode === 'storm') { for (const n of mine()) asStorm(n) }
else if (mode === 'looks') looks()
else if (mode === 'table') table()
else throw new Error('worth.ts parks|make|play|hands|late|decides|storm|looks|table DIR')
void about
