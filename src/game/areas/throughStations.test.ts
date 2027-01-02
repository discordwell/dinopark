/**
 * By day a gondola that goes from zone to zone takes him along (notes/design/13, "After the night"): on twenty islands, from every station of such a line to every other, by the keys, with the page's own
 * seat, boards, ground and line. He walks up the stairs, gets on by E, comes over whatever lies between without a jump, gets off by E in the other zone, and walks down and on.
 */
import { describe, expect, it } from 'vitest'
import { areaAct } from '../../core/areas/acts.ts'
import { farBetween } from '../../core/areas/farPlayers.ts'
import { playIsle } from '../../core/areas/play.ts'
import { areaUnder, waysOn, type FarPost, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { FEET } from '../../core/areas/frontSeat.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { floorAt, roomAt } from '../../core/geom/drawnWorld.ts'
import { fakePage } from '../../testing/fakePage.ts'
import { islandAfoot, type IslandAfoot } from '../../testing/islandAfoot.ts'
import type { Stairs } from '../running/stairs.ts'
import type { IslandView } from './areasScene.ts'
import { createBoards } from './boards.ts'
import { createFrontSeat, type SeatFrame } from './frontSeat.ts'
import { ROUND, zoneNow, zonesRound } from './nearby.ts'

const ISLANDS = Array.from({ length: 20 }, (_, i) => i + 1), DAYS = 10
/** Metres a second his eyes may go: a cabin does five, and the step into it nine at its middle (frontSeat.ts STEP). A place told by the wrong zone's corner is 240 metres off. */
const FAST = 14
/** The island with one more such line, open: from a zone over a second one, with a station there, to a third where the rules let it, else between the two farthest from each other. */
function withLine(isle: Isle): Isle | null {
  const ids = isle.areas.map((a) => a.id), { steps } = waysOn(isle), rich: Isle = { ...isle, cashM: 1e5 }
  const lay = (posts: readonly FarPost[]): Isle | null => { const out = areaAct(rich, { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } }); return out.ok ? { ...out.isle, cashM: isle.cashM } : null }
  const pairs = ids.flatMap((a) => ids.filter((b) => b !== a).map((b) => [a, b] as const)).sort((p, q) => steps(...q) - steps(...p))
  for (const [a, b] of pairs.slice(0, 12)) for (const c of ids) if (c !== a && c !== b) { const one = farBetween(rich, a, c), two = one && farBetween(rich, c, b), out = one && two && lay([...one, ...two.slice(1)]); if (out) return out }
  for (const [a, b] of pairs) { const one = farBetween(rich, a, b), out = one && lay(one); if (out) return out }
  return null
}

/** He on that island, by its page's parts. */
function player(on: IslandAfoot, from: HeartId) {
  const line = on.isle.far!.at(-1)!, ups: IslandView[] = [], read = new Set<HeartId>()
  let zone = from, clock = 0, last: SeatFrame | null = null, most = 0
  const near = (): void => { const o = areaSpec(zone), at = seat?.where() ?? { x: 0, z: 0 }; read.add(zone); if (seat?.where()) for (const z of zonesRound(on.isle, { x: o.x + at.x, z: o.z + at.z })) if (z.metres < ROUND.near) read.add(z.id) }
  const world = () => { near(); return on.near([...read]).world(zone) }
  const up = (x: number, z: number): number => { const o = areaSpec(zone), a = areaUnder(on.isle, { x: x + o.x, z: z + o.z }), s = a && areaSpec(a.id); return a && s ? on.up(a.id, x + o.x - s.x, z + o.z - s.z) : 0 }
  const boards = createBoards({
    rides: () => ({ next: () => null, car: (id, k) => on.far.car(zone, id, k), mine: (m) => on.far.mine(m) }), cars: (id) => on.far.cabins(id), stairs: () => on.far.stairs(zone), ground: up,
    room(x, z, feet) { const w = world(); return w && Math.abs(floorAt(w, x, z, feet) - feet) < 0.3 && roomAt(w, x, z, feet) },
  })
  const seat = createFrontSeat({
    ...fakePage(), headless: true, view: () => ({ x: 0, z: 0, half: 90 }), origin: () => areaSpec(zone), cue() {}, first: () => false, down() {}, hangs: () => false, up: (v) => ups.push(v), rides: () => ({ next: () => null, car: () => null, mine() {} }),
    underfoot: { world, ground: up, rounds: () => [], may: () => true }, boards: boards.at,
  })
  const lies = (): void => { const o = areaSpec(zone); on.scene.position.set(-o.x, 0, -o.z); on.scene.updateMatrixWorld(true) }
  const place = (): { x: number; z: number } => { const o = areaSpec(zone), e = last?.lens?.position ?? { x: 0, z: 0 }; return { x: e.x + o.x, z: e.z + o.z } }
  const frame = (dt: number): void => {
    // As the page has it (areasGame.ts goesOver), before anything asks where it is.
    const at = seat.where(), o = areaSpec(zone), to = at ? zoneNow(on.isle, zone, { x: at.x + o.x, z: at.z + o.z }) : zone
    if (to !== zone) { const n = areaSpec(to); zone = to; lies(); seat.moved(o.x - n.x, o.z - n.z) }
    clock += dt * RUN_CLOCK.ticksASecond * FEET.cabins
    on.far.frame(on.isle, { held: null, clock, seconds: dt, half: 24, mpp: 0.06 })
    on.scene.updateMatrixWorld(true)
    const was = place(), had = last !== null
    last = seat.frame(dt)
    if (had && last) { const now = place(); most = Math.max(most, Math.hypot(now.x - was.x, now.z - was.z) / dt) }
  }
  const key = (code: string): void => seat.key({ code, repeat: false, preventDefault() {} } as KeyboardEvent), leave = (code: string): void => seat.released({ code } as KeyboardEvent)
  const stairsAt = (i: number): Stairs => on.far.stairs(zone).filter((s) => s.of!.ride === line.id)[i]!
  lies()
  return {
    seat, boards, key, zone: () => zone, up, ups, world, stairsAt, stations: line.posts.filter((p) => p.post.what === 'station').map((p) => p.zone), line,
    on(seconds: number, dt = 1 / 60) { for (let i = 0; i < Math.round(seconds / dt); i++) frame(dt) },
    /** The farthest his eyes went, metres a second, since it was asked last. */
    jump: (): number => { const m = most; most = 0; return m },
    /** He walks toward a place of the zone he is in for so many seconds. */
    walks(to: { readonly x: number; readonly z: number }, seconds: number) { const s = seat.where()!; seat.faces(Math.atan2(to.x - s.x, to.z - s.z), 0); key('KeyW'); this.on(seconds); leave('KeyW'); this.on(0.1) },
  }
}

