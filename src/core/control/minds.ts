/**
 * What an animal that is out does next: one plain rule for each nature (data/control.ts), so that whoever has seen it once knows it. A
 * hunter goes for the nearest person it can reach. The tyrant goes for the most people, and for men who fire at it. A quiet one goes to
 * where people are, and bolts when it is pressed or frightened. A runner makes for the way out. Whom it is after and when it has him is
 * said by forecast.ts, from the same rules.
 */
import { GATES, HUNT, KEEPERS, QUIET, RUNNER, TYRANT, ticks } from '../data/control.ts'
import { faultOf } from './fault.ts'
import { breakGate, gateBefore } from './gateWork.ts'
import { FINE, SITE_X, SITE_Y, clear, far, goes, lengthOf, squareAt, toward, wayTo, type Shun, type Spot } from './ground.ts'
import { about, armed, goOn, goTo, groundFor, hunts, onFoot, sees, turnTo, walkerOf, type Beast, type Escape, type Guest, type Unit } from './state.ts'

/** Twenty-four steps round the compass, written out so every machine has the same ones. */
const S = [0, 0.2588, 0.5, 0.7071, 0.866, 0.9659, 1]
export const DIRECTIONS: readonly Spot[] = Array.from({ length: 24 }, (_, i) => {
  const at = (n: number): number => { const k = ((n % 24) + 24) % 24; return k <= 6 ? S[k]! : k <= 12 ? S[12 - k]! : k <= 18 ? -S[k - 12]! : -S[24 - k]! }
  return { x: at(i + 6), y: at(i) }
})

const set = (e: Escape, b: Beast, mood: Beast['mood'], seconds = 0): void => {
  b.mood = mood
  b.until = e.tick + ticks(seconds)
  b.way = []
  b.goal = null
  b.pace = 0
}
/** After somebody, and the way to him looked for at once: with none the red number said 0.0 of one three hundred metres off, for a third of a second (the great evening, 2026-12-27). */
const hunt = (e: Escape, b: Beast): void => { set(e, b, 'hunt'); b.thinkAt = e.tick; thinks(e, b) }
const call = (e: Escape, b: Beast, why: 'startle' | 'charge'): void => void e.events.push({ kind: 'call', at: b.at, beast: b.id, why })
const goesHome = (e: Escape, b: Beast, why: 'nobody' | 'enough'): void => { b.homeFor = why; set(e, b, 'in') }

function kill(e: Escape, b: Beast, g: Guest): void {
  g.mood = 'dead'
  g.way = []
  b.had++
  e.killed++
  e.deaths.push(faultOf(e, b))
  if (!b.marked) { b.mark = g.at; b.marked = true }
  e.events.push({ kind: 'killed', at: g.at, beast: b.id, guest: g.id })
}

/** One tick of one animal. */
export function mind(e: Escape, b: Beast): void {
  if (b.fate !== null || b.mood === 'asleep') { b.pace = 0; return }
  // The keepers walk it (crew.ts).
  if (b.mood === 'follow') return
  if (b.mood === 'in') { if (goTo(e, b, far(b.at, b.gate) < 26 ? b.home : b.out, b.wild.walk * 1.2, walkerOf(b), 3, b.pen) && far(b.at, b.home) < 4) b.fate = 'home'; return }
  if (b.mood === 'wake') {
    b.pace = 0
    if (hunts(b)) thinks(e, b)
    if (e.tick >= b.until) { if (hunts(b)) { hunt(e, b); call(e, b, 'charge') } else set(e, b, 'away', RUNNER.runs) }
    return
  }
  if (b.wild.nature === 'grazer') quiet(e, b)
  else if (b.wild.nature === 'runner') runner(e, b)
  else hunter(e, b)
}

// ---------------------------------------------------------------- the hunter, and the tyrant

/** Metres of way to whom it is after. */
export const leftOf = (b: Beast): number => lengthOf(b.at, b.way)
/** How fast it goes for him from so far off. */
export const paceFrom = (b: Beast, metres: number): number => (metres < HUNT.runsM ? b.wild.run : b.wild.walk)

