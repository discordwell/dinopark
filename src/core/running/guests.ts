/**
 * The guests of the running day (R246): parties who come for a pen, walk the paths to it, stand at its platform or in
 * the line for it, spend, go on to what else is near while their legs last, and go home. They come in the numbers the
 * pens' stars promise (frontback/rules.ts), reached over the hours after a pen opens, less what those who came for a
 * pen and never saw it told the rest.
 */
import { RUN_CLOCK, RUN_CLOSING, RUN_DRAW, RUN_GUESTS, RUN_MONEY, RUN_OFFERS } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { reading } from '../frontback/hand.ts'
import { leaseMonth } from '../frontback/move.ts'
import { cheb, isPath, N } from '../frontback/park.ts'
import { ARRIVAL_SHARE, CLOSES, GATE_TO, OPEN_TICKS, ofDay } from './clock.ts'
<<<<<<< HEAD
import { gateOf, nextCell, reachShare, sightsOf, stepsTo, wordShare, type Sight } from './sights.ts'
import { lineById, readLines } from '../frontback/line.ts'
import { joinHop, joinTour, putOff } from './ride.ts'
=======
import { gateOf, nextCell, reachShare, sightsIn, sightsOf, stepsTo, wordShare, type Sight } from './sights.ts'
>>>>>>> origin/main
import { pay, penDay, tell, type GaveUp, type Party, type Run, type Thought } from './state.ts'

const roll = (run: Run, label: string): number => createRng(run.seed).fork(label).next()

/** The share of its draw the zoo keeps while it stays on after the island is named (RUN_CLOSING); all of it before. */
export function staysOn(run: Run): number {
  if (!run.move || !run.move.said.includes('lease')) return 1
  const lease = leaseMonth(run.move), { month } = run.move, told = run.goodbye
  const fades = (from: number, to: number, a: number): number => a * Math.max(0, to - from)
  const left = 1 - fades(lease, told ?? month, RUN_CLOSING.fadesAMonth) - (told === null ? 0 : fades(told, month, RUN_CLOSING.afterGoodbye))
  return Math.max(RUN_CLOSING.least, left) + (told === month ? RUN_CLOSING.goodbye : 0)
}

/** What people say of the last escape: 1 when nobody speaks of it, less while they tell of the hurt, more after one well handled (RUN_TALK). */
export function talkNow(run: Run): number {
  const { talk } = run
  return talk ? 1 + talk.share * Math.max(0, 1 - (run.tick - talk.from) / talk.ticks) : 1
}
/** The share of what its pens promise that the zoo draws now. */
export const pull = (run: Run): number => staysOn(run) * talkNow(run) * (run.tick < run.buses ? 1 + RUN_OFFERS.buses : 1)
/** The share a pen draws of what its stars promise: more once it has been in the films. */
export const fameOf = (run: Run, pen: number): number => { const f = run.fame.get(pen); return f && run.tick >= f.from ? 1 + f.share : 1 }

