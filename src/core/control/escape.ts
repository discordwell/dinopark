/**
 * One small break on the control screen: a case goes in, orders are given at their ticks, a result comes out
 * (notes/design/round-15/small-break.md). The one call for whoever runs the park:
 *
 *   const c = dueEscape(run)            which animals get out, and in what weather (running/escapes.ts, areas/escapes.ts)
 *   openControl(host, park, c, done)    the player answers it (src/game/control), or
 *   playEscape(park, c, orders)         it is played without a screen, from orders or by a scripted commander
 *   afterEscape(park, result)           the park as it leaves it (result.ts)
 */
import { MANEATER } from '../data/breaks.ts'
import { BILL, CLEAR, GUESTS, HUNT, KEEPERS, LASTS, QUIET, RUNNER, TEAM, WILD, ticks } from '../data/control.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { buildingsOf, doorOf, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { SITE_X, SITE_Y, type Ground, along, cellMiddle, far, footing, gateOf, groundOf, inSite, lengthOf, squareAt, wayTo, type Spot } from './ground.ts'
import { call, guest, inRing, newGuest, ringOf, strollPlaces } from './crowd.ts'
import { changeArms, crew, drugs, send, shoot } from './crew.ts'
import { sights } from './fault.ts'
import { arrives, dangerOf } from './forecast.ts'
import { gatesOf } from './gates.ts'
import { moveGate, stepGates } from './gateWork.ts'
import { looksRound, mind } from './minds.ts'
import { armed, loose, type Beast, type Case, type Escape, type Order, type TimedOrder, type Unit, type UnitKind } from './state.ts'

const mean = (cells: readonly Spot[]): Spot => ({ x: cells.reduce((n, s) => n + s.x, 0) / cells.length, y: cells.reduce((n, s) => n + s.y, 0) / cells.length })

/** The doors of the houses an area of the island has beside its buildings: where each is nearest to a path. */
function houseDoors(park: FbPark, g: Ground): Spot[] {
  return (park.stands ?? []).filter((s) => s.walls === 'rooms').flatMap((s) => {
    const at = { x: (s.x + s.w / 2) * CELL_WORLD_METRES, y: (s.y + s.d / 2) * CELL_WORLD_METRES }
    let best: Spot | null = null
    for (let y = -s.d / 2 - 1; y <= s.d / 2 + 1; y += 0.5) for (let x = -s.w / 2 - 1; x <= s.w / 2 + 1; x += 0.5) {
      const p = { x: at.x + x * CELL_WORLD_METRES, y: at.y + y * CELL_WORLD_METRES }
      if (p.x > 3 && p.y > 3 && p.x < SITE_X - 3 && p.y < SITE_Y - 3 && g.path[squareAt(p)] && (!best || far(p, at) < far(best, at))) best = p
    }
    return best ? [best] : []
  })
}

