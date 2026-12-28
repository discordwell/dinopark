/**
 * The guests of the running day (R246): parties who come for a pen, walk the paths to it, stand at its platform or in
 * the line for it, spend, go on to what else is near while their legs last, and go home. They come in the numbers the
 * pens' stars promise (frontback/rules.ts), reached over the hours after a pen opens, less what those who came for a
 * pen and never saw it told the rest.
 */
import { LINE_CARRIES } from '../data/gondola.ts'
import { RUN_CLOCK, RUN_CLOSING, RUN_DRAW, RUN_GUESTS, RUN_MONEY, RUN_OFFERS } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { reading } from '../frontback/hand.ts'
import { leaseMonth } from '../frontback/move.ts'
import { cheb, isPath, N } from '../frontback/park.ts'
import { ARRIVAL_SHARE, CLOSES, GATE_TO, OPEN_TICKS, ofDay } from './clock.ts'
import { MOMENT, SCENERY_DOES, type Worth } from '../data/scenery.ts'
import { FOLK_USED, isFolkThing } from '../data/folk.ts'
import { stopsFor } from '../frontback/moments.ts'
import { alongOf } from '../frontback/scenery.ts'
import { nextCell } from '../frontback/ways.ts'
import { gateOf, reachShare, restLegs, sightsIn, sightsOf, stepsTo, wordShare, type Furnished, type Sight } from './sights.ts'
import { readingOf, rideById } from '../frontback/rides.ts'
import { boardsIn, joinHop, joinTour, putOff } from './ride.ts'
import { eveningFame, eveningLit, eveningPull } from './evening.ts'
import { lastDayPull } from './lastDay.ts'
import { childrenOf, playFor } from './playground.ts'
import { strollFor, type Stroll } from './stroll.ts'
import { MANEATER } from '../data/breaks.ts'
import { maneatersOf, talkShare, thrillFor } from './weight.ts'
import { pay, penDay, tell, type GaveUp, type Party, type Run, type Thought } from './state.ts'

const roll = (run: Run, label: string): number => createRng(run.seed).fork(label).next()

/** The share of its draw the zoo keeps while it stays on after the island is named (RUN_CLOSING); all of it before. */
export function staysOn(run: Run): number {
  if (!run.move) return 1
  const { month } = run.move, told = run.goodbye, once = told === month ? RUN_CLOSING.goodbye : 0
  // Before the island is named nobody stays away, not after a goodbye either (R382: it can be said from month 4 on).
  if (!run.move.said.includes('lease')) return 1 + once
  const lease = leaseMonth(run.move), said = told !== null && told <= month ? told : null
  const fades = (from: number, to: number, a: number): number => a * Math.max(0, to - from)
  const left = 1 - fades(lease, said ?? month, RUN_CLOSING.fadesAMonth) - (said === null ? 0 : fades(Math.max(said, lease), month, RUN_CLOSING.afterGoodbye))
  return Math.max(RUN_CLOSING.least, left) + once
}

/** What people say of the last break: 1 when nobody speaks of it, less while the dead weigh on them, more after one that went well (weight.ts). */
export const talkNow = (run: Run): number => talkShare(run.talk, run.tick)
/** The share of what its pens promise that the zoo draws now. */
export const pull = (run: Run): number => staysOn(run) * talkNow(run) + eveningPull(run) + lastDayPull(run)
/** The share a pen draws of what its stars promise: more once it has been in the films, and on the day it is on the posters. */
export const fameOf = (run: Run, pen: number): number => { const f = run.fame.get(pen); return (f && run.tick >= f.from ? 1 + f.share : 1) * eveningFame(run, pen) }

/** Moves each pen's draw a tick toward its promise, and counts the promise in the day. */
export function drawTick(run: Run): void {
  const sights = sightsOf(run.park)
  const share = pull(run)
  for (const s of sights) {
    let d = run.draw.get(s.pen)
    if (!d) run.draw.set(s.pen, (d = { now: s.guests * (s.loud ? RUN_DRAW.firstLoud : RUN_DRAW.first), word: 1 }))
    const want = run.shut.has(s.pen) && run.shut.get(s.pen)! - run.tick > RUN_DRAW.fallTicks ? 0 : s.guests * wordShare(d.word) * share * fameOf(run, s.pen)
    if (d.now < want) d.now = Math.min(want, d.now + s.guests / RUN_DRAW.riseTicks)
    else if (d.now > want) d.now = Math.max(want, d.now - Math.max(s.guests, d.now) / RUN_DRAW.fallTicks)
    const day = penDay(run.today, s.pen)
    day.promised += s.guests
    day.stars = s.stars
    day.lack = s.lack
    day.tower = s.tower
  }
  if (run.draw.size > sights.length) for (const id of [...run.draw.keys()]) if (!sights.some((s) => s.pen === id)) run.draw.delete(id)
}

