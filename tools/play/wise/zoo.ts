/**
 * Zoos played by one who knows every rule and wants one thing only: what each way of playing is worth beside the sensible one, and how dull it is.
 *
 *   node tools/play/wise/zoo.ts <ways, or all> [seeds=24] [first=201] [--json]
 *
 * A line of JSON a game. `worth` is the money and the animals at their price as he leaves; compare two ways seed by seed.
 */
// --set=WEIGHT.hard.months=6: other numbers for a run.
import '../../areas/numbers.ts'
import type { SpeciesId } from '../../../src/contract/park.ts'
import { FB_SPECIES, ROUNDS } from '../../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../../src/core/data/running.ts'
import { FURNITURE, SCENERY } from '../../../src/core/data/scenery.ts'
import type { FenceKind } from '../../../src/core/data/frontBack.ts'
import { act, type Action, type Put } from '../../../src/core/frontback/actions.ts'
import { animalPriceM, penEnds, squareCells, sideOf, type FbPark, type FbPen } from '../../../src/core/frontback/park.ts'
import { SW, cornerSpot, hasCome, refusedAt } from '../../../src/core/frontback/pieces.ts'
import { feedPen, landPlan, newMemo, penOptions, sensibleClick, unlockedSpecies, PLAYER, type PlayerName } from '../../../src/core/frontback/players.ts'
import { reading } from '../../../src/core/frontback/hand.ts'
import { closeKinds } from '../../../src/core/frontback/scenery.ts'
import { isShipped, shipM } from '../../../src/core/frontback/coasterAct.ts'
import { leaseMonth } from '../../../src/core/frontback/move.ts'
import { betterZoo, servedBest } from '../../../src/core/frontback/serves.ts'
import { isDressed } from '../../../src/core/frontback/packing.ts'
import { councilOf } from '../../../src/core/running/council.ts'
import { attentionOrder } from '../../../src/core/frontback/attention.ts'
import type { CommanderName } from '../../../src/core/control/commanders.ts'
import type { EscapeResult } from '../../../src/core/control/result.ts'
import { createRng, type Rng } from '../../../src/core/rng.ts'
import { DAY_TICKS, months, ofDay } from '../../../src/core/running/clock.ts'
import { COASTER_BUILDER } from '../../../src/core/running/coasterBuilders.ts'
import { caseNow, dueEscape } from '../../../src/core/running/escapes.ts'
import { eveningBrings, eveningRefused, ridesOpen } from '../../../src/core/running/evening.ts'
import { gardenNow } from '../../../src/core/running/gardener.ts'
import { LINE_BUILDER } from '../../../src/core/running/lineBuilders.ts'
import { playedBy } from '../../../src/core/running/play.ts'
import { askOf } from '../../../src/core/running/rounds.ts'
import { drawsOf } from '../../../src/core/running/sights.ts'
import { cashOf, type Offer, type Run } from '../../../src/core/running/state.ts'
import { enter, runs, startRun, tickRun, type Entry } from '../../../src/core/running/step.ts'

export interface Closing {
  readonly lobby: boolean
  /** Months he stays once the island is named; 'at once': he shuts the gate in the first month he may; 12: till he is made to go. */
  readonly stays: number | 'at once'
  readonly offers: 'all' | 'none' | 'sensible' | readonly Offer['kind'][]
  readonly sale: 'pen' | 'crate' | 'none'
  readonly goodbye: boolean
  /** Months the posters of each night by lamplight hang; -1: none. */
  readonly evenings: number
  readonly builds: boolean
  readonly ship: boolean
  /** He goes on with the garden, and gives every pen a look of its own. */
  readonly fine?: boolean
  /** From the month on in which the island is named he leaves, sooner than he meant to, once a month has brought under half of what the best of them did. */
  readonly tires?: boolean
}
/** The round whose letter is the Ministry's. */
const ENDS_AT = 3
const LEAVES: Closing = { lobby: true, stays: 1, offers: 'sensible', sale: 'pen', goodbye: true, evenings: -1, builds: true, ship: false }

