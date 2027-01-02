/**
 * What comes of it: the break played on by its own rules, on a copy, with nobody giving another order. There are no dice in them that anybody throws, so what it finds is what happens, to the tick, until he does something else.
 * The guards' number is read off it, and when an animal is stopped. They had been worked out from the road to where the animal stood at that moment: of 171 hunters one in seven was in reach within two seconds of what was said
 * after the click, and the number grew by more than two seconds four times an escape ("It was the one number I relied on", a player of 2026-12-31; tools/play/controlNumbers.ts).
 */
import { CONTROL_TICKS, LASTS, ticks } from '../data/control.ts'
import { crew, has, secondsTo, send } from './crew.ts'
import { LOOKS, giveOrder, stepEscape } from './escape.ts'
import { armed, loose, type Arms, type Beast, type Escape, type Order, type Unit } from './state.ts'

/** One that can be played on by itself: what is written in place is its own, the ground and the park are the same. */
export const copyOf = (e: Escape): Escape => ({
  ...e, rng: e.rng.copy(), events: [], orders: [...e.orders], deaths: [...e.deaths], gatesNow: e.gatesNow.map((g) => ({ ...g })),
  beasts: e.beasts.map((b) => ({ ...b, way: [...b.way], sighted: new Map([...b.sighted].map(([unit, at]) => [unit, [...at]])) })),
  units: e.units.map((u) => ({ ...u, way: [...u.way] })), guests: e.guests.map((g) => ({ ...g, way: [...g.way] })),
})

export interface Stop { readonly tick: number; readonly arms: Arms }
/** So much later a team has its animal than was promised, by what he ordered. */
export interface Later { readonly seconds: number; readonly by: Order['kind']; readonly tick: number }
export interface Ahead {
  /** What it was played on from (`stands`). */
  readonly of: string
  /** The tick at which each team has what it is after, and which animal that is; also of those who come by the road and will go for one by themselves. */
  readonly has: ReadonlyMap<number, { readonly tick: number; readonly beast: number | null }>
  /** When each animal is stopped, and by what; and when one that runs is out of the park. */
  readonly stops: ReadonlyMap<number, Stop>
  /** How many each of them has had by then, in all. */
  readonly hadBy: ReadonlyMap<number, number>
  readonly gone: ReadonlyMap<number, number>
  /** By team; and by animal, of when it is stopped. */
  readonly later: ReadonlyMap<number, Later>
  readonly stopsLater: ReadonlyMap<number, Later>
}

/**
 * What it hangs on that the rules alone do not bring: his orders. And whom each team is after, for guards who are out go for the next one by themselves, which may be long after what was looked at had ended: that one had no
 * number, and was never seen to be caught (2027-01-02).
 */
const stands = (e: Escape): string => `${e.orders.length}|${e.units.map((u) => (u.kind === 'team' ? aimOf(u) ?? '' : '')).join()}`
const aimOf = (u: Unit): number | null => (u.aim && 'beast' in u.aim ? u.aim.beast : null)
/** Seconds more than were promised from which it is said why. */
const TELLS = 2