/** Guests a day the park draws now. */
export function drawNow(run: Run): number {
  let n = 0
  for (const s of sightsOf(run.park)) n += run.draw.get(s.pen)?.now ?? 0
  return n
}

/** How many times the price a party pays for what it came for. */
const pays = (p: Pick<Party, 'thrill'>): number => (p.thrill ? MANEATER.thrill.pays : 1)

/** The gate: those the draw owes come in, a party at a time; and those who come for a Maneater alone, of all its pens promise, whatever weighs on the rest. */
export function arrivals(run: Run): void {
  const t = ofDay(run.tick)
  if (t > GATE_TO) return
  const eaters = maneatersOf(run.park)
  if (eaters.length) {
    run.thrills += sightsOf(run.park).reduce((n, s) => n + s.guests, 0) * staysOn(run) * thrillFor(eaters.length) * ARRIVAL_SHARE[t]!
    for (let size: number; (size = RUN_GUESTS.party[Math.floor(roll(run, `party:${run.nextParty}:size`) * RUN_GUESTS.party.length)]!) <= run.thrills; ) { run.thrills -= size; comeIn(run, size, eaters[run.nextParty % eaters.length]) }
  } else run.thrills = 0
  run.owed += drawNow(run) * ARRIVAL_SHARE[t]!
  const sizes = RUN_GUESTS.party
  for (;;) {
    const size = sizes[Math.floor(roll(run, `party:${run.nextParty}:size`) * sizes.length)]!
    if (run.owed >= size) comeIn(run, size)
    else {
      // The day's last: whoever is still owed, so the day counts what the park drew.
      const rest = t === GATE_TO ? Math.round(run.owed) : 0
      if (rest > 0) comeIn(run, rest)
      if (t === GATE_TO) run.owed = 0
      return
    }
  }
}

/** A party comes in at its home and sets out for what it came for, counted in the day. */
export function enters(run: Run, p: Pick<Party, 'id' | 'size' | 'home' | 'came' | 'thrill' | 'wants' | 'legs'>): Party {
  const party: Party = { ...p, at: p.home, to: p.home, step: 0, of: 1, doing: 'walk', until: 0, slot: 0, pen: p.came, answered: false, seen: [], used: [], trod: [], since: 0, pretty: [], piece: -1, seat: -1, bought: false, spentM: 0, thought: null, thoughtAt: 0 }
  run.parties.push(party)
  const half = Math.floor((ofDay(run.tick) * 2) / RUN_CLOCK.hourTicks)
  run.today.guests += p.size
  run.today.byHalf[half] = (run.today.byHalf[half] ?? 0) + p.size
  return party
}