/** Moves each pen's draw a tick toward its promise, and counts the promise in the day. */
export function drawTick(run: Run): void {
  const sights = sightsOf(run.park)
  const share = pull(run)
  for (const s of sights) {
    let d = run.draw.get(s.pen)
    if (!d) run.draw.set(s.pen, (d = { now: s.guests * RUN_DRAW.first, word: 1 }))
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

/** The gate: those the draw owes come in, a party at a time. */
export function arrivals(run: Run): void {
  const t = ofDay(run.tick)
  if (t > GATE_TO) return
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
export function enters(run: Run, p: Pick<Party, 'id' | 'size' | 'home' | 'came' | 'wants' | 'legs'>): Party {
  const party: Party = { ...p, at: p.home, to: p.home, step: 0, of: 1, doing: 'walk', until: 0, slot: 0, pen: p.came, answered: false, seen: [], spentM: 0, thought: null, thoughtAt: 0 }
  run.parties.push(party)
  const half = Math.floor((ofDay(run.tick) * 2) / RUN_CLOCK.hourTicks)
  run.today.guests += p.size
  run.today.byHalf[half] = (run.today.byHalf[half] ?? 0) + p.size
  return party
}

function comeIn(run: Run, size: number): void {
  const id = run.nextParty++
  run.owed -= size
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
  let came = pick(sights)
  const legs = least + rng.int(most - least + 1)
  const wants = RUN_GUESTS.wants[rng.int(RUN_GUESTS.wants.length)]!
  const steps = home[came.front]!
  // Late in the day they come for what they can be home from by dark; a pen beyond their legs, or beyond any day, is
  // one they came for all the same, and miss.
  const beyond = legs < 2 * steps || reachShare(steps) === 0
  if (!beyond && !byDark(run, 2 * steps)) {
    const early = sights.filter((s) => byDark(run, 2 * home[s.front]!))
    if (early.length) came = pick(early)
  }
  const p = enters(run, { id, size, home: gate, came: came.pen, wants, legs })
  if (reading(run.park).breaches.length === 0) run.today.counted += size
  p.spentM += size * RUN_MONEY.gateM
  pay(run, size * RUN_MONEY.gateM, gate)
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
  p.pen = -1
  think(run, p, thought)
}

function giveUp(run: Run, p: Party, why: GaveUp): void {
  const pen = p.pen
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

/** Whether so many cells can still be walked, with a look on the way, before night falls. */
const byDark = (run: Run, cells: number): boolean => ofDay(run.tick) + cells * RUN_GUESTS.ticksACell + RUN_GUESTS.lookTicks[2] <= OPEN_TICKS

/** Where a party goes home to; the way in where its own door is no longer on a path. */
const homeOf = (run: Run, p: Party): number => (isPath(run.park.kind[p.home]!) ? p.home : gateOf(run.park))

/** What a party would see next: near, well thought of, not seen yet, and within its legs with the way home kept. */
function nextSight(run: Run, p: Party, not = -1): Sight | null {
  if (p.wants <= 0 || ofDay(run.tick) >= CLOSES) return null
  const gate = stepsTo(run.park, homeOf(run, p))
  let best: Sight | null = null, bestW = 0
  for (const s of sightsIn(run)) {
    if (s.pen === not || p.seen.includes(s.pen) || run.shut.has(s.pen)) continue
    if (s.line && putOff(run, p, readLines(run.park).get(s.pen)!.thrill)) continue
    const d = stepsTo(run.park, s.front)[p.at]!
    if (d < 0 || p.legs < d + gate[s.front]! || !byDark(run, d + gate[s.front]!)) continue
    const w = (s.guests / (d + 4)) * (0.6 + 0.8 * roll(run, `party:${p.id}:${p.seen.length}:${s.pen}`))
    if (w > bestW) { bestW = w; best = s }
  }
  return best
}

/** At a pen's platform: up to look, or into the line. */
function reach(run: Run, p: Party, s: Sight): void {
  if (run.shut.has(s.pen) || run.escape?.case.pens.includes(s.pen)) return giveUp(run, p, 'shut')
  if (s.line) {
    const line = lineById(run.park, s.pen)
    if (!line || !joinTour(run, p, line)) giveUp(run, p, 'shut')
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
  const m = p.size * (s.feeM === undefined ? RUN_MONEY.treatM[s.stars]! : theirs ? s.feeM : 0)
  day.earnedM += m
  p.spentM += m
  if (m > 0) pay(run, m, s.front)
  think(run, p, s.lack === 'bowl' ? 'hungry' : s.lack === 'eye' ? 'works' : s.nth > 1 ? 'same' : 'lovely')
  const next = nextSight(run, p)
  p.doing = 'walk'
  p.pen = next ? next.pen : -1
}

/** Off the cabin at the end of a ride taken for the ride: what they say of it, and what next. */
function rode(run: Run, p: Party): void {
  const { line } = p.ride!
  p.ride = undefined
  p.seen.push(line)
  p.wants--
  if (line === p.came) answer(run, p, true)
  const r = readLines(run.park).get(line)
  think(run, p, r && r.fareM > r.worthM * 1.1 ? 'dear' : r?.worst?.mark === 'works' && r.view < 4 ? 'works' : 'rode')
  p.about = line
  const next = nextSight(run, p)
  p.pen = next ? next.pen : -1
}

/** Sets a party walking from where it stands: along the way to its pen, or home. Gone once at the gate. */
function setOut(run: Run, p: Party): boolean {
  const { park } = run
<<<<<<< HEAD
  const gate = gateOf(park)
  if (p.ride?.done) rode(run, p)
=======
  const gate = homeOf(run, p)
>>>>>>> origin/main
  if (!isPath(park.kind[p.at]!)) {
    // The path was taken up under them: over the grass to the nearest there is.
    let to = gate, d = Infinity
    for (let c = 0; c < N; c++) if (isPath(park.kind[c]!) && cheb(c, p.at) < d) { d = cheb(c, p.at); to = c }
    p.to = to
    p.step = 0
    p.of = Math.max(1, d) * RUN_GUESTS.ticksACell
    return true
  }
<<<<<<< HEAD
  const home = stepsTo(park, gate, p.onFoot)
  let sight = p.pen < 0 ? null : sightsOf(park).find((s) => s.pen === p.pen) ?? null
=======
  const home = stepsTo(park, gate)
  let sight = p.pen < 0 ? null : sightsIn(run).find((s) => s.pen === p.pen) ?? null
>>>>>>> origin/main
  if (p.pen >= 0 && !sight) giveUp(run, p, 'shut')
  else if (sight && ofDay(run.tick) >= CLOSES) goHome(run, p)
  else if (sight && p.at !== sight.front && p.legs <= home[p.at]!) giveUp(run, p, 'far')
  sight = p.pen < 0 ? null : sightsIn(run).find((s) => s.pen === p.pen) ?? null
  if (sight && p.at === sight.front) { reach(run, p, sight); return true }
  if (sight) {
    // A platform on the way, not seen yet: half of them stop.
<<<<<<< HEAD
    const by = sightsOf(park).find((s) => s.front === p.at && s.pen !== p.pen && !p.seen.includes(s.pen) && !run.shut.has(s.pen))
    const off = by?.line ? putOff(run, p, readLines(park).get(by.pen)!.thrill) : null
    if (by && off) { if (p.about !== by.pen) { p.about = by.pen; think(run, p, off) } }
    else if (by?.line) {
      if (roll(run, `party:${p.id}:by:${by.pen}`) < RUN_GUESTS.stopsOnTheWay && p.wants > 1) {
        const theirs = p.pen
        p.pen = by.pen
        reach(run, p, by)
        p.wants = Math.max(p.wants, 2)
        detours.set(p, theirs)
        return true
      }
    } else if (by && standing(run, by.pen, 'look').length < by.room && roll(run, `party:${p.id}:by:${by.pen}`) < RUN_GUESTS.stopsOnTheWay && p.wants > 1) {
=======
    const by = sightsIn(run).find((s) => s.front === p.at && s.pen !== p.pen && !p.seen.includes(s.pen) && !run.shut.has(s.pen))
    if (by && standing(run, by.pen, 'look').length < by.room && roll(run, `party:${p.id}:by:${by.pen}`) < RUN_GUESTS.stopsOnTheWay && p.wants > 1) {
>>>>>>> origin/main
      // They came for another: the one here is looked at in passing, and theirs next.
      const theirs = p.pen
      p.pen = by.pen
      reach(run, p, by)
      p.wants = Math.max(p.wants, 2)
      detours.set(p, theirs)
      return true
    }
  }
  const field = sight ? stepsTo(park, sight.front, p.onFoot) : home
  if (!sight && p.at === gate) return false
  const to = nextCell(field, p.at, p.id)
  if (to < 0) {
    if (joinHop(run, p, field)) return true
    if (!sight) return false
    giveUp(run, p, 'shut')
    return true
  }
  p.to = to
  p.step = 0
  p.of = p.thought === 'scared' ? RUN_GUESTS.runTicks : ofDay(run.tick) >= CLOSES ? RUN_GUESTS.hurryTicks : RUN_GUESTS.ticksACell
  return true
}
/** A party looking at a platform on its way: the pen it goes on to. */
const detours = new WeakMap<Party, number>()

/** The path cells a party has walked today: it counts once at each, not again on its way back (play-run-3: "157 this way" of 90 in the zoo). */
const trodden = new WeakMap<Party, Set<number>>()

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
      if (!tour) p.onFoot = true
      else { giveUp(run, p, 'full'); const theirs = detours.get(p); if (theirs !== undefined) { detours.delete(p); p.pen = theirs } }
    }
    if (p.ride?.done && detours.has(p)) {
      const theirs = detours.get(p)!
      detours.delete(p)
      rode(run, p)
      if (!p.seen.includes(theirs)) p.pen = theirs
    }
    if (p.doing === 'look') {
      if (run.tick < p.until) continue
      const s = sightsIn(run).find((x) => x.pen === p.pen)
      const theirs = detours.get(p)
      if (s) looked(run, p, s)
      else giveUp(run, p, 'shut')
      if (theirs !== undefined) {
        detours.delete(p)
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
      const trod = trodden.get(p) ?? new Set<number>()
      if (!trod.has(p.at)) run.passed[p.at]! += p.size
      trodden.set(p, trod.add(p.at))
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
    if (p.pen === p.came || detours.get(p) === p.came) answer(run, p, false)
    detours.delete(p)
    goHome(run, p, 'scared')
  }
}

/** Everyone inside is sent home (the control screen's Evacuate): the zoo is empty until the next come in. */
export function sendHome(run: Run): void {
  for (const p of run.parties) {
    if (p.pen < 0) continue
    detours.delete(p)
    // Whoever hangs over it all is brought down first.
    if (p.doing === 'ride') p.to = p.at
    p.ride = undefined
    goHome(run, p, 'scared')
  }
}
