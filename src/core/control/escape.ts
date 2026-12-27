/**
 * One small escape on the control screen: a case goes in, orders are given at their ticks, a result comes out
 * (docs/design/round-12/control-screen.md). The one call for whoever runs the day:
 *
 *   const c = nextCase(park)            which animals get out, and in what weather (cases.ts); caseFrom(park, pen) for a pen the day chose
 *   openControl(host, park, c, done)    the player answers it (src/game/control), or
 *   playEscape(park, c, orders)         it is played without a screen, from orders or by a scripted commander
 *   afterEscape(park, result)           the park as it leaves it (result.ts)
 */
import { GUESTS, HELI, KEEPERS, LASTS, SENSES, SIGHT, TEAM, WILD, ticks } from '../data/control.ts'
import { buildingsOf, doorOf, type FbPark } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { SITE_X, SITE_Y, type Ground, along, cellMiddle, far, footing, gateOf, groundOf, inSite, lengthOf, underTrees, wayTo, type Spot } from './ground.ts'
import { comeIn, guest, newGuest, strollPlaces } from './crowd.ts'
import { crew, drugs, hides, send, shoot } from './crew.ts'
import { mind } from './minds.ts'
import { LOOKS_OUT, about, armed, inAir, loose, onFoot, sees, type Beast, type Case, type Escape, type Order, type TimedOrder, type Unit, type UnitKind } from './state.ts'

const mean = (cells: readonly Spot[]): Spot => ({ x: cells.reduce((n, s) => n + s.x, 0) / cells.length, y: cells.reduce((n, s) => n + s.y, 0) / cells.length })

/** Metres from its gate a plant-eater is found. */
const STRAYED = 110

/** The escape as it stands at its first tick. */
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
      mood: 'wake', until: ticks(wild.nature === 'runner' ? SENSES.bolts : SENSES.wakes) + id * 12, goal: null, way: [], wayFor: null, wayAt: 0,
      heard: null, fright: null, nervousTo: 0, prey: -1, preyUnit: -1, preyAt: 0, knows: new Map(), bored: new Map(), nerve: 1, had: 0, put: 0, putAt: -1e9, homeFor: null,
      darts: 0, rounds: 0, downAt: -1, wakesAt: 0, thinkAt: id * 2, seen: true, shown: g.out, shownAt: 0, callAt: ticks(6), fate: null, decoy: c.kind === 'pair' && id === 0, mark: g.out, marked: false, tookBy: -1, fetchedBy: -1,
    }
  })
  const from = mean(beasts.map((b) => b.at))
  const vc = park.buildings.find((b) => b.kind === 'visitorCenter')!
  const doors = [cellMiddle(doorOf(vc)), ...buildingsOf(park, 'shelter').map((b) => cellMiddle(doorOf(b)))].map((s) => footing(ground, 'foot', s))
  const e: Escape = {
    park, case: c, ground, rng, tick: 0, beasts, units: unitsFor(park, ground, from, c), guests: [], doors, crowd: from, arms: 'stun', evacuated: false, evacuatedAt: 0,
    orders: [], menHurt: 0, guestsHurt: 0, sentHome: 0, paidOut: 0, billM: 0, nextComing: ticks(GUESTS.every), events: [], clearAt: -1, over: false,
  }
  // The people: most at one place on the path a run away from the gate, the rest along the paths about it.
  // Measured from between those that are out; from the gate of one where that is ground nobody can walk from (six out at once, a house in their midst).
  const placesFrom = (o: Spot) => strollPlaces(e).map((s) => ({ s, d: lengthOf(o, wayTo(ground, 'foot', o, s)), n: Math.min(...beasts.map((b) => far(b.at, s))) })).filter((p) => p.d > 0).sort((p, q) => p.d - q.d)
  const places = [from, ...beasts.map((b) => b.out)].reduce<ReturnType<typeof placesFrom>>((found, o) => (found.length ? found : placesFrom(o)), [])
  const wanted = beasts.some((b) => b.wild.nature === 'grazer') ? 165 : 115
  const crowd = (places.filter((p) => p.n > 75 && p.d >= wanted)[0] ?? places.at(-1))?.s ?? doors[0]!
  ;(e as { crowd: Spot }).crowd = crowd
  // A quiet one is not missed at once: it is well on its way to them when the alarm goes.
  for (const b of beasts) {
    if (b.wild.nature !== 'grazer') continue
    const way = wayTo(ground, 'large', b.out, crowd)
    b.at = along(b.out, [...way], Math.max(0, Math.min(STRAYED, lengthOf(b.out, way) - 55)))
    b.shown = b.at
    b.mood = 'graze'
    b.until = ticks(3.5)
  }
  // One that runs has been running: it is a good way from the gate out, wherever its pen stands.
  for (const b of beasts) {
    if (b.wild.nature !== 'runner') continue
    const at = places.map((p) => ({ s: p.s, out: lengthOf(p.s, wayTo(ground, 'small', p.s, doors[0]!)), d: far(p.s, b.out) })).filter((p) => p.out > 290 && p.out < 420).sort((p, q) => p.d - q.d)[0]
    if (at && lengthOf(b.out, wayTo(ground, 'small', b.out, doors[0]!)) < 290) { b.at = at.s; b.shown = at.s }
  }
  const near = places.filter((p) => p.n > 82 && far(p.s, crowd) < 190 && far(p.s, crowd) > 26 && beasts.every((b) => far(b.at, p.s) > 40))
  for (let i = 0; i < GUESTS.about; i++) {
    const place = i < GUESTS.about * 0.55 || near.length === 0 ? crowd : near[rng.int(near.length)]!.s
    const at = footing(ground, 'foot', inSite({ x: place.x + (rng.next() - 0.5) * 26, y: place.y + (rng.next() - 0.5) * 26 }))
    const g = newGuest(i, at, place)
    g.until = rng.int(ticks(5))
    e.guests.push(g)
  }
  look(e)
  return e
}