/** `eater`: the pen of the Maneater they come for. */
function comeIn(run: Run, size: number, eater?: number): void {
  const id = run.nextParty++
  if (eater === undefined) run.owed -= size
  const sights = sightsOf(run.park)
  if (!sights.length) return
  const gate = gateOf(run.park)
  const home = stepsTo(run.park, gate)
  const rng = createRng(run.seed).fork(`party:${id}`)
  /** One of `of`, by what each draws now. */
  const pick = (of: readonly Sight[]): Sight => {
    let left = rng.next() * of.reduce((n, s) => n + (run.draw.get(s.pen)?.now ?? 0), 0)
    for (const s of of) if ((left -= run.draw.get(s.pen)?.now ?? 0) < 0) return s
    return of[of.length - 1]!
  }
  const [least, most] = RUN_GUESTS.legs
  const its = eater === undefined ? undefined : sights.find((s) => s.pen === eater)
  let came = its ?? pick(sights)
  // The last train of the day would be gone before they were there: they come for something else.
  if (came.line && !boardsIn(run, came.pen, Math.max(0, home[came.front]!) * RUN_GUESTS.ticksACell)) came = pick(sights.filter((s) => s !== came || sights.length === 1))
  const legs = least + rng.int(most - least + 1)
  const wants = RUN_GUESTS.wants[rng.int(RUN_GUESTS.wants.length)]!
  const steps = home[came.front]!
  // Late in the day they come for what they can be home from by dark; a pen beyond their legs, or beyond any day, is
  // one they came for all the same, and miss.
  const beyond = legs + restLegs(came) < 2 * steps || reachShare(steps, came) === 0
  if (!its && !beyond && !byDark(run, 2 * steps, came)) {
    const early = sights.filter((s) => byDark(run, 2 * home[s.front]!, s))
    if (early.length) came = pick(early)
  }
  const p = enters(run, { id, size, home: gate, came: came.pen, ...(its ? { thrill: true as const } : {}), wants: its ? 1 : wants, legs })
  if (reading(run.park).breaches.length === 0) run.today.counted += size
  p.spentM += size * RUN_MONEY.gateM * pays(p)
  pay(run, size * RUN_MONEY.gateM * pays(p), gate)
  // With no light left to try it they turn from it at the gate, to what is nearer.
  if (beyond && !byDark(run, legs)) giveUp(run, p, 'far')
}

/** Parties standing at a pen's platform, or waiting for it. */
const standing = (run: Run, pen: number, doing: 'look' | 'wait'): Party[] => run.parties.filter((p) => p.doing === doing && p.pen === pen)
const freeSlot = (taken: readonly Party[]): number => {
  for (let k = 0; ; k++) if (!taken.some((p) => p.slot === k)) return k
}

const think = (run: Run, p: Party, thought: Thought): void => {
  p.thought = thought
  p.thoughtAt = run.tick
  if (thought !== 'home') run.today.thoughts[thought] = (run.today.thoughts[thought] ?? 0) + p.size
}

/** Whether those who came for a pen got to see it: its word for the next. */
function answer(run: Run, p: Party, saw: boolean): void {
  if (p.answered) return
  p.answered = true
  const d = run.draw.get(p.came)
  if (d) d.word += ((saw ? 1 : 0) - d.word) / RUN_DRAW.memory
}

function goHome(run: Run, p: Party, thought: Thought = 'home'): void {
  p.doing = 'walk'
  p.stroll = undefined
  p.play = undefined
  p.pen = -1
  think(run, p, thought)
}

function giveUp(run: Run, p: Party, why: GaveUp): void {
  const pen = p.pen
  if (rideById(run.park, pen)) p.missed = pen
  if (pen === p.came) {
    penDay(run.today, pen).gaveUp[why] += p.size
    answer(run, p, false)
    tell(run, { kind: 'gaveUp', pen, why })
  }
  // One pen missed is not the day lost, while their legs last.
  const next = nextSight(run, p, pen)
  if (next) {
    p.doing = 'walk'
    p.pen = next.pen
    think(run, p, why)
  } else goHome(run, p, why)
}

/** Ticks people stay out longer on a lit way (R300). */
const later = (run: Run, way?: Pick<Furnished, 'lit'> & { readonly pen?: number }): number => (way?.lit || (way?.pen !== undefined && eveningLit(run, way.pen)) ? SCENERY_DOES.litTicks : 0)
/** Whether so many cells can still be walked, with a look on the way, before night falls. */
const byDark = (run: Run, cells: number, way?: Pick<Furnished, 'lit'> & { readonly pen?: number }): boolean => ofDay(run.tick) + cells * RUN_GUESTS.ticksACell + RUN_GUESTS.lookTicks[2] <= OPEN_TICKS + later(run, way)

/** Where a party goes home to; the way in where its own door is no longer on a path. */
const homeOf = (run: Run, p: Party): number => (isPath(run.park.kind[p.home]!) ? p.home : gateOf(run.park))

/** Why a party would not ride that one. */
const offRide = (run: Run, p: Party, ride: number): 'tame' | 'wild' | null => putOff(run, p, readingOf(run.park, ride)!.thrill, rideById(run.park, ride)!.kind === 'coaster')