/** The break as it stands at its first tick. */
export function startEscape(park: FbPark, c: Case): Escape {
  const ground = groundOf(park)
  const rng = createRng(c.seed)
  const beasts: Beast[] = c.pens.map((penId, id) => {
    const pen = park.pens.find((p) => p.id === penId)
    if (!pen) throw new Error(`no pen ${penId} to get out of`)
    const g = gateOf(park, penId)
    const wild = WILD[pen.species]
    const d = Math.max(1, far(g.middle, g.out))
    return {
      id, pen: penId, name: pen.name, species: pen.species, wild, out: g.out, gate: g.gate, home: g.middle,
      at: g.out, face: { x: (g.out.x - g.middle.x) / d, y: (g.out.y - g.middle.y) / d }, pace: 0,
      mood: wild.nature === 'grazer' ? 'quiet' : 'wake', until: ticks(HUNT.wakes) + id * 12, thinkAt: id * 2, way: [], wayAt: 0, prey: -1, preyUnit: -1, goal: null, bolt: null, press: 0, spentTo: 0,
      before: pen.killed ?? { people: 0, breaks: 0 }, sighted: new Map(), had: 0, under: 0, idle: 0, darts: 0, rounds: 0, downAt: -1, fate: null, homeFor: null, mark: g.out, marked: false, tookBy: -1, fetchedBy: -1,
    }
  })
  const from = mean(beasts.map((b) => b.at))
  const vc = park.buildings.find((b) => b.kind === 'visitorCenter')!
  const exit = footing(ground, 'foot', cellMiddle(doorOf(vc)))
  const doors = [exit, ...park.buildings.filter((b) => b !== vc).map((b) => footing(ground, 'foot', cellMiddle(doorOf(b)))), ...houseDoors(park, ground)]
  const gates = gatesOf(park)
  const e: Escape = {
    park, case: c, ground, closed: ground, rng, tick: 0, beasts, units: unitsFor(park, ground, from, c), guests: [], gates, gatesNow: gates.map(() => ({ shut: false, moves: 0, broken: false })), cleared: null, callsAt: 0, waysOut: null,
    doors, exit, crowd: from, orders: [], killed: 0, deaths: [], menHurt: 0, billM: 0, events: [], clearAt: -1, over: false,
  }
  // The people: most at one place on the path a run away from the gate, the rest along the paths about it.
  // Measured from between those that are out; from the gate of one where that is ground nobody can walk from (six out at once, a house in their midst).
  const placesFrom = (o: Spot) => strollPlaces(e).map((s) => ({ s, d: lengthOf(o, wayTo(ground, 'foot', o, s)), n: Math.min(...beasts.map((b) => far(b.at, s))) })).filter((p) => p.d > 0).sort((p, q) => p.d - q.d)
  const wanted = beasts.some((b) => b.wild.nature === 'grazer') ? 165 : 115
  // With nobody in the park only where they would be is asked, by the page as well for each pen (soon.ts): the nearest such place by the way there, and none is nearer by the way than it is in a straight line.
  const nearest = (): Spot | undefined => {
    let best: { readonly s: Spot; readonly d: number } | undefined
    for (const p of strollPlaces(e).map((s) => ({ s, line: far(from, s) })).sort((a, b) => a.line - b.line)) {
      if (best && p.line >= best.d) break
      if (beasts.some((b) => far(b.at, p.s) <= 75)) continue
      const d = lengthOf(from, wayTo(ground, 'foot', from, p.s))
      if (d >= wanted && d < (best?.d ?? Infinity)) best = { s: p.s, d }
    }
    return best?.s
  }
  const quick = c.empty ? nearest() : undefined
  const places = quick ? [] : [from, ...beasts.map((b) => b.out)].reduce<ReturnType<typeof placesFrom>>((found, o) => (found.length ? found : placesFrom(o)), [])
  const crowd = quick ?? (places.filter((p) => p.n > 75 && p.d >= wanted)[0] ?? places.at(-1))?.s ?? exit
  ;(e as { crowd: Spot }).crowd = crowd
  for (const b of beasts) {
    // A quiet one is not missed at once: it is well on its way to them when the alarm goes.
    if (b.wild.nature === 'grazer') {
      const way = wayTo(ground, 'large', b.out, crowd)
      b.at = along(b.out, [...way], Math.max(0, Math.min(QUIET.strayed, lengthOf(b.out, way) - QUIET.amongM)))
    }
    // One that runs has been running: it is a good way from the gate out, wherever its pen stands.
    if (b.wild.nature === 'runner') {
      const [least, most] = RUNNER.fromGate, now = lengthOf(b.out, wayTo(ground, 'small', b.out, exit))
      // The nearest to its gate from which the way out is so long; of two as near the one people have the shorter way to.
      const known = new Map(places.map((p) => [p.s, p.d])), wayOf = (at: Spot): number => { let d = known.get(at); if (d === undefined) known.set(at, (d = lengthOf(from, wayTo(ground, 'foot', from, at)))); return d }
      const at = now >= least && now <= most ? undefined : (quick ? strollPlaces(e) : places.map((p) => p.s)).map((at) => ({ s: at, d: far(at, b.out) })).sort((p, q) => p.d - q.d || wayOf(p.s) - wayOf(q.s)).find((p) => { const out = lengthOf(p.s, wayTo(ground, 'small', p.s, exit)); return out > least && out < most && wayOf(p.s) > 0 })
      if (at) b.at = at.s
    }
  }
  const near = places.filter((p) => p.n > 82 && far(p.s, crowd) < 190 && far(p.s, crowd) > 26 && beasts.every((b) => far(b.at, p.s) > 40))
  if (c.empty) return e
  for (let i = 0; i < GUESTS.about; i++) {
    const place = i < GUESTS.about * 0.55 || near.length === 0 ? crowd : near[rng.int(near.length)]!.s
    const at = footing(ground, 'foot', inSite({ x: place.x + (rng.next() - 0.5) * 26, y: place.y + (rng.next() - 0.5) * 26 }))
    const g = newGuest(i, at, place)
    g.until = rng.int(ticks(6))
    e.guests.push(g)
  }
  // Those who came for a Maneater stand at its rail as it gets out.
  for (const b of beasts) if (b.before.people > 0) {
    const rail = cellMiddle(penEnds(penById(park, b.pen)!).front)
    for (let i = 0; i < MANEATER.rail.stand; i++) e.guests.push({ ...newGuest(e.guests.length, footing(ground, 'foot', inSite({ x: rail.x + (rng.next() - 0.5) * 16, y: rail.y + (rng.next() - 0.5) * 16 })), rail), thrill: true })
  }
  for (const b of beasts) looksRound(e, b)
  return e
}