/**
 * Who answers: the nearest keepers' yard (or the lab's), the two nearest stations (or the lab's guards), the helicopter of a
 * staff shelter's pad. On the island, where no station stands: the command center's guards, or a team from the next area,
 * which is at the halt only once it has driven there (areas/escapes.ts `roadTo`).
 */
function unitsFor(park: FbPark, ground: Ground, from: Spot, { rain, road }: Case): Unit[] {
  const units: Unit[] = []
  const add = (kind: UnitKind, building: number): void => {
    const b = park.buildings.find((x) => x.id === building)!
    // Two that answer from one door stand beside each other at it.
    const door = cellMiddle(doorOf(b)), beside = units.some((u) => u.building === building)
    const post = beside ? footing(ground, 'truck', { x: door.x + 11, y: door.y - 11 }) : door
    units.push({
      id: units.length, kind, building, post, at: post, face: { x: 0, y: 1 }, truck: post, men: kind === 'team' ? TEAM.men : kind === 'keepers' ? KEEPERS.men : 1, down: 0,
      mode: 'post', until: 0, aim: null, stop: null, way: [], wayFor: null, wayAt: 0, covered: false, readyAt: 0, beast: -1, fuel: ticks(HELI.fuel), grounded: kind === 'helicopter' && rain, comesAt: 0, noiseAt: 0, moved: 0, used: false, fired: 0, hits: 0,
    })
  }
  const byDist = (kind: 'yard' | 'lab' | 'station' | 'shelter' | 'control' | 'visitorCenter') => buildingsOf(park, kind).map((b) => ({ id: b.id, d: far(cellMiddle(doorOf(b)), from) })).sort((p, q) => p.d - q.d || p.id - q.id).map((x) => x.id)
  add('keepers', byDist('yard')[0] ?? byDist('lab')[0]!)
  const stations = byDist('station').slice(0, 2)
  if (stations.length || road === undefined) for (const s of stations.length ? stations : byDist('lab').slice(0, 1)) add('team', s)
  else {
    add('team', road === 0 ? byDist('control')[0]! : byDist('visitorCenter')[0]!)
    if (road > 0) Object.assign(units.at(-1)!, { grounded: true, comesAt: ticks(road) })
  }
  const pad = byDist('shelter')[0]
  if (pad !== undefined) add('helicopter', pad)
  return units
}

/** Whether an order does something now. */
export function takes(e: Escape, order: Order): boolean {
  if (e.over || e.clearAt >= 0) return false
  if (order.kind === 'evacuate') return !e.evacuated
  if (order.kind === 'arms') return order.arms !== e.arms
  const u = e.units[order.unit]
  if (!u || u.grounded || !armed(u) || u.mode === 'load') return false
  if ('beast' in order.aim) return e.beasts[order.aim.beast]?.fate === null
  const { x, y } = order.aim.spot
  return x >= 0 && y >= 0 && x < SITE_X && y < SITE_Y
}