/** What a party would see next: near, well thought of, not seen yet, and within its legs with the way home kept. */
function nextSight(run: Run, p: Party, not = -1): Sight | null {
  if (p.wants <= 0) return null
  const gate = stepsTo(run.park, homeOf(run, p))
  let best: Sight | null = null, bestW = 0
  for (const s of sightsIn(run)) {
    if (s.pen === not || p.seen.includes(s.pen) || run.shut.has(s.pen) || ofDay(run.tick) >= CLOSES + later(run, s)) continue
    if (s.line && (s.pen === p.missed || offRide(run, p, s.pen))) continue
    const d = stepsTo(run.park, s.front)[p.at]!
    if (d < 0 || p.legs < d + gate[s.front]! || !byDark(run, d + gate[s.front]!, s) || (s.line && !boardsIn(run, s.pen, d * RUN_GUESTS.ticksACell))) continue
    const w = (s.guests / (d + 4)) * (0.6 + 0.8 * roll(run, `party:${p.id}:${p.seen.length}:${s.pen}`))
    if (w > bestW) { bestW = w; best = s }
  }
  return best
}

/** At a pen's platform: up to look, or into the line. */
function reach(run: Run, p: Party, s: Sight): void {
  if (run.shut.has(s.pen) || run.escape?.case.pens.includes(s.pen)) return giveUp(run, p, 'shut')
  if (s.line) {
    const line = rideById(run.park, s.pen)
    const got = line ? joinTour(run, p, line) : 'shut'
    if (got !== 'waits') giveUp(run, p, got)
    return
  }
  const looking = standing(run, s.pen, 'look')
  if (looking.length < s.room) {
    p.slot = freeSlot(looking)
    p.doing = 'look'
    p.until = run.tick + RUN_GUESTS.lookTicks[s.stars]!
  } else {
    p.slot = freeSlot(standing(run, s.pen, 'wait'))
    p.doing = 'wait'
    p.until = run.tick + RUN_GUESTS.patience
  }
}

/** A look over: what they thought of it, what they bought, and what next. */
function looked(run: Run, p: Party, s: Sight): void {
  const day = penDay(run.today, s.pen)
  day.looked += p.size
  p.seen.push(s.pen)
  p.wants--
  const theirs = s.pen === p.came && !p.answered
  if (theirs) answer(run, p, true)
  // The zoo's stalls take a little after each look; on the island a guest pays once, for what it came for.
  const m = pays(p) * p.size * (s.feeM === undefined ? RUN_MONEY.treatM[s.stars]! : theirs ? s.feeM : 0)
  day.earnedM += m
  p.spentM += m
  if (m > 0) pay(run, m, s.front)
  think(run, p, s.lack === 'bowl' ? 'hungry' : s.lack === 'eye' ? 'works' : s.nth > 1 ? 'same' : 'lovely')
  const next = nextSight(run, p)
  p.doing = 'walk'
  p.pen = next ? next.pen : -1
}

const onFoot = (run: Run, p: Party): boolean => p.walksTill !== undefined && run.tick < p.walksTill

/** Off the cabin at the end of a ride taken for the ride: what they say of it, and what next. */
function rode(run: Run, p: Party): void {
  const { line } = p.ride!
  p.ride = undefined
  p.seen.push(line)
  p.wants--
  if (line === p.came) answer(run, p, true)
  const r = readingOf(run.park, line)
  think(run, p, r && r.fareM > r.worthM * 1.2 ? 'dear' : r?.worst?.mark === 'works' && p.id % 3 === 0 ? 'works' : 'rode')
  p.about = line
  const next = nextSight(run, p)
  p.pen = next ? next.pen : -1
  p.stroll = strolls(run, p, next)
}

/** Ticks a party can stay where it is and still see what is next, `to` or its way home, before dark. */
function spareFor(run: Run, p: Party, to: Sight | null): number {
  const home = stepsTo(run.park, homeOf(run, p)), walk = to ? Math.max(0, stepsTo(run.park, to.front)[p.at]!) + home[to.front]! : home[p.at]!
  return (to ? OPEN_TICKS + later(run, to) - RUN_GUESTS.lookTicks[2] : CLOSES) - ofDay(run.tick) - walk * RUN_GUESTS.ticksACell
}
/** Off a ride a party goes about in what the player has laid by its stairs, or watches the next one go: not at once on to the next pen. */
function strolls(run: Run, p: Party, to: Sight | null): Stroll | undefined {
  const s = strollFor(run.park, p.at, p.id, spareFor(run, p, to))
  if (!s) return undefined
  p.doing = 'rest'
  p.seat = -1
  p.until = run.tick + s.ticks
  // Each thing it goes to has been looked at by that many more, though no walk leads by it.
  for (const id of s.pieces) if (!p.used.includes(id)) { p.used.push(id); run.used.set(id, (run.used.get(id) ?? 0) + p.size) }
  return { from: run.tick, pieces: s.pieces }
}