function hunter(e: Escape, b: Beast): void {
  const tyrant = b.wild.nature === 'tyrant', full = b.had >= (tyrant ? TYRANT.enough : HUNT.enough)
  if (b.mood === 'over') {
    b.pace = 0
    // Whom it goes for next is settled while it is over this one, and shown.
    if (!full) thinks(e, b)
    if (e.tick < b.until) return
    if (full) return goesHome(e, b, 'enough')
    hunt(e, b)
  }
  if (b.mood === 'charge') return charge(e, b)
  if (b.mood === 'held') {
    b.pace = 0
    if (e.tick < b.until) return
    breakGate(e, b.preyUnit)
    b.preyUnit = -1
    hunt(e, b)
  }
  // Whoever it was after is in a house, or another's: it turns to the next at once.
  if (b.prey >= 0 && !about(e.guests[b.prey]!)) b.thinkAt = e.tick
  thinks(e, b)
  const g = b.prey >= 0 ? e.guests[b.prey]! : null
  if (!g || !about(g)) {
    b.prey = -1
    b.pace = 0
    if (++b.idle > ticks(HUNT.bores)) goesHome(e, b, 'nobody')
    return
  }
  b.idle = 0
  // The last steps go straight at him, wherever he runs.
  if (far(b.at, g.at) < 14 && clear(e.closed, b.at, g.at)) b.way = [g.at]
  if (tyrant) {
    const gate = gateBefore(e, b.at, b.way)
    if (gate >= 0) { set(e, b, 'held', GATES.holds); b.preyUnit = gate; turnTo(b, e.gates[gate]!.at); call(e, b, 'charge'); return }
  }
  goOn(e, b, paceFrom(b, leftOf(b)), walkerOf(b))
  if (far(b.at, g.at) < b.wild.reach) { kill(e, b, g); set(e, b, 'over', HUNT.over); b.prey = -1 }
}

const thinks = (e: Escape, b: Beast): void => { if (e.tick >= b.thinkAt) { b.thinkAt = e.tick + ticks(HUNT.thinks); choose(e, b, b.wild.nature === 'tyrant') } }
/** Whom it has in view as it stands at its gate, before its first tick: the screen can be pressed by then, and what stands on it is so (2027-01-02). */
export const looksRound = (e: Escape, b: Beast): void => { if (hunts(b)) choose(e, b, b.wild.nature === 'tyrant') }
/** Whom it goes for: a hunter for the nearest by the way it has to go, the tyrant for the nearest of the most people. It stays with him unless another is a good deal nearer. */
function choose(e: Escape, b: Beast, tyrant: boolean): void {
  const ground = groundFor(e, b), who = walkerOf(b), others = new Set(e.beasts.filter((o) => o !== b && o.fate === null && o.mood === 'hunt').map((o) => o.prey))
  const here = e.guests.filter(about)
  /** Metres it counts to one of them, over a real or a straight way of `m`. */
  const counts = (g: Guest, m: number): number => m * (g.mood === 'run' ? HUNT.runner : g.mood === 'freeze' ? HUNT.still : g.mood === 'hide' && !g.way.length ? HUNT.hidden : 1) * (g.id === b.prey ? HUNT.turns : 1) * (others.has(g.id) ? 1.6 : 1)
  const crowd = (g: Guest): number => here.filter((o) => far(o.at, g.at) < TYRANT.crowdM).length
  const near = here.map((g) => ({ g, m: counts(g, far(g.at, b.at)) / (tyrant ? Math.min(8, crowd(g)) : 1) })).sort((p, q) => p.m - q.m || p.g.id - q.g.id).slice(0, tyrant ? 3 : 5)
  let best = -1, least = Infinity, way: Spot[] = []
  for (const { g } of near) {
    const to = wayTo(ground, who, b.at, g.at)
    // One behind a fence, or in the water, is out of its reach.
    if (!to.length || far(to.at(-1)!, g.at) > b.wild.reach + FINE) continue
    const m = counts(g, lengthOf(b.at, to)) / (tyrant ? Math.min(8, crowd(g)) : 1)
    if (m < least) { least = m; best = g.id; way = to }
  }
  b.prey = best
  b.way = way
}