function* played(e: Escape, was: Ahead | undefined): Generator<void, Ahead> {
  const on = copyOf(e), got = new Map<number, { tick: number; beast: number | null }>(), stops = new Map<number, Stop>(), hadBy = new Map<number, number>(), gone = new Map<number, number>(), teams = on.units.filter((u) => u.kind === 'team')
  const sees = (): void => {
    for (const u of teams) if (u.had >= 0 && u.aim && !got.has(u.id)) got.set(u.id, { tick: u.had, beast: aimOf(u) })
    for (const b of on.beasts) if (b.fate === 'gone' && !gone.has(b.id)) gone.set(b.id, on.tick)
    for (const b of on.beasts) if (!stops.has(b.id) && (b.mood === 'asleep' || b.fate === 'dead')) { stops.set(b.id, { tick: on.tick, arms: b.fate === 'dead' ? 'lethal' : 'stun' }); hadBy.set(b.id, b.had) }
  }
  // Till every team has whom it is after, each of those is stopped, and whoever runs is out or taken: what comes then nobody asks. Whoever comes by the road goes for one by himself a moment after he is there: it had ended
  // on the very tick he came, and his card said "if sent to Tilly" to the last (2027-01-02).
  const open = (): boolean => teams.some((u) => armed(u) && u.aim !== null && !got.has(u.id)) || on.beasts.some((b) => loose(b) && teams.some((u) => aimOf(u) === b.id)) || on.beasts.some((b) => loose(b) && b.wild.nature === 'runner') || teams.some((u) => u.comesAt > 0 && u.comesAt + LOOKS > on.tick)
  for (sees(); !on.over && on.clearAt < 0 && open(); sees()) {
    if (on.tick % 5 === 0) yield
    const at = teams.map(aimOf)
    stepEscape(on)
    // Too late for whom they were sent at, the keepers or others have it: when they would have been where it was stopped.
    teams.forEach((u, i) => { const it = at[i] === null ? null : on.beasts[at[i]!]!; if (it && !loose(it) && u.had < 0 && !got.has(u.id)) got.set(u.id, { tick: on.tick + ticks(standing(on, u, it)), beast: it.id }) })
  }
  const later = new Map<number, Later>(), by = e.orders.at(-1)?.order.kind
  for (const [id, now] of got) {
    const then = was?.has.get(id), told = was?.later.get(id)
    if (by && then && then.beast === now.beast && e.units[id]!.had < 0 && now.tick - then.tick > ticks(TELLS) && Number.isFinite(now.tick)) later.set(id, { seconds: (now.tick - then.tick) / CONTROL_TICKS, by, tick: e.tick })
    else if (told) later.set(id, told)
  }
  const stopsLater = new Map<number, Later>()
  for (const [id, now] of stops) {
    const then = was?.stops.get(id), told = was?.stopsLater.get(id)
    if (by && then && now.tick - then.tick > ticks(TELLS)) stopsLater.set(id, { seconds: (now.tick - then.tick) / CONTROL_TICKS, by, tick: e.tick })
    else if (told) stopsLater.set(id, told)
  }
  return { of: stands(e), has: got, stops, hadBy, gone, later, stopsLater }
}
/** Seconds to an animal that is stopped and stays where it is; none lead to one that is out of the park. */
const standing = (e: Escape, u: Unit, b: Beast): number => (b.fate === 'gone' ? Infinity : secondsTo(e, u, b))

const known = new WeakMap<Escape, Ahead>(), working = new WeakMap<Escape, { readonly of: string; readonly steps: Generator<void, Ahead> }>(), drawn = new WeakSet<Escape>()
/**
 * As it stands, with the orders there are: worked out once, and again after each order and as guards go for the next one by themselves. Some hundredths of a second, and up to two tenths after a CLEAR, for everybody looks for a way then. Of an escape that is drawn
 * (`moreAhead`) what was known before stands for the few frames that takes; of a team that is sent it is known at once.
 */
export function aheadOf(e: Escape): Ahead {
  const was = known.get(e), kind = e.orders.at(-1)?.order.kind, of = stands(e)
  if (was?.of === of) return was
  let w = working.get(e)
  // Its first step takes the escape as it is now.
  if (w?.of !== of) {
    working.set(e, (w = { of, steps: played(e, was) }))
    const step = w.steps.next()
    if (step.done) { known.set(e, step.value); return step.value }
  }
  if (was && drawn.has(e) && (kind === 'clear' || kind === 'gate' || was.of.startsWith(`${e.orders.length}|`))) return was
  for (;;) { const step = w.steps.next(); if (step.done) { known.set(e, step.value); return step.value } }
}
/** A piece of it, in each frame of whoever draws this escape: another as long as `goesOn`. */
export function moreAhead(e: Escape, goesOn: () => boolean): void {
  drawn.add(e)
  aheadOf(e)
  const w = working.get(e)
  if (!w || known.get(e)?.of === w.of) return
  do { const step = w.steps.next(); if (step.done) { known.set(e, step.value); return } } while (goesOn())
}

const left = (e: Escape, tick: number): number => Math.max(0, tick - e.tick) / CONTROL_TICKS

function* sentNow(e: Escape, u: Unit, b: Beast): Generator<void, number> {
  const on = copyOf(e), it = on.beasts[b.id]!, he = on.units[u.id]!
  if (!giveOrder(on, { kind: 'send', unit: u.id, aim: { beast: b.id } })) return Infinity
  for (let i = 1; !on.over && armed(he); i++) {
    if (he.had >= 0) return left(e, he.had)
    if (!loose(it)) return left(e, on.tick + ticks(standing(on, he, it)))
    stepEscape(on)
    if (i % 10 === 0) yield
  }
  return Infinity
}
/** Seconds within which his click may come, for the number of one that runs, and ticks from one try to the next: a tenth of a second makes twelve seconds a hundred. */
const CLICKS = 3, TRIES = 2
/**
 * A team sent at an animal now: seconds until it can fire at it; Infinity where it never can. Played on a piece at each step, for whoever has a frame to draw. One that runs dodges the truck, and a second sooner or later
 * makes another chase of it: "28 s" before the click was "49 s" after it. So of that one it is the most that it takes in whichever of the next seconds he clicks, and never where it gets away from most of them.
 */