/** Sets a party walking from where it stands: along the way to its pen, or home. Gone once at the gate. */
function setOut(run: Run, p: Party): boolean {
  const { park } = run
  const gate = homeOf(run, p)
  if (p.ride?.done) { rode(run, p); if (p.stroll) return true }
  if (!isPath(park.kind[p.at]!)) {
    // The path was taken up under them: over the grass to the nearest there is.
    let to = gate, d = Infinity
    for (let c = 0; c < N; c++) if (isPath(park.kind[c]!) && cheb(c, p.at) < d) { d = cheb(c, p.at); to = c }
    p.to = to
    p.step = 0
    p.of = Math.max(1, d) * RUN_GUESTS.ticksACell
    return true
  }
  const home = stepsTo(park, gate, onFoot(run, p))
  let sight = p.pen < 0 ? null : sightsIn(run).find((s) => s.pen === p.pen) ?? null
  if (p.pen >= 0 && !sight) giveUp(run, p, 'shut')
  else if (sight && ofDay(run.tick) >= CLOSES + later(run, sight)) goHome(run, p)
  else if (sight && p.at !== sight.front && p.legs <= home[p.at]!) giveUp(run, p, 'far')
  sight = p.pen < 0 ? null : sightsIn(run).find((s) => s.pen === p.pen) ?? null
  if (sight && p.at === sight.front) { reach(run, p, sight); return true }
  if (sight) {
    // A platform on the way, not seen yet: half of them stop.
    const by = sightsIn(run).find((s) => s.front === p.at && s.pen !== p.pen && s.pen !== p.missed && !p.seen.includes(s.pen) && !run.shut.has(s.pen))
    const off = by?.line ? offRide(run, p, by.pen) : null
    if (by && off) { if (p.about !== by.pen) { p.about = by.pen; think(run, p, off) } }
    else if (by?.line) {
      if (roll(run, `party:${p.id}:by:${by.pen}`) < RUN_GUESTS.stopsOnTheWay && p.wants > 1 && boardsIn(run, by.pen, 0)) {
        const theirs = p.pen
        p.pen = by.pen
        reach(run, p, by)
        p.wants = Math.max(p.wants, 2)
        p.theirs = theirs
        return true
      }
    } else if (by && standing(run, by.pen, 'look').length < by.room && roll(run, `party:${p.id}:by:${by.pen}`) < RUN_GUESTS.stopsOnTheWay && p.wants > 1) {
      // They came for another: the one here is looked at in passing, and theirs next.
      const theirs = p.pen
      p.pen = by.pen
      reach(run, p, by)
      p.wants = Math.max(p.wants, 2)
      p.theirs = theirs
      return true
    }
  }
  const field = sight ? stepsTo(park, sight.front, onFoot(run, p)) : home
  if (!sight && p.at === gate) return false
  const to = nextCell(field, p.at, p.id)
  if (to < 0) {
    const hop = joinHop(run, p, field)
    if (hop === 'waits') return true
    // Too many wait already: the same way on their own feet.
    if (hop === 'walks') { p.walksTill = run.tick + LINE_CARRIES.walksOn; return setOut(run, p) }
    if (!sight) return false
    giveUp(run, p, 'shut')
    return true
  }
  p.to = to
  p.step = 0
  p.of = p.thought === 'scared' ? RUN_GUESTS.runTicks : ofDay(run.tick) >= CLOSES ? RUN_GUESTS.hurryTicks : RUN_GUESTS.ticksACell
  return true
}
/**
 * What the player set by the walk (R300), as a party comes past it: what is worth seeing is looked at once a kind, a stall
 * sells once a visit, and whoever has walked long enough sits down. True: they have sat down here.
 */