/** The player's order, given now. False when it does nothing. */
export function giveOrder(e: Escape, order: Order): boolean {
  if (!takes(e, order)) return false
  e.orders.push({ tick: e.tick, order })
  if (order.kind === 'evacuate') { e.evacuated = true; e.evacuatedAt = e.tick } else if (order.kind === 'arms') e.arms = order.arms
  else send(e, e.units[order.unit]!, order.aim)
  return true
}

/** What the screen can see: the park's cameras, its people, the guests. An animal none of them sees is shown where it last was, or was last heard. */
function look(e: Escape): void {
  for (const b of e.beasts) {
    const before = b.seen
    b.seen = b.fate !== null || seenNow(e, b)
    if (b.seen) { b.shown = b.at; b.shownAt = e.tick; b.callAt = e.tick + ticks(7) }
    if (b.seen !== before) e.events.push({ kind: b.seen ? 'seen' : 'lost', beast: b.id })
    if (!b.seen && e.tick >= b.callAt) {
      // Heard, not seen: about there.
      const m = 16
      b.shown = inSite({ x: b.at.x + (e.rng.next() - 0.5) * 2 * m, y: b.at.y + (e.rng.next() - 0.5) * 2 * m })
      b.shownAt = e.tick - ticks(2)
      b.callAt = e.tick + ticks(6 + e.rng.next() * 5)
      e.events.push({ kind: 'call', at: b.shown, beast: b.id, why: 'unseen' })
    }
  }
}
function seenNow(e: Escape, b: Beast): boolean {
  // The first of all is in everybody's sight: one thing to learn at a time.
  if (e.case.kind === 'first') return true
  // A dart that has gone home is a light on the map: the keepers know where to go.
  if (b.mood === 'follow' || b.mood === 'maul' || b.mood === 'asleep' || b.mood === 'slowed' || b.downAt >= 0) return true
  const hidden = underTrees(e.ground, b.at)
  const by = (at: Spot, metres: number, own = 0): boolean => sees(e, at, b.at, hidden ? Math.min(metres, 15) : metres, own)
  for (const u of e.units) {
    if (u.kind === 'helicopter') { if (inAir(u) && !hidden && far(u.at, b.at) < HELI.sees) return true } else if (u.mode !== 'post' && by(u.at, onFoot(u) ? SIGHT.men : SIGHT.truck, onFoot(u) ? LOOKS_OUT : 0)) return true
  }
  for (const c of e.park.buildings) if (by(cellMiddle(doorOf(c)), SIGHT.camera)) return true
  return e.guests.some((g) => about(g) && by(g.at, SIGHT.guest))
}

/** One tick of the whole. */
export function stepEscape(e: Escape): void {
  if (e.over) return
  e.events = []
  const before = e.beasts.map((b) => b.fate)
  for (const u of e.units) if (u.comesAt > 0 && e.tick >= u.comesAt) { u.comesAt = 0; u.grounded = false; e.events.push({ kind: 'arrive', unit: u.id, at: u.at }) }
  for (const u of e.units) { u.covered = hides(e, u); crew(e, u) }
  for (const u of e.units) shoot(e, u)
  for (const b of e.beasts) { drugs(e, b); mind(e, b); if (!b.marked && loose(b) && far(b.at, b.out) > far(b.mark, b.out)) b.mark = b.at }
  for (const g of e.guests) guest(e, g)
  comeIn(e)
  look(e)
  e.beasts.forEach((b, i) => { if (b.fate !== null && before[i] === null) e.events.push({ kind: 'done', beast: b.id, fate: b.fate, at: b.at }) })
  e.tick++
  if (e.clearAt < 0 && e.beasts.every((b) => b.fate !== null)) e.clearAt = e.tick
  if (e.tick >= ticks(LASTS.most) && e.clearAt < 0) {
    for (const b of e.beasts) if (b.fate === null) b.fate = 'home'
    e.clearAt = e.tick
  }
  if (e.clearAt >= 0 && e.tick >= e.clearAt + ticks(LASTS.after)) e.over = true
}

/** What is kept of an escape while it is played: what was ordered, and the tick it stood at. Its result takes this one's place. */
export interface Fight {
  readonly orders: readonly TimedOrder[]
  readonly tick: number
}

/** An escape as it was left: its orders given again, each at its tick. */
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

/** An escape played to its end, from orders kept or by a scripted commander. */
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