export interface How {
  readonly base?: PlayerName
  readonly kinds?: readonly SpeciesId[]
  /** Pens of one kind, pens in all. */
  readonly ofAKind?: number
  readonly pens?: number
  readonly by?: 'rate' | 'gain' | 'big'
  /** Guests a day for each $M under which he keeps his money. */
  readonly least?: number
  readonly fence?: 'wire' | 'electric' | 'hunters' | 'warned'
  readonly yards?: boolean
  readonly towers?: boolean
  readonly land?: boolean
  readonly furniture?: boolean
  readonly garden?: boolean
  readonly lines?: number
  readonly coasters?: number
  /** Nothing beyond the party's ask. */
  readonly onlyAsk?: boolean
  /** A person's eye: whatever brings a smaller share of the guests there are than this he lets lie, and `least` counts for him, once his zoo promises what he is asked for; till then he takes what helps. */
  readonly notices?: number
  /** What he buys before anything else, and for as long as it brings anybody at all. */
  readonly loves?: 'hunters' | 'rides' | 'pairs'
  /** His animals are served by tunnels, with a walk all round, where that pays (frontback/serves.ts). */
  readonly tunnels?: boolean
  /** 'last': the Ministry's letter alone lies till it opens itself. */
  readonly post?: 'opens' | 'waits' | 'last'
  readonly desk?: CommanderName
  readonly closing?: Partial<Closing>
}
const ALL = Object.keys(FB_SPECIES) as SpeciesId[]
/** What one who knows the rules does: whatever brings most people for the money, wherever it is. */
const WISE: How = { ofAKind: 3, by: 'rate', least: 5, fence: 'wire', yards: true, towers: true, land: true, furniture: true, garden: true, lines: 3, coasters: 1, post: 'opens', desk: 'good' }
export const WAYS: Readonly<Record<string, How>> = {
  follower: { ...WISE, base: 'follower', desk: 'first-timer' },
  optimiser: { ...WISE, base: 'optimiser', desk: 'first-timer' },
  careful: { ...WISE, base: 'careful', desk: 'first-timer' },
  wise: WISE,
  bare: { ...WISE, furniture: false, garden: false, lines: 0, coasters: 0 },
  oneGallimimus: { ...WISE, kinds: ['gallimimus'], ofAKind: 99, least: 0, lines: 0, coasters: 0, garden: false },
  oneDiplodocus: { ...WISE, kinds: ['stegosaurus', 'diplodocus'], ofAKind: 99, least: 0, lines: 0, coasters: 0, garden: false },
  onlyRides: { ...WISE, kinds: ['gallimimus'], ofAKind: 1, lines: 9, coasters: 3, garden: false },
  bigFirst: { ...WISE, by: 'big' },
  allAtOnce: { ...WISE, by: 'gain', least: 0, ofAKind: 9 },
  nothing: { ...WISE, pens: 0, yards: false, towers: false, land: false, furniture: false, garden: false, lines: 0, coasters: 0, closing: { builds: false, sale: 'none' } },
  lateStart: { ...WISE, pens: 0, yards: false, towers: false, land: false, furniture: false, garden: false, lines: 0, coasters: 0 },
  onlyAsk: { ...WISE, onlyAsk: true, closing: { builds: false } },
  noYards: { ...WISE, yards: false },
  noTowers: { ...WISE, towers: false },
  noLand: { ...WISE, land: false },
  noFurniture: { ...WISE, furniture: false },
  noGarden: { ...WISE, garden: false },
  noLines: { ...WISE, lines: 0 },
  noCoaster: { ...WISE, coasters: 0 },
  fenceAll: { ...WISE, fence: 'electric' },
  fenceHunters: { ...WISE, fence: 'hunters' },
  fenceWarned: { ...WISE, fence: 'warned' },
  deskIdle: { ...WISE, desk: 'idle' },
  deskFirst: { ...WISE, desk: 'first-timer' },
  waits: { ...WISE, post: 'waits' },
  noLobby: { ...WISE, closing: { lobby: false } },
  atOnce: { ...WISE, closing: { stays: 'at once', lobby: false } },
  stays3: { ...WISE, closing: { stays: 3 } },
  stays12: { ...WISE, closing: { stays: 12 } },
  offersAll: { ...WISE, closing: { offers: 'all' } },
  offersNone: { ...WISE, closing: { offers: 'none' } },
  ...Object.fromEntries((['buyer', 'sign', 'film', 'museum', 'class', 'camp', 'company'] as const).map((k) => [`offer_${k}`, { ...WISE, closing: { offers: [k], stays: 6 } } satisfies How])),
  offer_: { ...WISE, closing: { offers: 'none', stays: 6 } },
  noSale: { ...WISE, closing: { sale: 'none' } },
  crates: { ...WISE, closing: { sale: 'crate' } },
  noGoodbye: { ...WISE, closing: { goodbye: false } },
  evening0: { ...WISE, closing: { evenings: 0 } },
  evening1: { ...WISE, closing: { evenings: 1 } },
  evening2: { ...WISE, closing: { evenings: 2 } },
  closingIdle: { ...WISE, closing: { builds: false } },
  ship: { ...WISE, closing: { ship: true } },
  rich: { ...WISE, closing: { ship: true, sale: 'crate', lobby: false, stays: 1, evenings: 1, fine: true } },
  // The same months, once with not a click and once spent on the zoo (R373): `idle8` and `fine8` till the island is named by itself, `idle5` and `fine5` with the lobbyists paid.
  ...Object.fromEntries(([[5, true, 1], [8, false, 1], [12, false, 12]] as const).flatMap(([till, lobby, stays]) => [
    [`idle${till}`, { ...WISE, onlyAsk: true, post: 'last', closing: { lobby, stays, offers: 'none', sale: 'none', builds: false } } satisfies How],
    [`fine${till}`, { ...WISE, closing: { lobby, stays, evenings: 1, fine: true } } satisfies How],
    [`stops${till}`, { ...WISE, closing: { lobby, stays, offers: 'none', sale: 'none', builds: false } } satisfies How],
  ])),
}