function passes(run: Run, p: Party): boolean {
  const by = alongOf(run.park).by.get(p.at)
  if (!by || p.thought === 'scared') return false
  // Each party counts once at a piece, however often it sits there on its way out and back.
  const use = (id: number): void => {
    if (p.used.includes(id)) return
    p.used.push(id)
    run.used.set(id, (run.used.get(id) ?? 0) + p.size)
  }
  // R349: a statue of what happened just here is stopped at, each once.
  const spot = by.worth.find((w) => w.what === 'statue' && !p.used.includes(w.id) && stopsFor(run.park, run.park.decor!.find((d) => d.id === w.id)!).has(p.at))?.id
  // One with his own words on it is read before anything beside it is looked at, though they have seen a statue already (R362).
  const plate = by.worth.find((w) => !p.used.includes(w.id) && run.park.decor!.find((d) => d.id === w.id)!.plate)?.id
  for (const { what, id } of by.worth) {
    if (p.pretty.includes(what)) continue
    p.pretty.push(what)
    p.piece = id
    use(id)
    if (p.thought !== 'pretty' && run.tick - p.thoughtAt > SCENERY_DOES.restTicks) think(run, p, 'pretty')
  }
  if (plate !== undefined) { use(plate); p.piece = plate; if (p.thought !== 'pretty' || run.tick > p.thoughtAt) think(run, p, 'pretty') }
  if (by.stall.length && !p.bought) {
    p.bought = true
    use(by.stall[0]!)
    const m = p.size * SCENERY_DOES.stallM
    p.spentM += m
    pay(run, m, p.at)
  }
  if (spot !== undefined && ofDay(run.tick) < CLOSES) {
    use(spot)
    p.piece = spot
    if (run.tick - p.thoughtAt > SCENERY_DOES.restTicks) think(run, p, 'pretty')
    // They stop before it and tell each other; their legs have nothing of it.
    p.doing = 'rest'
    p.seat = spot
    p.until = run.tick + Math.max(1, Math.min(MOMENT.stopTicks, spareFor(run, p, sightsIn(run).find((s) => s.pen === p.pen) ?? null)))
    return true
  }
  // What is built for one with something of his own to do is tried by some of those who come past, each once, while no others are at it; their legs have nothing of it.
  const tried = ofDay(run.tick) < CLOSES ? by.rest.find((id) => (p.id + id) % FOLK_USED.every === 0 && !p.used.includes(id) && isFolkThing(run.park.decor!.find((d) => d.id === id)!.kind) && !run.parties.some((q) => q.doing === 'rest' && q.seat === id)) : undefined
  if (tried !== undefined) {
    use(tried)
    p.doing = 'rest'
    p.seat = tried
    p.until = run.tick + Math.max(1, Math.min(FOLK_USED.ticks, spareFor(run, p, sightsIn(run).find((s) => s.pen === p.pen) ?? null)))
    return true
  }
  if (!by.rest.length || p.since < SCENERY_DOES.restEvery || ofDay(run.tick) >= CLOSES) return false
  // Round a telescope there is room for a few; whoever finds it taken goes on to the next place.
  const free = by.rest.filter((id) => !isFolkThing(run.park.decor!.find((d) => d.id === id)!.kind) || run.parties.reduce((n, q) => n + (q.doing === 'rest' && q.seat === id ? 1 : 0), 0) < FOLK_USED.most)
  if (!free.length) return false
  const seat = free[p.id % free.length]!
  if (!by.stall.includes(seat)) use(seat)
  p.doing = 'rest'
  p.seat = seat
  p.since = 0
  p.legs += SCENERY_DOES.restLegs
  // With the light going they only catch their breath: what is left of the day once they have been there and home.
  const to = p.pen < 0 ? null : sightsOf(run.park).find((s) => s.pen === p.pen), home = stepsTo(run.park, gateOf(run.park))
  const walk = to ? Math.max(0, stepsTo(run.park, to.front)[p.at]!) + home[to.front]! : home[p.at]!
  const spare = OPEN_TICKS + later(run, to ?? undefined) - ofDay(run.tick) - walk * RUN_GUESTS.ticksACell - RUN_GUESTS.lookTicks[2]
  p.until = run.tick + Math.max(1, Math.min(SCENERY_DOES.restTicks, spare))
  return true
}