/**
 * Who answers: the truck that comes whether or not a station stands here, and one more from every station, the nearest first; and the keepers of the nearest yard, who come by themselves. That truck is the lab's in the
 * zoo; on the island the command center's, or, where that is in another zone, the one from the nearest zone that has men, which is there only once it has driven there, by the halt or straight over by one of his paths (areas/escapes.ts `roadFor`). With the
 * first station that truck had stayed away: 32 seconds after $10.7M, where it had been 27 (a player of 2026-12-30).
 */
export const answeredBy = (park: FbPark, from: Spot, c: Case): Unit[] => unitsFor(park, groundOf(park), from, c)
function unitsFor(park: FbPark, ground: Ground, from: Spot, { road, enters }: Case): Unit[] {
  const units: Unit[] = []
  const add = (kind: UnitKind, building: number): void => {
    const b = park.buildings.find((x) => x.id === building)!
    // Two that answer from one door stand beside each other at it.
    const door = cellMiddle(doorOf(b)), beside = units.some((u) => u.building === building)
    const post = beside ? footing(ground, 'truck', { x: door.x + 11, y: door.y - 11 }) : door
    units.push({
      id: units.length, kind, building, post, at: post, face: { x: 0, y: 1 }, truck: post, men: kind === 'team' ? TEAM.men : KEEPERS.men, down: 0,
      mode: 'post', until: 0, aim: null, way: [], wayFor: null, wayAt: 0, arms: 'stun', readyAt: 0, beast: -1, comesAt: 0, moved: 0, used: false, had: -1, fired: 0,
    })
  }
  const byDist = (kind: 'yard' | 'lab' | 'station' | 'control' | 'visitorCenter') => buildingsOf(park, kind).map((b) => ({ id: b.id, d: far(cellMiddle(doorOf(b)), from) })).sort((p, q) => p.d - q.d || p.id - q.id).map((x) => x.id)
  add('keepers', byDist('yard')[0] ?? byDist('lab')[0]!)
  for (const id of byDist('station').slice(0, TEAM.most)) add('team', id)
  // One kept from before 2026-12-31, in the middle of an escape in a zone with a station and no command center, has no road of others written down: it goes on with the men it had.
  const base = road === undefined ? byDist('lab')[0] : road === 0 ? byDist('control')[0] : byDist('visitorCenter')[0]
  if (base !== undefined) add('team', base)
  if (road && base !== undefined) {
    const last = units.at(-1)!
    last.comesAt = ticks(road)
    if (enters !== undefined) { const at = footing(ground, 'truck', cellMiddle(enters)); units[units.length - 1] = { ...last, post: at, at, truck: at } }
  }
  return units
}

/** Whether anybody would be sent from there, whenever it is called. */
export const clearable = (e: Escape, at: Spot): boolean => !e.over && e.clearAt < 0 && inRing(e, at) > 0
/** Whether an order does something now. */
export function takes(e: Escape, order: Order): boolean {
  if (e.over || e.clearAt >= 0) return false
  switch (order.kind) {
    case 'clear': return e.tick >= e.callsAt && clearable(e, order.at)
    case 'gate': { const g = e.gatesNow[order.gate]; return g !== undefined && !g.broken && g.shut !== order.shut }
    case 'arms': return e.units.some((u) => u.kind === 'team' && (order.unit === undefined || u.id === order.unit) && armed(u) && u.arms !== order.arms)
  }
  const u = e.units[order.unit]
  if (!u || u.kind !== 'team' || !armed(u)) return false
  if ('beast' in order.aim) { const b = e.beasts[order.aim.beast]; return b !== undefined && loose(b) }
  const { x, y } = order.aim.spot
  return x >= 0 && y >= 0 && x < SITE_X && y < SITE_Y
}

/** The player's order, given now. False when it does nothing. */
export function giveOrder(e: Escape, order: Order): boolean {
  if (!takes(e, order)) return false
  e.orders.push({ tick: e.tick, order })
  switch (order.kind) {
    case 'clear': call(e, order.at); e.callsAt = e.tick + ticks(CLEAR.every); break
    case 'gate': moveGate(e, order.gate, order.shut); break
    case 'arms': for (const u of e.units) if (u.kind === 'team' && (order.unit === undefined || u.id === order.unit)) changeArms(e, u, order.arms); break
    case 'send': send(e, e.units[order.unit]!, order.aim)
  }
  return true
}

/** So many ticks from one look round to the next of guards who have no order. */
export const LOOKS = 5
/**
 * Guards who are out, by the road or since he sent them, and have no order go by themselves for the animal that attacks first of those they can reach, and for one nobody is after before one somebody
 * is. They had come, and stood at the far side while "Attacks in 0.9 s" ran out, and nothing said that he was to click her (jobs-3, 2026-12-29). Those who wait at their own station wait for him, a
 * quiet one is the keepers', and an order of his goes before all of it.
 */
