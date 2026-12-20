/**
 * One small breakout by day, as the response screen plays it (docs/design/09-zones-and-screens.md section 7; the
 * prototype on the test page's `?desk=1`). Pure and seeded: the same park, pen, seed and orders give the same
 * breakout, so the run keeps only the orders (fbFlow's day step) and a reload plays them again.
 *
 * The model is design round 7's (docs/design/round-7/synthesis/sim.mjs, part A) on the zoo's own site: a plan in paper
 * metres, a tick of DESK.tickSeconds, positions, and senses. An animal goes where it last heard or saw something: the
 * crowd at first; a truck it hears stop (a hunter charges it, a plant-eater shies); men it sees (a small hunter flees
 * them until darted). An order is a unit sent at an animal or at ground; the toggle is set before a send; Evacuate
 * is one press. The keepers collect what sleeps and lead home what is slowed, by themselves.
 *
 * Left out (the prototype's, listed in the lane's notes): flyers and weather (no storm by day in the zoo), the main
 * gates (the zoo has no town road), men lost, more than one animal a pen, the medics' van.
 */
import { DESK, DESK_SPECIES } from '../data/desk.ts'
import { FB_SITE, FB_SPECIES } from '../data/frontBack.ts'
import { FB_VIEW } from '../data/fbLook.ts'
import { worldToPaper } from '../data/scale.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { createRng, type Rng } from '../rng.ts'
import { stepOver, walkOver } from './ground.ts'
import { H, KIND, W, buildingsOf, doorOf, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'

export type Rounds = 'stun' | 'lethal'

/** A place on the site's plan, in paper metres from its north-west corner (x east, y south). */
export interface Spot {
  readonly x: number
  readonly y: number
}

export type UnitKind = 'keepers' | 'station' | 'helicopter'

/** What a unit is sent at: an animal (by its id) or a place on the ground. */
export type Aim = { readonly animal: number } | { readonly ground: Spot }

export type Order =
  | { readonly kind: 'send'; readonly unit: number; readonly aim: Aim }
  | { readonly kind: 'toggle'; readonly rounds: Rounds }
  | { readonly kind: 'evacuate' }

/** An order and the tick it was given at: the run keeps these. */
export interface TimedOrder {
  readonly tick: number
  readonly order: Order
}

export type AnimalState = 'loose' | 'toSound' | 'flee' | 'shy' | 'charge' | 'wounded' | 'led'
/** How an animal's part ended: asleep or slowed (darted, waiting for the keepers), home (led or retreated in), dead. */
export type AnimalEnd = 'asleep' | 'slowed' | 'home' | 'dead'

export interface Animal {
  readonly id: number
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  at: Spot
  readonly home: Spot
  /** Where it last heard or saw something, and goes. */
  goal: Spot
  state: AnimalState
  darts: number
  hits: number
  /** The second a dart's drug takes it, or null. */
  dropAt: number | null
  stunUntil: number
  /** Units it has seen. */
  seen: number[]
  /** Under trees: the helicopter cannot see it. */
  hidden: boolean
  ran: boolean
  end: AnimalEnd | null
  /** Set once the keepers have it home, or it went home by itself, or it died. */
  done: boolean
}

export type UnitState = 'post' | 'launch' | 'drive' | 'dismount' | 'walk' | 'hold' | 'fly' | 'load' | 'lead' | 'back'

export interface Unit {
  readonly id: number
  readonly kind: UnitKind
  /** The building it answers from. */
  readonly building: number
  readonly post: Spot
  at: Spot
  state: UnitState
  until: number
  aim: Aim | null
  rounds: Rounds
  /** Walking in under cover (set down short) rather than in the open (driven straight in). */
  covered: boolean
  /** The keepers' own work: the animal they are collecting or leading home. */
  collecting: number | null
}

export interface Crowd {
  /** Where the guests stand when the animal breaks, and where the stragglers stay. */
  readonly at: Spot
  /** Where they walk to on Evacuate (the visitor center's door). */
  readonly exit: Spot
  readonly n: number
  hurt: number
  /** The second Evacuate was pressed, or null. */
  evacuatedAt: number | null
}

export interface BreakoutState {
  readonly seed: number
  readonly pen: number
  readonly shelter: boolean
  tick: number
  animals: Animal[]
  units: Unit[]
  crowd: Crowd
  /** The toggle, set before a send. */
  rounds: Rounds
  orders: TimedOrder[]
  menHurt: number
  billM: number
  /** The second the last animal was done (the keepers then walk into the room), or null. */
  clearAt: number | null
  over: boolean
  /** What happened, a line a beat, for the checks and the lane's notes (never shown). */
  log: string[]
}

export const secondsOf = (s: BreakoutState): number => s.tick * DESK.tickSeconds

const dist = (a: Spot, b: Spot): number => exact.hypot2(a.x - b.x, a.y - b.y)
const toward = (a: Spot, b: Spot, m: number): Spot => {
  const d = dist(a, b) || 1
  return { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m }
}
const M = FB_SITE.cellPaperMetres
/** A cell's middle on the plan. */
export const cellSpot = (c: number): Spot => ({ x: (xOf(c) + 0.5) * M, y: (yOf(c) + 0.5) * M })
const mean = (spots: readonly Spot[]): Spot => ({ x: spots.reduce((a, s) => a + s.x, 0) / spots.length, y: spots.reduce((a, s) => a + s.y, 0) / spots.length })

/** The spot outside a pen's back gate where its animal stands when it breaks (the builder's `looseAt`, on paper). */
export function breakSpot(park: FbPark, penId: number): Spot {
  const pen = penById(park, penId)!
  const ends = penEnds(pen)
  const gate = ends.back >= 0 ? ends.back : ends.front
  const middle = mean((squareCells(pen.corner, sideOf(pen.species)) ?? [pen.corner]).map(cellSpot))
  return toward(cellSpot(gate), middle, -worldToPaper(FB_VIEW.looseMetres))
}

const nearestCell = (park: FbPark, from: Spot, take: (c: number) => boolean): number => {
  let best = -1, bestD = Infinity
  for (let c = 0; c < W * H; c++) {
    if (!take(c)) continue
    const d = dist(cellSpot(c), from)
    if (d < bestD) { best = c; bestD = d }
  }
  return best
}

/** The units that answer a breakout at `penId`: the keepers from the nearest keeper yard (else the lab), the nearest stations, the helicopter from a staff shelter's pad (s.14). */
export function unitsFor(park: FbPark, penId: number): Unit[] {
  const from = breakSpot(park, penId)
  const door = (id: number): Spot => cellSpot(doorOf(park.buildings.find((b) => b.id === id)!))
  const byDist = (kind: 'yard' | 'lab' | 'station' | 'shelter') => buildingsOf(park, kind).map((b) => b.id).sort((a, b) => dist(door(a), from) - dist(door(b), from))
  const keepers = byDist('yard')[0] ?? byDist('lab')[0]!
  const units: Unit[] = []
  const add = (kind: UnitKind, building: number): void => {
    const post = door(building)
    units.push({ id: units.length, kind, building, post, at: post, state: 'post', until: 0, aim: null, rounds: 'stun', covered: false, collecting: null })
  }
  add('keepers', keepers)
  for (const s of byDist('station').slice(0, DESK.stations)) add('station', s)
  const pad = byDist('shelter')[0]
  if (pad !== undefined) add('helicopter', pad)
  return units
}

/** A breakout's seed: from the park's map seed, the day and the pen, so every player meets the same dice. */
export const breakoutSeed = (park: FbPark, penId: number): number => createRng(park.mapSeed).fork(`desk:day:${park.day + 1}:pen:${penId}`).int(2147483648) // 2^31

/** The breakout as it stands at its first tick: the animal outside its gate, the guests on the nearest path, every unit at its post. */
export function startBreakout(park: FbPark, penId: number, seed = breakoutSeed(park, penId)): BreakoutState {
  const pen = penById(park, penId)
  if (!pen) throw new Error(`no pen ${penId} to break out of`)
  const at = breakSpot(park, penId)
  // The guests stand on the nearest path when it is near (09 7.1: "sixteen guests 50 m off"), else on the way to it,
  // DESK.guestsOffM out along the ground (never across a pen: frames2/014 had them stand in one): in view either way.
  const path = nearestCell(park, at, (c) => park.kind[c] === KIND.path)
  const crowdAt = path >= 0 && dist(cellSpot(path), at) <= DESK.guestsNearM ? cellSpot(path) : walkOver(park, at, path >= 0 ? cellSpot(path) : cellSpot(penEnds(pen).front), DESK.guestsOffM)
  const vc = park.buildings.find((b) => b.kind === 'visitorCenter')
  const crowd: Crowd = { at: crowdAt, exit: vc ? cellSpot(doorOf(vc)) : { x: crowdAt.x, y: H * M }, n: DESK.guests, hurt: 0, evacuatedAt: null }
  const home = mean((squareCells(pen.corner, sideOf(pen.species)) ?? [pen.corner]).map(cellSpot))
  const animal: Animal = { id: 0, pen: pen.id, name: pen.name, species: pen.species, at, home, goal: crowdAt, state: 'loose', darts: 0, hits: 0, dropAt: null, stunUntil: 0, seen: [], hidden: false, ran: false, end: null, done: false }
  return {
    seed, pen: pen.id, shelter: buildingsOf(park, 'shelter').length > 0, tick: 0,
    animals: [animal], units: unitsFor(park, penId), crowd, rounds: 'stun', orders: [], menHurt: 0, billM: 0, clearAt: null, over: false, log: [],
  }
}

const copy = (s: BreakoutState): BreakoutState => ({
  ...s,
  animals: s.animals.map((a) => ({ ...a, seen: [...a.seen] })),
  units: s.units.map((u) => ({ ...u })),
  crowd: { ...s.crowd },
  orders: [...s.orders],
  log: [...s.log],
})

/** Whether `order` does something now: a unit sent must be one that can go, Evacuate only once. */
export function orderTakes(s: BreakoutState, order: Order): boolean {
  if (s.over) return false
  if (order.kind === 'evacuate') return s.crowd.evacuatedAt === null
  if (order.kind === 'toggle') return order.rounds !== s.rounds
  const u = s.units[order.unit]
  if (!u || u.collecting !== null) return false
  if ('animal' in order.aim) {
    const a = s.animals[order.aim.animal]
    return a !== undefined && a.end === null
  }
  const g = order.aim.ground
  return g.x >= 0 && g.y >= 0 && g.x <= W * M && g.y <= H * M
}

/** The player's order, given at the state's current tick. Unchanged when it does nothing (orderTakes). */
export function giveOrder(s: BreakoutState, order: Order): BreakoutState {
  if (!orderTakes(s, order)) return s
  const n = copy(s)
  n.orders.push({ tick: n.tick, order })
  apply(n, order)
  return n
}

function apply(s: BreakoutState, order: Order): void {
  const t = secondsOf(s)
  if (order.kind === 'evacuate') {
    s.crowd.evacuatedAt = t
    s.log.push(`${t} s: Evacuate`)
    return
  }
  if (order.kind === 'toggle') {
    s.rounds = order.rounds
    return
  }
  const u = s.units[order.unit]!
  u.aim = order.aim
  // The keepers carry darts only (09 section 7.2): the toggle is for the station's men and the door gunner.
  u.rounds = u.kind === 'keepers' ? 'stun' : s.rounds
  // Sent at ground, the men are set down there and walk on under cover; sent at an animal, driven straight in.
  u.covered = 'ground' in order.aim
  if (u.state === 'post') {
    u.state = 'launch'
    u.until = t + (u.kind === 'helicopter' ? DESK.heli.launch : DESK.truck.mount)
    s.billM += DESK.billM[u.kind]
  } else if (u.kind === 'helicopter') u.state = 'fly'
  else if (u.state !== 'dismount') u.state = 'drive'
  s.log.push(`${t} s: ${u.kind} sent at ${'animal' in order.aim ? s.animals[order.aim.animal]!.name : `ground ${Math.round(order.aim.ground.x)},${Math.round(order.aim.ground.y)}`} (${u.rounds})`)
}

const alive = (s: BreakoutState): Animal[] => s.animals.filter((a) => a.end === null)
const aimAt = (s: BreakoutState, u: Unit): Spot | null => (u.aim === null ? null : 'animal' in u.aim ? s.animals[u.aim.animal]!.at : u.aim.ground)
const aimedAnimal = (s: BreakoutState, u: Unit): Animal | null => (u.aim !== null && 'animal' in u.aim ? s.animals[u.aim.animal]! : null)

/** Forest within DESK.coverM of a spot hides an animal there from the helicopter. */
const underTrees = (park: FbPark, at: Spot): boolean => {
  const c = nearestCell(park, at, (k) => park.terrain[k] === 'forest')
  return c >= 0 && dist(cellSpot(c), at) <= DESK.coverM
}

/** One tick of the rules: units move and fire, animals move by what they last sensed, guests are hurt, the keepers collect. */
export function stepBreakout(park: FbPark, s0: BreakoutState): BreakoutState {
  if (s0.over) return s0
  const s = copy(s0)
  const dt = DESK.tickSeconds
  const t = secondsOf(s)
  const rng = createRng(s.seed).fork(`tick:${s.tick}`)
  moveUnits(park, s, t, dt)
  fire(park, s, t, rng)
  moveAnimals(park, s, t, dt, rng)
  hurtGuests(s, t, rng)
  keepersCollect(s, t)
  s.tick++
  const now = secondsOf(s)
  if (s.clearAt === null && s.animals.every((a) => a.done)) s.clearAt = now
  const sent = s.orders.some((o) => o.order.kind === 'send')
  // Nobody answered: at DESK.capSeconds the keepers coax it home by themselves.
  if (!sent && now >= DESK.capSeconds && s.clearAt === null) {
    for (const a of alive(s)) { a.end = 'home'; a.done = true; a.at = a.home }
    s.clearAt = now - DESK.intoRoomSeconds
    s.log.push(`${now} s: unanswered; the keepers coax it home`)
  }
  if ((s.clearAt !== null && now >= s.clearAt + DESK.intoRoomSeconds) || now >= DESK.lastSeconds) s.over = true
  return s
}

function moveUnits(park: FbPark, s: BreakoutState, t: number, dt: number): void {
  for (const u of s.units) {
    if (u.state === 'launch' && t >= u.until) u.state = u.kind === 'helicopter' ? 'fly' : 'drive'
    const target = aimedAnimal(s, u)
    // A unit whose animal is down stops where it is and fires at anything in reach (sim: 'hold').
    if (u.collecting === null && target && target.end !== null && (u.state === 'walk' || u.state === 'drive')) {
      u.aim = null
      u.state = 'hold'
    }
    if (u.state === 'hold' && u.aim !== null && 'ground' in u.aim && u.kind !== 'helicopter') {
      // Set down on ground, the men walk on by themselves to the nearest animal still out, under cover.
      const next = alive(s).sort((a, b) => dist(a.at, u.at) - dist(b.at, u.at))[0]
      if (next) { u.aim = { animal: next.id }; u.state = 'walk' }
    }
    const to = aimAt(s, u)
    if (u.state === 'drive' && u.collecting !== null) {
      const a = s.animals[u.collecting]!
      if (driveTo(park, u, a.at, DESK.collectStopM, dt, a.pen)) { u.state = 'load'; u.until = t + DESK.collectSeconds[DESK_SPECIES[a.species].size] }
    } else if (u.state === 'drive' && to) {
      const stop = 'ground' in u.aim! ? 0 : DESK.truckStopM
      if (driveTo(park, u, to, stop, dt)) {
        u.state = 'dismount'
        u.until = t + DESK.truck.dismount
        // The truck stopping is heard: a hunter comes to it, a plant-eater shies away (09 section 7.2).
        for (const a of alive(s)) {
          if (a.state === 'wounded' || a.state === 'led' || dist(a.at, u.at) >= DESK.hearEngineM) continue
          if (DESK_SPECIES[a.species].hunter) {
            if (a.state !== 'toSound') s.log.push(`${t} s: ${a.name} hears the truck stop and goes to it`)
            a.state = 'toSound'
            a.goal = { ...u.at }
          } else {
            a.state = 'shy'
            a.goal = toward(a.at, u.at, -DESK.shyM)
          }
        }
      }
    } else if (u.state === 'dismount' && t >= u.until) u.state = u.aim !== null && 'ground' in u.aim ? 'hold' : 'walk'
    else if (u.state === 'walk' && to) {
      const stand = u.covered ? DESK.men.dartRange - 3 : u.rounds === 'lethal' ? DESK.men.rifleRange - 10 : DESK.men.dartRange - 5
      const d = dist(u.at, to)
      if (d > stand) u.at = stepOver(park, u.at, to, Math.min(d - stand, (u.covered ? DESK.men.walk : DESK.men.walk * DESK.men.openWalk) * dt))
    } else if (u.state === 'fly' && to) {
      const d = dist(u.at, to)
      if (d > DESK.heli.range) u.at = toward(u.at, to, Math.min(d - DESK.heli.range, DESK.heli.speed * dt))
    } else if (u.state === 'load' && t >= u.until && u.collecting !== null) {
      const a = s.animals[u.collecting]!
      a.state = 'led'
      u.state = 'lead'
      s.log.push(`${t} s: the keepers take ${a.name} home`)
    } else if (u.state === 'lead' && u.collecting !== null) {
      // A sleeping small animal rides home in the truck; a slowed large one is led at its walk.
      const a = s.animals[u.collecting]!
      const speed = DESK_SPECIES[a.species].size === 'small' ? DESK.truck.speed / DESK.truck.path : DESK_SPECIES[a.species].walk
      u.at = stepOver(park, u.at, a.home, speed * dt, a.pen)
      a.at = { ...u.at }
      if (dist(u.at, a.home) < 1) {
        a.end = 'home'
        a.done = true
        a.at = a.home
        u.collecting = null
        u.aim = null
        u.state = 'back'
      }
    } else if (u.state === 'back') {
      // Out of the pen they led an animal into by its gate, not through its fence.
      if (driveTo(park, u, u.post, 0, dt, penAt(park, u.at))) u.state = 'post'
    }
  }
}

/** The pen whose ground `s` is on, or -1. */
export function penAt(park: FbPark, s: Spot): number {
  const c = Math.min(H - 1, Math.max(0, Math.floor(s.y / M))) * W + Math.min(W - 1, Math.max(0, Math.floor(s.x / M)))
  return park.kind[c] === KIND.pen ? park.owner[c]! : -1
}

/** Drives `u` toward `to` round what stands, stopping `stop` short; true on arrival. `own`: a pen it may drive into. */
function driveTo(park: FbPark, u: Unit, to: Spot, stop: number, dt: number, own = -1): boolean {
  const d = dist(u.at, to)
  const step = (DESK.truck.speed / DESK.truck.path) * dt
  if (d - stop > step) {
    u.at = stepOver(park, u.at, to, step, own)
    return false
  }
  u.at = toward(u.at, to, Math.max(0, d - stop))
  return true
}

/** Units fire at what they reach: the helicopter every DESK.heli.every seconds, men every DESK.men.every. */
function fire(park: FbPark, s: BreakoutState, t: number, rng: Rng): void {
  for (const u of s.units) {
    const every = u.kind === 'helicopter' ? DESK.heli.every : DESK.men.every
    if (Math.round(t / DESK.tickSeconds) % Math.round(every / DESK.tickSeconds) !== 0) continue
    if (!(u.state === 'walk' || u.state === 'hold' || u.state === 'fly') || u.collecting !== null) continue
    const reach = u.kind === 'helicopter' ? DESK.heli.range + 5 : u.rounds === 'lethal' ? DESK.men.rifleRange : DESK.men.dartRange
    // A stunned animal takes darts (it lies still for them); a round waits for it to rise.
    const targets = alive(s).filter((a) => a.state !== 'led' && a.state !== 'wounded' && dist(u.at, a.at) <= reach && (u.rounds === 'stun' || t >= a.stunUntil) && !(u.kind === 'helicopter' && a.hidden))
    const aimed = aimedAnimal(s, u)
    const a = targets.find((x) => x === aimed) ?? (u.state === 'hold' || u.aim === null || 'ground' in u.aim ? targets[0] : undefined)
    if (!a) continue
    const hit = u.kind === 'helicopter' ? DESK.heli.hit : u.kind === 'keepers' ? 1 - exact.powDyadic(1 - DESK.men.hit, DESK.keepersVolleyShare) : DESK.men.hit
    if (rng.next() > hit) continue
    if (!a.seen.includes(u.id)) a.seen.push(u.id)
    const sp = DESK_SPECIES[a.species]
    if (u.rounds === 'lethal') {
      a.hits++
      if (sp.size === 'small') kill(s, a, t, `${a.name} shot dead`)
      else if (a.hits >= (sp.hunter ? DESK.woundHits.hunter : DESK.woundHits.plantEater)) {
        a.state = 'wounded'
        a.goal = a.home
        s.billM += sp.hunter ? DESK.billM.vetHunter : DESK.billM.vet
        s.log.push(`${t} s: ${a.name} wounded; it makes for its pen`)
      } else {
        a.stunUntil = t + DESK.stunSeconds * 0.5
        s.log.push(`${t} s: ${a.name} hit; stunned`)
      }
    } else {
      a.darts++
      if (a.darts >= (sp.size === 'small' ? 1 : DESK.largeDarts) && a.dropAt === null) {
        a.dropAt = t + DESK.dropSeconds
        s.log.push(`${t} s: ${a.name} darted; it stumbles`)
      }
    }
  }
}

function kill(s: BreakoutState, a: Animal, t: number, line: string): void {
  a.end = 'dead'
  a.done = true
  s.billM += FB_SPECIES[a.species].priceM * DESK.lostShare
  s.log.push(`${t} s: ${line}`)
}

function moveAnimals(park: FbPark, s: BreakoutState, t: number, dt: number, rng: Rng): void {
  const heli = s.units.find((u) => u.kind === 'helicopter' && u.state === 'fly')
  for (const a of alive(s)) {
    const sp = DESK_SPECIES[a.species]
    if (a.state === 'led') continue
    if (a.dropAt !== null && t >= a.dropAt) {
      a.end = sp.size === 'small' ? 'asleep' : 'slowed'
      s.log.push(`${t} s: ${a.name} ${a.end === 'asleep' ? 'lies down asleep' : 'slows to a walk, head low'}`)
      continue
    }
    if (t < a.stunUntil) continue
    if (a.state === 'wounded') {
      a.at = stepOver(park, a.at, a.home, sp.run * dt, a.pen)
      if (dist(a.at, a.home) < 2) {
        a.end = 'home'
        a.done = true
        s.log.push(`${t} s: ${a.name} is back in its pen`)
      }
      continue
    }
    // What it sees: men near (nearer when they walk in under cover). A small hunter not yet darted flees them; a large
    // animal that has seen them, and a darted small one, charge.
    for (const u of s.units) {
      if (!(u.state === 'walk' || u.state === 'hold' || u.state === 'dismount' || u.state === 'load')) continue
      const d = dist(u.at, a.at)
      const seenAt = u.covered ? DESK.seenM.covered : DESK.seenM.open
      if (d < seenAt && !a.seen.includes(u.id)) {
        a.seen.push(u.id)
        if (sp.size === 'small' && sp.hunter && a.darts === 0 && a.state !== 'toSound') { a.state = 'flee'; a.goal = toward(a.at, u.at, -DESK.fleeM) }
      }
      const charge = (sp.size === 'small' && sp.hunter && (a.state === 'toSound' || (a.darts > 0 && d < DESK.dartedChargeM)))
        || (sp.size === 'large' && a.seen.includes(u.id) && d < (sp.hunter ? DESK.largeHunterChargeM : DESK.largeChargeM))
      if (charge && a.state !== 'shy') {
        if (a.state !== 'charge') s.log.push(`${t} s: ${a.name} charges the ${u.kind}`)
        a.state = 'charge'
        a.goal = u.at
      }
      if (d < DESK.reachM[sp.size]) {
        if (rng.next() < DESK.manHurtChance) { s.menHurt++; s.billM += DESK.billM.man; s.log.push(`${t} s: a man hurt`) }
        if (sp.size === 'small') kill(s, a, t, `${a.name} shot dead by the men it charged`)
        else { a.stunUntil = t + DESK.stunSeconds; a.hits++; a.state = 'shy'; a.goal = toward(a.at, u.at, -DESK.shyM) }
        break
      }
    }
    if (a.end !== null || t < a.stunUntil) continue
    // A hunter that hears the helicopter goes under trees near it; there the helicopter cannot see it.
    if (sp.hunter && heli && !a.ran && dist(heli.at, a.at) < DESK.hearRotorM) {
      const c = nearestCell(park, a.at, (k) => park.terrain[k] === 'forest')
      if (c >= 0 && dist(cellSpot(c), a.at) <= DESK.hearRotorM) { a.ran = true; a.state = 'flee'; a.goal = cellSpot(c); s.log.push(`${t} s: ${a.name} goes under the trees`) }
    }
    const fast = a.state === 'charge' || a.state === 'toSound' || a.state === 'flee' || a.state === 'shy'
    if ((a.state === 'flee' || a.state === 'shy' || a.state === 'toSound') && dist(a.at, a.goal) < 2) {
      // There, it goes back to what it heard last before: the crowd.
      a.state = 'loose'
      a.goal = s.crowd.at
    }
    // Loose, it goes round its own pen too; only going home (wounded, led) does it go in.
    a.at = stepOver(park, a.at, a.goal, (fast ? sp.run : sp.walk) * dt)
    a.hidden = underTrees(park, a.at)
  }
}

function hurtGuests(s: BreakoutState, t: number, rng: Rng): void {
  if (Math.round(t / DESK.tickSeconds) % Math.round(1 / DESK.tickSeconds) !== 0) return
  const c = s.crowd
  const lasts = s.shelter ? DESK.evacuateSeconds.shelter : DESK.evacuateSeconds.none
  const floor = s.shelter ? DESK.straggle.shelter : DESK.straggle.none
  for (const a of alive(s)) {
    if (a.state === 'led' || a.state === 'wounded' || t < a.stunUntil || dist(a.at, c.at) > DESK.amongGuestsM || c.hurt >= c.n) continue
    const every = DESK_SPECIES[a.species].hurtEvery * (t > DESK.scatterSeconds ? 2 : 1)
    const exposed = c.evacuatedAt === null ? 1 : Math.max(floor, 1 - (t - c.evacuatedAt) / lasts)
    if (Math.round(t) % every === 0 && rng.next() < exposed) {
      c.hurt++
      s.billM += DESK.billM.guest
      s.log.push(`${t} s: a guest hurt (${c.hurt})`)
    }
  }
}

/** The keepers come out by themselves for what sleeps or is slowed and is not being collected. */
function keepersCollect(s: BreakoutState, t: number): void {
  const k = s.units.find((u) => u.kind === 'keepers')!
  if (k.collecting !== null) return
  const busy = aimedAnimal(s, k)
  if (busy && busy.end === null) return
  const down = s.animals.find((a) => (a.end === 'asleep' || a.end === 'slowed') && a.state !== 'led')
  if (!down) return
  k.collecting = down.id
  k.aim = { animal: down.id }
  if (k.state === 'post') { k.state = 'launch'; k.until = t + DESK.truck.mount; s.billM += DESK.billM.keepers }
  else k.state = 'drive'
}

/** What the screen shows at the end, and the record keeps. */
export interface BreakoutOutcome {
  readonly seconds: number
  readonly guestsHurt: number
  readonly animalsLost: number
  readonly wounded: number
  readonly menHurt: number
  readonly billM: number
  /** Lethal when any unit went with rounds, else Stun: the park's record of the breakout (cut.ts reads it). */
  readonly rounds: Rounds
  /** The building of the first unit sent, or -1 when none was. */
  readonly team: number
}

export function outcomeOf(s: BreakoutState): BreakoutOutcome {
  const sends = s.orders.flatMap((o) => (o.order.kind === 'send' ? [o.order] : []))
  return {
    seconds: (s.clearAt ?? secondsOf(s)) + (s.clearAt === null ? 0 : DESK.intoRoomSeconds),
    guestsHurt: s.crowd.hurt,
    animalsLost: s.animals.filter((a) => a.end === 'dead').length,
    wounded: s.animals.filter((a) => a.hits > 0 && DESK_SPECIES[a.species].size === 'large' && a.state === 'wounded').length,
    menHurt: s.menHurt,
    billM: s.billM,
    rounds: s.units.some((u) => u.rounds === 'lethal') ? 'lethal' : 'stun',
    team: sends.length ? s.units[sends[0]!.unit]!.building : -1,
  }
}

/** A policy gives the orders it wants at a state (a scripted player); the screen's player gives them by hand. */
export type OrderPolicy = (park: FbPark, s: BreakoutState) => readonly Order[]

/** Plays a breakout to its end: each tick, the orders recorded for it (`orders`) or the policy's, then the rules. */
export function playBreakout(park: FbPark, penId: number, seed: number, orders: readonly TimedOrder[] | OrderPolicy): BreakoutState {
  let s = startBreakout(park, penId, seed)
  while (!s.over) {
    const now = typeof orders === 'function' ? orders(park, s) : orders.filter((o) => o.tick === s.tick).map((o) => o.order)
    for (const o of now) s = giveOrder(s, o)
    s = stepBreakout(park, s)
  }
  return s
}