type Kind = 'pen' | 'yard' | 'tower' | 'land' | 'move' | 'fence' | 'line' | 'coaster' | 'decor' | 'furniture' | 'other'
const kindOf = (a: Action): Kind => (a.type === 'building' ? 'yard' : a.type === 'decor' ? (a.put.some((p) => (FURNITURE as readonly string[]).includes(p.kind)) ? 'furniture' : 'decor') : ['pen', 'tower', 'land', 'move', 'fence', 'line', 'coaster'].includes(a.type) ? (a.type as Kind) : 'other')

/** A rack, a pool, a shade tree or a post by the rail of a pen that has none: whatever kind it lacks. */
function furnish(park: FbPark, pen: FbPen): Action | null {
  const has = closeKinds(park, pen)
  for (const kind of FURNITURE) {
    if (has.includes(kind) || !hasCome(park, kind) || SCENERY[kind].priceM > park.cashM) continue
    const front = penEnds(pen).front, near = [...squareCells(pen.corner, sideOf(pen))!].sort((a, b) => Math.abs(a - front) - Math.abs(b - front))
    for (const c of near) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const p: Put = { kind, spot: cornerSpot(c) + i + j * SW, turn: 'south', look: 0, ink: 0 }
      if (refusedAt(park, p)) continue
      const a: Action = { type: 'decor', put: [p], take: [] }, out = act(park, a)
      if (out.ok && closeKinds(out.park, out.park.pens.find((x) => x.id === pen.id)!).includes(kind)) return a
    }
  }
  return null
}