/** Men who fire at the tyrant are gone for, now and then. */
function charge(e: Escape, b: Beast): void {
  const u = e.units[b.preyUnit]
  const ends = (): void => { b.preyUnit = -1; b.spentTo = e.tick + ticks(TYRANT.again); hunt(e, b) }
  if (!u || !armed(u) || far(u.at, b.at) > TYRANT.menM * 1.5 || e.tick >= b.until) return ends()
  goTo(e, b, u.at, b.wild.run, 'large', 1)
  if (far(b.at, u.at) > b.wild.reach) return
  for (let i = 0; i < TYRANT.throws && armed(u); i++) { u.down++; e.menHurt++; e.events.push({ kind: 'manHurt', at: u.at, unit: u.id }) }
  ends()
}

/** A dart or a round has hit it. */
export function struck(e: Escape, b: Beast, u: Unit): void {
  if (b.wild.nature === 'grazer') frightened(e, b, u.at)
  else if (b.wild.nature === 'tyrant' && b.mood === 'hunt' && e.tick >= b.spentTo && far(u.at, b.at) < TYRANT.menM) {
    set(e, b, 'charge', 9)
    b.preyUnit = u.id
    call(e, b, 'charge')
  } else if (b.wild.nature === 'runner' && b.mood === 'look') set(e, b, 'away', RUNNER.runs)
}

// ---------------------------------------------------------------- the quiet one

/** Something close by frightens it: it puts its head up, and will bolt away from there. */
export function frightened(e: Escape, b: Beast, from: Spot | null): void {
  if (b.mood !== 'quiet' || e.tick < b.spentTo) return
  if (from) turnTo(b, from)
  b.bolt = boltFrom(e, b, from)
  set(e, b, 'startle', QUIET.startles)
  call(e, b, 'startle')
}
/** Where it would bolt to: the longest free run, away from what frightens it; pressed by people it takes the longest there is. */
export function boltFrom(e: Escape, b: Beast, from: Spot | null): Spot {
  let best = b.at, most = -Infinity
  const d = from ? Math.max(1, far(from, b.at)) : 1
  for (const dir of DIRECTIONS) {
    const away = from ? ((b.at.x - from.x) * dir.x + (b.at.y - from.y) * dir.y) / d : 0.6
    if (away < 0.2) continue
    let run = 0
    for (let m = 6; m <= QUIET.boltM; m += 6) {
      const s = { x: b.at.x + dir.x * m, y: b.at.y + dir.y * m }
      if (s.x < 6 || s.y < 6 || s.x > SITE_X - 6 || s.y > SITE_Y - 6 || !goes(e.ground, 'large', squareAt(s))) break
      run = m
    }
    const worth = run * (0.4 + away)
    if (worth > most) { most = worth; best = { x: b.at.x + dir.x * run, y: b.at.y + dir.y * run } }
  }
  return best
}
/** How many people press it now. */
export const pressing = (e: Escape, b: Beast): number => e.guests.reduce((n, g) => n + (about(g) && far(g.at, b.at) < QUIET.pressM ? 1 : 0), 0)
/** How much of its patience a second with so many about it takes. */
export const pressedBy = (n: number): number => (n < QUIET.pressed ? 0 : n / (QUIET.pressed * 2) / QUIET.bears)