/** Past something to play on with a child, once a visit (R439): nothing is earned by it and nothing said. True: they have stopped here. */
function plays(run: Run, p: Party): boolean {
  if (p.played || p.thought === 'scared' || childrenOf(p.size) === 0 || ofDay(run.tick) >= CLOSES) return false
  const turn = playFor(run, p, spareFor(run, p, sightsIn(run).find((s) => s.pen === p.pen) ?? null))
  if (!turn) return false
  p.doing = 'rest'
  p.seat = turn.piece
  p.play = turn.play
  p.until = turn.until
  p.since = 0
  return true
}

/** Every party a tick on. */
export function walkTick(run: Run): void {
  // Whoever is still about at the darkest hour is seen home by the keepers, unseen.
  if (ofDay(run.tick) === OPEN_TICKS + (RUN_CLOCK.nightTicks >> 1)) { run.parties = []; return }
  const gone = new Set<Party>()
  for (const p of run.parties) {
    if (p.doing === 'ride') continue
    if (p.doing === 'wait' && p.ride) {
      if (run.tick < p.until) continue
      const { tour } = p.ride
      p.ride = undefined
      p.doing = 'walk'
      // Tired of waiting: the rest on their own feet, or something else than a ride.
      if (!tour) p.walksTill = run.tick + LINE_CARRIES.walksOn
      else { giveUp(run, p, 'full'); const { theirs } = p; if (theirs !== undefined) { p.theirs = undefined; p.pen = theirs } }
    }
    if (p.ride?.done && p.theirs !== undefined) {
      const { theirs } = p
      p.theirs = undefined
      rode(run, p)
      if (!p.seen.includes(theirs)) p.pen = theirs
      if (p.stroll) continue
    }
    if (p.doing === 'look') {
      if (run.tick < p.until) continue
      const s = sightsIn(run).find((x) => x.pen === p.pen)
      const { theirs } = p
      if (s) looked(run, p, s)
      else giveUp(run, p, 'shut')
      if (theirs !== undefined) {
        p.theirs = undefined
        if (!p.seen.includes(theirs)) p.pen = theirs
      }
    } else if (p.doing === 'wait') {
      const s = sightsIn(run).find((x) => x.pen === p.pen)
      if (!s) giveUp(run, p, 'shut')
      else if (standing(run, p.pen, 'look').length < s.room && !standing(run, p.pen, 'wait').some((q) => q.slot < p.slot)) reach(run, p, s)
      else if (run.tick >= p.until) giveUp(run, p, 'full')
      if ((p.doing as Party['doing']) !== 'walk') continue
    } else if (p.at !== p.to) {
      if (++p.step < p.of) continue
      p.at = p.to
      p.legs--
      p.since++
      // Once at each cell, not again on its way back (play-run-3: "157 this way" of 90 in the zoo).
      if (!p.trod.includes(p.at)) { p.trod.push(p.at); run.passed[p.at]! += p.size }
      if (passes(run, p) || plays(run, p)) continue
    } else if (p.doing === 'rest') {
      if (run.tick < p.until) continue
      p.doing = 'walk'
      if (p.play) { p.play = undefined; p.played = true }
      // What they say of it as they go on.
      const last = p.stroll?.pieces.at(-1), kind = run.park.decor?.find((d) => d.id === last)?.kind, what = kind === 'flowers' ? 'garden' : (SCENERY_DOES.worth as readonly string[]).includes(kind ?? '') ? (kind as Worth) : null
      if (what && last !== undefined && p.thought === 'rode') {
        p.pretty.push(what)
        p.piece = last
        think(run, p, 'pretty')
      }
      p.stroll = undefined
    }
    if (!setOut(run, p)) gone.add(p)
  }
  if (gone.size) run.parties = run.parties.filter((p) => !gone.has(p))
}

/** Everyone near an animal that is out turns for the gate, and those at its platform. */
export function scatter(run: Run, front: number, cells: number): void {
  const f = stepsTo(run.park, front)
  for (const p of run.parties) {
    if (p.doing === 'ride' || p.pen < 0 || f[p.at]! < 0 || f[p.at]! > cells) continue
    if (p.pen === p.came || p.theirs === p.came) answer(run, p, false)
    p.theirs = undefined
    goHome(run, p, 'scared')
  }
}