/** Whether one more of this kind is what he is here for: any that hunts; or the second of a kind he has one of. */
const lovedPen = (park: FbPark, how: How, s: SpeciesId): boolean => (how.loves === 'hunters' ? FB_SPECIES[s].tags.includes('hunter') : how.loves === 'pairs' && park.pens.filter((p) => p.species === s).length === 1)
interface Mind { laid: number; coasters: number; tried: Set<string>; memo: ReturnType<typeof newMemo> }
/** The next thing worth buying, or null. */
function decide(run: Run, park: FbPark, how: How, mind: Mind): Action | null {
  const once = (key: string): boolean => (mind.tried.has(key) ? false : (mind.tried.add(key), true))
  const closing = run.stage === 'closing', ask = askOf(run), now = drawsOf(park)
  const enough = how.onlyAsk && (closing || ask === null || now >= ask * 1.05)
  const fenceOf = (s: SpeciesId): FenceKind => (how.fence === 'electric' || (how.fence === 'hunters' && FB_SPECIES[s].tags.includes('hunter')) ? 'electric' : 'wire')
  if (how.fence === 'warned') { const p = park.pens.find((x) => x.id === caseNow(run)?.pens[0]); if (p && p.fence === 'wire' && park.cashM > 3 && park.round >= 1) return { type: 'fence', id: p.id, fence: 'electric' } }
  if (how.yards) for (const p of reading(park).pens) if (p.lack === 'bowl' && once(`feed:${p.pen.id}:${park.pens.length}:${park.day}`)) { const a = feedPen(park, p.pen.id, 'optimiser'); if (a) return a }
  if (enough) return null
  if (how.base) { const a = closing ? sensibleClick(park) : PLAYER[how.base](park, mind.memo); if (a) return a }
  const short = ask !== null && now < ask * 1.05, rows: { a: Action; worth: number }[] = [], least = how.notices !== undefined && short ? 0 : how.least ?? 0
  const weigh = (a: Action): void => {
    const out = act(park, a)
    if (!out.ok || out.priceM > park.cashM) return
    const gain = drawsOf(out.park) - now, rate = gain / Math.max(out.priceM, 0.1), dear = a.type === 'pen' && lovedPen(park, how, a.species)
    if (gain <= 0 || (!dear && (rate < least || gain < (short ? 0 : how.notices ?? 0) * now))) return
    rows.push({ a, worth: (dear ? 1e6 : 0) + (how.by === 'gain' ? gain : how.by === 'big' && a.type === 'pen' ? sideOf(a.species) * 1000 + rate : rate) })
  }
  if (!how.base && park.pens.length < (how.pens ?? 99)) {
    const of = (s: SpeciesId): number => park.pens.filter((p) => p.species === s).length
    for (const s of unlockedSpecies(park)) if ((how.kinds ?? ALL).includes(s) && of(s) < (how.ofAKind ?? 9) && animalPriceM(park, s) <= park.cashM) for (const a of penOptions(park, [s], fenceOf, 24)) weigh(a)
  }
  if (how.towers && park.round >= 2) for (const p of park.pens) if (p.tower !== 5) weigh({ type: 'tower', id: p.id })
  const ride = (): Action | null => {
    if (how.coasters && run.coaster !== undefined && mind.coasters < how.coasters && park.cashM >= 30 && once(`c:${park.day}`)) {
      const a = COASTER_BUILDER.good(park, createRng(run.seed).fork(`coaster:${park.day}`), Math.min(60, park.cashM))
      if (a) { mind.coasters++; return a }
    }
    if (how.lines && park.round >= 1 && mind.laid < how.lines && park.pens.length >= (how.ofAKind === 1 ? 1 : 2) && park.cashM >= 8 && once(`l:${mind.laid}:${park.day}`)) {
      const a = LINE_BUILDER.good(park, createRng(run.seed).fork(`line:${mind.laid}:${park.day}`), Math.min(16, park.cashM))
      if (a) { mind.laid++; return a }
    }
    return null
  }
  if (how.loves === 'rides') { const a = ride(); if (a) return a }
  if (rows.length) return rows.reduce((a, b) => (b.worth > a.worth ? b : a)).a
  if (how.furniture) for (const p of park.pens) if (once(`f:${p.id}:${park.day}`)) { const a = furnish(park, p); if (a) { mind.tried.delete(`f:${p.id}:${park.day}`); return a } }
  { const a = ride(); if (a) return a }
  if (how.land && park.cashM > 8 && once(`land:${park.pens.length}:${park.day}`)) { const l = landPlan(park); if (l) return l.buy }
  return null
}