/** What is wrong with going from one station of the line to another by E alone. */
function rides(on: IslandAfoot, a: number, b: number): string | null {
  const far = on.isle.far!.at(-1)!, stops = far.posts.filter((p) => p.post.what === 'station').map((p) => p.zone), from = stops[a]!, to = stops[b]!, what = `island ${on.isle.seed}, from the station in ${from} to that in ${to}`
  const he = player(on, from), first = he.stairsAt(a)
  he.seat.stand(first.foot.x, first.foot.z, Math.atan2(first.top.x - first.foot.x, first.top.z - first.foot.z))
  he.on(1.8)
  he.walks(first.on, 5.5)
  const deck = he.seat.where()!
  if (Math.abs(deck.feet - first.high - he.up(first.on.x, first.on.z)) > 0.1) return `${what}: he is not on the deck but ${deck.feet.toFixed(2)} m up`
  let waited = 0
  while (!he.boards.at(he.seat.where()!) && waited < 400) { he.on(1, 0.1); waited++ }
  if (waited >= 400) return `${what}: no cabin in ${waited} seconds`
  he.jump(); he.key('KeyE'); he.on(1.7)
  if (!he.seat.carried()) return `${what}: E does not take him along`
  const step = he.jump()
  if (step > FAST) return `${what}: a jump of ${step.toFixed(0)} m a second as he gets on`
  for (let i = 0; i < 12000; i++) {
    he.on(0.1, 0.1)
    const goal = he.stairsAt(b), at = he.seat.where()!
    if (Math.hypot(at.x - goal.of!.x, at.z - goal.of!.z) > 20) continue
    he.key('KeyE'); he.on(0.1)
    if (he.seat.carried()) continue
    const jump = he.jump()
    he.on(1.6)
    if (jump > FAST) return `${what}: a jump of ${jump.toFixed(0)} m a second on the way`
    if (he.zone() !== to) return `${what}: he is in ${he.zone()}`
    const s = he.seat.where()!, w = he.world()!
    if (Math.abs(floorAt(w, s.x, s.z, s.feet) - s.feet) > 0.05 || !roomAt(w, s.x, s.z, s.feet)) return `${what}: no room where he gets off`
    // Down its stairs and on.
    he.walks(goal.on, 3); he.walks(goal.foot, 6)
    const down = he.seat.where()!
    if (Math.abs(down.feet - he.up(down.x, down.z)) > 0.3) return `${what}: he does not come down, but stands ${down.feet.toFixed(2)} m up`
    he.key('Escape'); he.on(1.4)
    const o = areaSpec(to)
    return he.ups.length === 1 && Math.hypot(he.ups[0]!.x - o.x - down.x, he.ups[0]!.z - o.z - down.z) < 1 ? null : `${what}: Escape brings him up somewhere else`
  }
  return `${what}: he never comes there`
}

describe('every station of a gondola from zone to zone takes him to every other', () => {
  it.each(ISLANDS)('on island %i', (seed) => {
    const isle = withLine(playIsle(seed, landingZoo(seed), 'squares', DAYS).isle)
    expect(isle, 'an island over which no such line can be laid says nothing').not.toBeNull()
    const on = islandAfoot(isle!, 1), stops = isle!.far!.at(-1)!.posts.filter((p) => p.post.what === 'station')
    const faults = stops.flatMap((_, a) => stops.flatMap((_q, b) => (a === b ? [] : [rides(on, a, b)]))).filter((f) => f !== null)
    on.dispose()
    expect(faults).toEqual([])
  }, 400_000)
})