function quiet(e: Escape, b: Beast): void {
  if (b.mood === 'startle') {
    b.pace = 0
    if (e.tick < b.until) return
    const to = b.bolt ?? b.at
    set(e, b, 'bolt', 12)
    b.under = 0
    b.way = [to]
    return
  }
  if (b.mood === 'bolt') {
    const from = b.at, there = goOn(e, b, b.wild.run, 'large')
    const gate = gateBefore(e, from, [b.at])
    if (gate >= 0) breakGate(e, gate)
    for (const g of e.guests) if (b.under < QUIET.most && about(g) && far(g.at, b.at) < b.wild.reach * QUIET.under) { b.under++; kill(e, b, g) }
    if (there || e.tick >= b.until) { b.bolt = null; b.press = 0; b.spentTo = e.tick + ticks(QUIET.spent); set(e, b, 'quiet') }
    return
  }
  if (b.mood !== 'quiet') set(e, b, 'quiet')
  if (e.tick > ticks(QUIET.tires)) return goesHome(e, b, 'enough')
  const by = pressing(e, b)
  b.press = Math.min(1, Math.max(0, b.press + (by >= QUIET.pressed ? pressedBy(by) : -1 / QUIET.calms) / 10))
  // An engine is a team's truck on the move; the keepers' cart makes no sound.
  const engine = e.units.find((u) => u.kind === 'team' && u.mode === 'ride' && u.moved > 1 && far(u.at, b.at) < QUIET.engineM)
  if (engine) return frightened(e, b, engine.at)
  if (b.press >= 1 && e.tick >= b.spentTo) return frightened(e, b, null)
  // To where people are, and there it stands and eats. With the keepers' feed before it, it waits for them.
  const fed = e.units.some((u) => u.kind === 'keepers' && onFoot(u) && far(u.at, b.at) < KEEPERS.waitsM + 4)
  if (e.tick >= b.thinkAt) {
    b.thinkAt = e.tick + ticks(2)
    const near = e.guests.filter(about).sort((p, q) => far(p.at, b.at) - far(q.at, b.at) || p.id - q.id)[0]
    // It stands and eats while those by it leave: it had walked along behind them, and had them about it again at every stop (a player of 2026-12-31).
    b.prey = near && near.told < 0 && !fed && far(near.at, b.at) > 11 ? near.id : -1
  }
  const to = b.prey >= 0 ? e.guests[b.prey]! : null
  if (to && about(to)) goTo(e, b, to.at, b.wild.walk, 'large', 10)
  else b.pace = 0
}

// ---------------------------------------------------------------- the runner

/** What of ours it sees, or has close by. */
const shuns = (e: Escape, b: Beast): Shun[] => e.units.filter((u) => u.kind === 'team' && u.mode !== 'post' && armed(u) && far(u.at, b.at) < 130 && (far(u.at, b.at) < 40 || sees(e, b.at, u.at, 130))).map((u) => ({ at: u.at, metres: RUNNER.shyM, more: 9 }))

function runner(e: Escape, b: Beast): void {
  if (far(b.at, e.exit) < 9) { b.fate = 'gone'; b.pace = 0; return }
  const shun = shuns(e, b)
  if (b.mood === 'look') {
    b.pace = 0
    if (e.tick < b.until && !shun.some((s) => far(s.at, b.at) < RUNNER.shyM)) return
    set(e, b, 'away', RUNNER.runs)
  }
  if (e.tick >= b.thinkAt || !b.way.length) {
    b.thinkAt = e.tick + ticks(0.8)
    const to = wayTo(e.closed, 'small', b.at, e.exit, -1, shun)
    b.way = to.length && far(to.at(-1)!, e.exit) < 14 ? to : []
  }
  if (!b.way.length) {
    // Shut in: it stands about, and with nothing left to try it goes back to its pen.
    b.pace = 0
    if (++b.idle > ticks(HUNT.bores * 2)) goesHome(e, b, 'nobody')
    return
  }
  b.idle = 0
  goOn(e, b, b.wild.run, 'small')
  if (e.tick >= b.until) { const { way } = b; set(e, b, 'look', RUNNER.looks * (1 + e.tick / ticks(RUNNER.tires))); if (way[0]) turnTo(b, toward(b.at, way[0], -10)) }
}