function leave(run: Run, c: Closing, mind: Mind, put: (e: Entry) => boolean): 'did' | 'gone' | null {
  const { tick } = run, move = run.move!, once = (key: string): boolean => (mind.tried.has(key) ? false : (mind.tried.add(key), true))
  if (c.lobby && move.paid === null && put({ tick, kind: 'lobby' })) return 'did'
  if (c.stays === 'at once') return move.month >= 1 && put({ tick, kind: 'move' }) ? 'gone' : null
  const cash = cashOf(run)
  if (run.park.sale && c.sale !== 'none' && once(`sale:${move.month}:${run.sales.length}`)) {
    if (c.sale === 'crate' && cash > run.park.sale.priceM + 3 && put({ tick, kind: 'act', action: { type: 'ahead' } })) return 'did'
    if (c.sale === 'pen' && cash > 12) { const park = { ...run.park, cashM: cash }, a = penOptions(park, [run.park.sale.species], () => 'wire', 40, false, false).find((x) => act(park, x).ok); if (a && put({ tick, kind: 'act', action: a })) return 'did' }
  }
  if (run.offer && run.offer.taken === undefined) {
    const k = run.offer.kind, take = c.offers === 'all' || (c.offers === 'sensible' ? k !== 'buyer' && k !== 'company' : c.offers !== 'none' && c.offers.includes(k))
    if (put({ tick, kind: 'offer', take }) || put({ tick, kind: 'offer', take: false })) return 'did'
  }
  if (c.evenings >= 0 && ofDay(tick) > months(0.07)) {
    const star = attentionOrder(run.park)[0]?.pen ?? run.park.pens[0]?.id
    if (star !== undefined) {
      const seen = new Set((run.evenings ?? []).map((e) => e.pen)), pen = run.park.pens.map((p) => p.id).filter((id) => !seen.has(id)).sort((a, b) => FB_SPECIES[run.park.pens.find((p) => p.id === b)!.species].crowd - FB_SPECIES[run.park.pens.find((p) => p.id === a)!.species].crowd)[0] ?? star
      const asked = { pen, ride: ridesOpen(run.park)[0]?.id ?? null, ahead: c.evenings }
      if (!eveningRefused(run, asked) && eveningBrings(run, asked, 1) > 0 && put({ tick, kind: 'evening', ...asked })) return 'did'
    }
  }
  if (!move.said.includes('lease')) return null
  if (c.goodbye && put({ tick, kind: 'goodbye' })) return 'did'
  const tired = c.tires === true && move.month >= leaseMonth(move) && (run.past.at(-1)?.takenM ?? 0) < Math.max(...run.past.map((d) => d.takenM)) / 2
  if (!tired && move.month < leaseMonth(move) + c.stays) return null
  const ship = c.ship ? run.park.coasters?.find((x) => x.open !== undefined && !isShipped(run.park, x) && shipM(x) <= cashOf(run)) : undefined
  if (ship && put({ tick, kind: 'act', action: { type: 'coaster', do: 'ship', id: ship.id } })) return 'did'
  return put({ tick, kind: 'move' }) ? 'gone' : null
}