function goThemselves(e: Escape): void {
  if (e.tick % LOOKS !== 0 || e.clearAt >= 0) return
  for (const u of e.units) {
    if (u.kind !== 'team' || !armed(u) || u.aim !== null || (u.mode !== 'post' && u.mode !== 'stand') || u.comesAt > e.tick || !(u.used || u.comesAt > 0)) continue
    const taken = (b: Beast): boolean => e.units.some((o) => o !== u && o.kind === 'team' && armed(o) && o.aim !== null && 'beast' in o.aim && o.aim.beast === b.id)
    const of = e.beasts.filter((b) => loose(b) && b.mood !== 'follow' && !(b.wild.nature === 'grazer' && b.mood === 'quiet')).map((b) => ({ b, taken: taken(b), in: dangerOf(e, b)?.seconds ?? Infinity }))
    const next = of.sort((p, q) => Number(p.taken) - Number(q.taken) || (p.in === q.in ? 0 : p.in - q.in) || p.b.id - q.b.id).find(({ b }) => Number.isFinite(arrives(e, u, b)))
    if (next) send(e, u, { beast: next.b.id })
  }
}

/** One tick of the whole. */
export function stepEscape(e: Escape): void {
  if (e.over) return
  e.events = []
  goThemselves(e)
  const before = e.beasts.map((b) => b.fate), rings = e.beasts.map((b) => ringOf(e, b)?.told === true)
  stepGates(e)
  for (const u of e.units) { if (u.comesAt > 0 && e.tick === u.comesAt) e.events.push({ kind: 'arrive', unit: u.id, at: u.at }); crew(e, u) }
  for (const u of e.units) shoot(e, u)
  sights(e)
  for (const b of e.beasts) { drugs(e, b); mind(e, b); if (!b.marked && loose(b) && far(b.at, b.out) > far(b.mark, b.out)) b.mark = b.at }
  for (const g of e.guests) guest(e, g)
  // Those who were told are out of its reach: that is heard.
  e.beasts.forEach((b, i) => { if (rings[i] && loose(b) && b.mood !== 'over' && !ringOf(e, b)) e.events.push({ kind: 'cleared', at: b.at }) })
  e.tick++
  if (e.clearAt < 0 && e.tick >= ticks(LASTS.most)) for (const b of e.beasts) if (loose(b)) { b.mood = 'in'; b.homeFor = 'enough'; b.way = []; b.goal = null }
  if (e.clearAt < 0 && !e.beasts.some(loose)) e.clearAt = e.tick
  if (e.clearAt >= 0 && e.tick >= e.clearAt + ticks(e.beasts.some((b) => b.mood === 'follow') ? LASTS.led : LASTS.after)) { settle(e); e.over = true }
  e.beasts.forEach((b, i) => { if (b.fate !== null && before[i] === null) e.events.push({ kind: 'done', beast: b.id, fate: b.fate, at: b.at }) })
}
/** Nothing is loose: whoever sleeps is fetched, and whoever is on its way home gets there. */
function settle(e: Escape): void {
  const keepers = e.units.find((u) => u.kind === 'keepers')!
  for (const b of e.beasts) {
    if (b.mood === 'follow' || (b.fate === 'home' && b.fetchedBy === keepers.id)) { b.fate = 'home'; b.fetchedBy = keepers.id; if (!b.darts && !b.rounds) b.led = true }
    if (b.fate !== null) continue
    if (b.mood === 'asleep') { b.fate = 'carried'; b.fetchedBy = keepers.id; if (!keepers.used) { keepers.used = true; e.billM += BILL.keepers } } else b.fate = 'home'
  }
}

/** What is kept of a break while it is played: what was ordered, and the tick it stood at. Its result takes this one's place. */
export interface Fight {
  readonly orders: readonly TimedOrder[]
  readonly tick: number
}

/** A break as it was left: its orders given again, each at its tick. */
export function resumeEscape(park: FbPark, c: Case, left: Fight): Escape {
  const e = startEscape(park, c)
  let next = 0
  for (;;) {
    while (next < left.orders.length && left.orders[next]!.tick <= e.tick) giveOrder(e, left.orders[next++]!.order)
    if (e.over || e.tick >= left.tick) return e
    stepEscape(e)
  }
}

/** Who gives the orders when nobody is at the screen. */
export type Commander = (e: Escape) => readonly Order[]

/** A break played to its end, from orders kept or by a scripted commander. */
export function playEscape(park: FbPark, c: Case, orders: readonly TimedOrder[] | Commander): Escape {
  const e = startEscape(park, c)
  let next = 0
  while (!e.over) {
    if (typeof orders === 'function') for (const o of orders(e)) giveOrder(e, o)
    else while (next < orders.length && orders[next]!.tick <= e.tick) giveOrder(e, orders[next++]!.order)
    stepEscape(e)
  }
  return e
}