export function* asksIfSent(e: Escape, u: Unit, b: Beast): Generator<void, number> {
  if (b.wild.nature !== 'runner') return yield* sentNow(e, u, b)
  // It minds no guests, and without them it is a tenth of the work.
  const on = copyOf(e.beasts.every((o) => o.wild.nature === 'runner') ? { ...e, guests: [] } : e), all: number[] = []
  for (let t = 0; t <= ticks(CLICKS) && loose(on.beasts[b.id]!); t += TRIES) {
    all.push(yield* sentNow(on, on.units[u.id]!, on.beasts[b.id]!))
    for (let i = 0; i < TRIES; i++) stepEscape(on)
  }
  const has = all.filter(Number.isFinite)
  return has.length * 2 >= all.length && has.length ? Math.max(...has) : Infinity
}
/** The same at once. */
export function ifSent(e: Escape, u: Unit, b: Beast): number {
  for (const asks = asksIfSent(e, u, b); ; ) { const step = asks.next(); if (step.done) return step.value }
}

/** Seconds until an animal is stopped if he gave these orders now: asleep or dead by whichever gun they leave the teams with; Infinity where it never is. A piece at each step. */
export function* asksIfOrdered(e: Escape, b: Beast, orders: readonly Order[]): Generator<void, number> {
  const on = copyOf(e), it = on.beasts[b.id]!
  for (const o of orders) giveOrder(on, o)
  for (let i = 1; !on.over; i++) {
    if (it.mood === 'asleep' || it.fate === 'dead') return left(e, on.tick)
    if (!loose(it)) return Infinity
    stepEscape(on)
    if (i % 10 === 0) yield
  }
  return Infinity
}

/** Where an animal goes with nobody sent after it, tick by tick from now on. */
export type Track = readonly Pick<Beast, 'at' | 'mood'>[]
export function trackOf(e: Escape, b: Beast): Track {
  const on = copyOf(e), it = on.beasts[b.id]!, track: Pick<Beast, 'at' | 'mood'>[] = []
  while (!on.over && track.length < ticks(LASTS.most)) { track.push({ at: it.at, mood: it.mood }); stepEscape(on) }
  return track
}
/** Seconds until a team that is sent now has an animal that goes so. The team alone is played, a twentieth of the work: for the many places a station might stand at. Exact for what hunts, which minds no guards till they fire. */
export function meets(e: Escape, u: Unit, b: Beast, track: Track): number {
  const it: Beast = { ...b }, he: Unit = { ...u, way: [] }, on: Escape = { ...e, events: [], beasts: e.beasts.map((o) => (o === b ? it : o)), units: [he] }
  send(on, he, { beast: b.id })
  for (const { at, mood } of track) {
    Object.assign(it, { at, mood })
    if (!loose(it)) return left(e, on.tick + ticks(standing(on, he, it)))
    crew(on, he)
    has(on, he)
    if (he.had >= 0) return left(e, he.had)
    on.tick++
  }
  return Infinity
}

/** Seconds until a team has the animal it is after, or is at the place he sent it to, and which animal; null: it is after nobody, or has had it. */
export function hasIn(e: Escape, u: Unit): { readonly seconds: number; readonly beast: number | null } | null {
  if (u.had >= 0) return null
  const it = aheadOf(e).has.get(u.id)
  return it && it.tick >= e.tick ? { seconds: left(e, it.tick), beast: it.beast } : null
}
/** Seconds until an animal is stopped by those who are after it, and by what; null while nobody will. */
export function stopIn(e: Escape, b: Beast): { readonly seconds: number; readonly arms: Arms } | null {
  const it = loose(b) ? aheadOf(e).stops.get(b.id) : undefined
  return it ? { seconds: left(e, it.tick), arms: it.arms } : null
}
/** Whether it has nobody more from now on before those who are after it have stopped it, if he does no more. Counted from his last order on, it was not so of one that had had somebody since (2027-01-02). */
export const sparedBy = (e: Escape, b: Beast): boolean => aheadOf(e).hadBy.get(b.id) === b.had
/** Seconds until one that runs is out of the park; null where it is stopped before that, or stays. */
export const goneIn = (e: Escape, b: Beast): number | null => { const at = loose(b) ? aheadOf(e).gone.get(b.id) : undefined; return at === undefined ? null : left(e, at) }
/** By what his last order made a team later, for as long as that is said. */
const fresh = (e: Escape, l: Later | undefined): Later | null => (l && e.tick - l.tick < ticks(SAYS) ? l : null)
export const laterBy = (e: Escape, u: Unit): Later | null => fresh(e, aheadOf(e).later.get(u.id))
export const stopsLaterBy = (e: Escape, b: Beast): Later | null => fresh(e, aheadOf(e).stopsLater.get(b.id))
const SAYS = 6