export function playWay(seed: number, name: string, how: How, seen?: (run: Run) => void) {
  const run = startRun({ seed, endsAt: ENDS_AT }), S = RUN_CLOCK.ticksASecond, rng: Rng = createRng(seed).fork(`wise:${name}`)
  const mind: Mind = { laid: 0, coasters: 0, tried: new Set(), memo: newMemo() }, c: Closing = { ...LEAVES, ...how.closing }
  const spent: Partial<Record<Kind, number>> = {}, n: Partial<Record<Kind, number>> = {}, escapes: EscapeResult[] = [], days: { cash: number; guests: number; pens: number; draws: number }[] = [], entries: Entry[] = []
  let due = 8 * S, lastAct = 0, idle = 0, longest = 0, looks = 0, open = 0, rich = 0, clicks = 0
  const news = { tick: -1, cash: 0, guests: 0, pens: 0 }
  const put = (e: Entry): boolean => {
    const before = cashOf(run), ok = enter(run, e)
    if (ok) entries.push(e)
    if (ok && e.kind === 'act') { const k = kindOf(e.action); n[k] = (n[k] ?? 0) + 1; spent[k] = (spent[k] ?? 0) + before - cashOf(run); clicks++; lastAct = run.tick }
    return ok
  }
  while (run.park.day < 60 && run.stage !== 'moved' && !run.cut) {
    if (run.escape && !runs(run)) { const result = playedBy(run, run.escape, how.desk ?? 'good'); escapes.push(result); put({ tick: run.tick, kind: 'result', result }); continue }
    if (run.sealed && how.post !== 'waits' && !(how.post === 'last' && run.sealed.round === ENDS_AT)) put({ tick: run.tick, kind: 'open' })
    if (news.tick < 0 && run.stage === 'closing') { news.tick = run.tick; news.cash = cashOf(run); news.guests = run.past.at(-1)?.guests ?? 0; news.pens = run.park.pens.length }
    if (run.tick >= due && !run.escape) {
      const said = run.stage === 'closing' ? leave(run, c, mind, put) : null
      if (said === 'gone') break
      const park: FbPark = { ...run.park, cashM: cashOf(run) }
      let a = said || (run.stage === 'closing' && !c.builds) ? null : decide(run, park, how, mind)
      if (how.tunnels && !said) a = a ? servedBest(park, a as Action) : betterZoo(park)
      if (!a && how.garden && (run.stage === 'rounds' || (c.fine && run.stage === 'closing')) && !how.onlyAsk) a = gardenNow(park)
      if (!a && c.fine && run.stage === 'closing') { const p = park.pens.find((x) => !isDressed(x)); if (p) a = { type: 'dress', id: p.id, look: { fence: 1, ground: 1, plants: 1, sign: 1 } } }
      due = run.tick + (a && put({ tick: run.tick, kind: 'act', action: a }) ? 6 + rng.next() * 8 : 4) * S
    }
    if (!runs(run)) continue
    tickRun(run)
    const out = dueEscape(run)
    if (out) put({ tick: run.tick, kind: 'out', case: out })
    if (run.tick % (5 * S) === 0) {
      // Whether there is anything to buy that brings anybody, and money for it; and money that lies about.
      looks++
      const can = sensibleClick({ ...run.park, cashM: cashOf(run) }) !== null
      if (can) open++
      if (cashOf(run) > 25) rich++
      idle = can || lastAct > run.tick - 5 * S ? 0 : idle + 5
      longest = Math.max(longest, idle)
    }
    if (ofDay(run.tick) === 0) days.push({ cash: Math.round(cashOf(run)), guests: run.past.at(-1)?.guests ?? 0, pens: run.park.pens.length, draws: Math.round(drawsOf(run.park)) })
    seen?.(run)
  }
  const cash = run.move?.moved?.cashM ?? cashOf(run), animals = [...run.park.pens.map((p) => p.species), ...(run.park.ahead ?? []).map((x) => x.species)], animalsM = animals.reduce((m, s) => m + FB_SPECIES[s].priceM, 0), councilM = run.move?.moved?.councilM ?? councilOf(run).m
  return {
    run,
    entries,
    row: {
      way: name, seed, met: run.park.record.map((r) => (r.met ? r.day : -r.day)), asks: ROUNDS.slice(0, 3).map((r) => r.guests), newsDay: Math.floor(news.tick / DAY_TICKS) + 1, newsCash: news.cash, newsGuests: news.guests, newsPens: news.pens,
      month: run.move?.month ?? 0, day: run.park.day + 1, minutes: run.tick / S / 60, cash, animals: animals.length, animalsM, worth: cash + animalsM, council: councilM, landed: Math.max(0, cash) + councilM + animalsM, goodbye: councilOf(run).goodbye ?? 0, best: Math.max(0, ...run.past.map((d) => d.guests)),
      clicks, n, spent, escapes: escapes.length, hurt: escapes.reduce((m, e) => m + e.killed, 0), bill: escapes.reduce((m, e) => m + e.billM, 0), longest, open: open / Math.max(1, looks), rich: rich / Math.max(1, looks), taken: run.past.reduce((m, d) => m + d.takenM, 0), kept: run.past.reduce((m, d) => m + d.keptM, 0), days,
    },
  }
}

if (process.argv[1]?.endsWith('wise/zoo.ts')) {
  const [, , who = 'wise', seeds = '24', first = '201'] = process.argv, names = who === 'all' ? Object.keys(WAYS) : who.split(',')
  for (const name of names) for (let s = Number(first); s < Number(first) + Number(seeds); s++) console.log(JSON.stringify(playWay(s, name, WAYS[name]!).row))
}
