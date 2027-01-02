/**
 * At night, what looks open is open, and what looks shut is shut (the four nights of 2027-01-01). Each on the first island that has what it is about; tools/play/openShut.ts looks for the next such place on all of a night's picture, which these do not draw.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { LandTunnel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { YARD } from '../data/yard.ts'
import { PLAYER } from '../data/breach.ts'
import { FOOTPRINTS } from '../data/footprints.ts'
import { HEIGHTS } from '../data/ground.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { roundStop, yourEye } from '../ground/sight.ts'
import { below, fitsAt, floorAt, groundAt, worldOf } from '../ground/world.ts'
import { groundOf } from '../land/ground.ts'
import { onRectangle } from '../land/bodies.ts'
import { goes, on, put, zoneWith } from '../testing/zonesLaid.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { placed, planOf, surfacesOf } from '../../level/built.ts'
import { openingPoint } from './opening.ts'
import { inHisTunnel, pensIn, stairAt, tunnelWay } from './roomPlace.ts'
import { goneNow } from './tide.ts'
import { usableOf } from './usable.ts'

describe('what looks open is open, what looks shut is shut', () => {
  it('a round door has its leaf and is used from his tunnel, also where the animal of its pen stands in the house tonight', () => {
    const { act, it: asleep } = zoneWith(6, (a) => pensIn(a.level).find(({ h }) => h.stall !== undefined && h.keeps !== undefined && a.level.land?.below?.doors.some((d) => d.pen === h.pen) === true)?.h.pen ?? null), { level } = act
    // And so has every other on that ground: none is shut by the ground alone.
    for (const d of level.land!.below!.doors) expect(pensIn(level).some(({ h }) => h.pen === d.pen && h.comesUp === true), `the door of pen ${d.pen}`).toBe(true)
    const pen = pensIn(level).find(({ h }) => h.pen === asleep && h.comesUp === true)!.h, door = level.land!.below!.doors.find((d) => d.pen === asleep)!, from = put(act, { ...pen.gate.outside, y: door.y }, pen.gate.at)
    expect(usableOf(level, from.breach)?.kind).toBe('gate')
    const through = goes(from, 4, (t) => ({ use: t > 3 && t < 9 })).breach.player
    expect(distance(through.at, pen.gate.inside)).toBeLessThan(0.6)
  }, 120_000)

  it('behind the store of a keepers’ yard he walks, up its steps he comes on to the dock, and a round goes out between its rails', () => {
    const { act, it: yard } = zoneWith(6, (a) => breachScenery(a.level, a.park, a.risk).entities.find((e) => e.asset === 'building.yard') ?? null), { level } = act, w = worldOf(level)
    const c = Math.cos(yard.facing), s = Math.sin(yard.facing), at = (x: number, z: number): Spot => on(level, { x: yard.at.x + (x * c + z * s) * yard.scale, z: yard.at.z + (z * c - x * s) * yard.scale })
    // Between the store's back and the rail, along all of it.
    const [a, b] = [at(8, -11.25), at(-4, -11.25)], went = goes(put(act, a, b), 12, { moveZ: 1 }).breach.player
    expect(distance(went.at, a)).toBeGreaterThan(distance(a, b) - 3)
    const foot = at(YARD.steps.x, YARD.steps.foot + 0.5), up = goes(put(act, foot, at(YARD.steps.x, 0)), 3.5, { moveZ: 1 }).breach.player
    expect(up.feet! - foot.y).toBeCloseTo(YARD.dock.high * YARD.scale, 1)
    // Out by its left side, where nothing stands before the rail; the rail itself holds him.
    const inside = put(act, at(-10.9, 2), at(-14, 2)), { player } = inside.breach, eye = yourEye(level, player), stop = roundStop(level, eye, forward(player.yaw), 0, 4, goneNow(level, inside.breach))
    expect(stop.by === null || stop.by === 'ground' || !stop.by.id.startsWith('yard')).toBe(true)
    expect(fitsAt(w, at(-11.82, 2), groundAt(level, at(-11.82, 2)), PLAYER.radius, HEIGHTS.you.stand)).toBe(false)
    // And over its lowest plank he climbs, as over the low rail of every other yard, out and in again (2027-01-02: it held him for half a minute).
    const local = (p: Vec2): number => ((p.x - yard.at.x) * c - (p.z - yard.at.z) * s) / yard.scale, out = goes(inside, 4, { moveZ: 1 }), back = goes(put(out, on(level, out.breach.player.at), at(-10.9, 2)), 5, { moveZ: 1 })
    expect(local(out.breach.player.at)).toBeLessThan(-12.1)
    expect(local(back.breach.player.at)).toBeGreaterThan(-11.5)
  }, 120_000)

  it('at the foot and at the head of every stair of a zone’s houses he goes on', () => {
    const { act } = zoneWith(6, (a) => (a.level.houses?.houses.some((h) => h.plan === 'motherHouse') === true ? true : null)), { level } = act, w = worldOf(level), held: string[] = []
    const walked = (from: Spot, d: Vec2, far: number, crouch = false): { readonly far: boolean; readonly at: Spot } => { const end = goes(put(act, from, add(from, d)), far / (crouch ? PLAYER.crouch : PLAYER.walk) + 1, { moveZ: 1, crouch }).breach.player; return { far: (end.at.x - from.x) * d.x + (end.at.z - from.z) * d.z > far, at: { ...end.at, y: end.feet! } } }
    for (const h of level.houses!.houses.filter((x) => x.plan === 'motherHouse')) for (const s of surfacesOf([h])) {
      if (s.axis === null || Math.abs(s.y1 - s.y0) < 1) continue
      const { min, max } = s.box, along = s.axis, wide = (along === 'x' ? max.z - min.z : max.x - min.x) / 2
      for (const end of [-1, 1] as const) {
        const d: Vec2 = along === 'x' ? { x: end, z: 0 } : { x: 0, z: end }, edge: Vec2 = { x: d.x === 0 ? (min.x + max.x) / 2 : end < 0 ? min.x : max.x, z: d.z === 0 ? (min.z + max.z) / 2 : end < 0 ? min.z : max.z }, high = end < 0 ? s.y0 : s.y1
        const from = add(edge, scale(d, -0.8)), y = floorAt(w, from, high + 1)
        if (!fitsAt(w, from, y, PLAYER.radius, HEIGHTS.you.stand)) continue
        // Straight on, stooped where it goes in under the boards, or off it to a side from as far as he comes.
        const on_ = walked({ ...from, y }, d, 1.3)
        if (!on_.far && !walked({ ...from, y }, d, 1.3, true).far && ![{ x: -d.z, z: d.x }, { x: d.z, z: -d.x }].some((a) => walked(on_.at, a, wide + 0.5).far)) held.push(`${high.toFixed(1)} up at ${edge.x.toFixed(1)},${edge.z.toFixed(1)}`)
      }
    }
    expect(held).toEqual([])
  }, 120_000)

  it('the command center is as square to his feet as to his eyes, and its door keeps him out', () => {
    const { act } = zoneWith(6, (a) => (a.level.byRoad !== true && a.level.geometry.colliders.some((c) => c.id.startsWith('bunker:')) ? true : null)), { level } = act, w = worldOf(level), dome = openingPoint(level, { u: 0, v: 32 }), door = openingPoint(level, { u: 0, v: 0 }), facing = Math.atan2(door.x - dome.x, door.z - dome.z)
    const stands = (p: Vec2): boolean => fitsAt(w, p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand)
    // No corner of it has room for him: each outline's own corners, a hand inside.
    for (const [x0, x1, z0, z1] of FOOTPRINTS['building.bunker:breached']!) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) {
      const p = { x: dome.x + 0.97 * (x * Math.cos(facing) + z * Math.sin(facing)), z: dome.z + 0.97 * (z * Math.cos(facing) - x * Math.sin(facing)) }
      expect(stands(p), `${x},${z}`).toBe(false)
    }
    // At the door he is stopped before its leaf, and his hand finds it shut.
    const before = openingPoint(level, { u: 0, v: -2.5 }), came = goes(put(act, on(level, before), door), 3, { moveZ: 1 })
    expect(distance(came.breach.player.at, door)).toBeGreaterThan(PLAYER.radius + 0.1)
    expect(onRectangle([-1, 1, -0.2, 0.2], door, facing, 1).length).toBeGreaterThan(0)
    const hand = usableOf(level, came.breach)
    expect(hand?.kind === 'locked' && hand.thing.what).toBe('door')
  }, 120_000)

  it('a wall of a sunk pen he begins to climb at a walk he is over, and none he sinks back from', () => {
    const { act } = zoneWith(6, (a) => ((a.level.land?.pits ?? []).some((p) => p.pen !== undefined && p.y < 0) ? true : null)), { level } = act, w = worldOf(level), g = groundOf(level.land!), sank: string[] = []
    let over = 0
    for (const [k, e] of g.edges.entries()) {
      if (e.pen === undefined || k % 3 !== 0) continue
      const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }, n = { x: -(e.b.z - e.a.z), z: e.b.x - e.a.x }, long = Math.hypot(n.x, n.z)
      for (const s of [1, -1]) {
        // Aslant at it, as he came: square at one he is over before the ground at its foot is asked.
        const u = { x: (n.x / long) * s, z: (n.z / long) * s }, d = { x: u.x * Math.cos(0.5) - u.z * Math.sin(0.5), z: u.z * Math.cos(0.5) + u.x * Math.sin(0.5) }, from = add(mid, scale(d, -1)), y = floorAt(w, from, e.low + 0.4)
        // From below, a wall he may look over from where he stands.
        if (y > e.high - 0.96 || y < e.high - 1.9 || !fitsAt(w, from, y, PLAYER.radius, HEIGHTS.you.stand)) continue
        let at = put(act, { ...from, y }, mid), top = -Infinity, far = -1, sinks = false
        for (let t = 0; t < 120 && far < 0.1 && !sinks; t++) {
          at = goes(at, 1 / 30, { moveZ: 1 })
          const { player } = at.breach, feet = player.feet!, under = floorAt(w, player.at, feet)
          far = (player.at.x - mid.x) * u.x + (player.at.z - mid.z) * u.z
          // Up off the ground before it, and then down again by more than he lets himself down from a kerb.
          if (feet > under + 0.3) top = Math.max(top, feet)
          sinks = feet < top - 0.5
        }
        if (far >= 0.1) over++
        if (sinks) sank.push(`${mid.x.toFixed(1)},${mid.z.toFixed(1)}`)
      }
      if (over + sank.length > 30) break
    }
    expect(over).toBeGreaterThan(0)
    expect(sank).toEqual([])
  }, 120_000)

  it('the leaves of the great gate, once it stands open, stop no round', () => {
    const { act } = zoneWith(6, (a) => (a.level.byRoad === true && a.level.rooms !== undefined ? true : null)), { level } = act, { at: gate, yaw } = level.way!.town.gate, from = add(gate, scale(forward(yaw), 6))
    const shot = (night: BreachAct): string | null => { const { player } = put(night, on(level, from), gate).breach, by = roundStop(level, yourEye(level, player), forward(player.yaw), 0, 9, goneNow(level, night.breach)).by; return by === null || by === 'ground' ? null : by.id }
    const tick = 9000 as BreachAct['breach']['tick'], open = { ...act, breach: { ...act.breach, tick, mapNight: { ...act.breach.mapNight!, gateOpens: 8000 as typeof tick } } }
    expect(shot({ ...act, breach: { ...act.breach, tick } })).toMatch(/way:gate/)
    expect(shot(open)).toBe(null)
  }, 120_000)

  it('a fence holds him along its whole foot, also where the ground goes down along it', () => {
    /** How far the ground beside a stretch of a pen's fence goes down along it, one body or several. */
    const falls = (level: BreachLevel): number => {
      const by = new Map<string, number[]>()
      for (const { id, shape } of level.geometry.colliders) {
        if (!/^(fence|groundFence):/.test(id) || shape.kind !== 'wall') continue
        const { a, b } = shape, long = distance(a, b), its = by.get(id.replace(/\.\d+$/, '')) ?? []
        if (long < 1) continue
        const off = { x: (-(b.z - a.z) / long) * 1.2, z: ((b.x - a.x) / long) * 1.2 }
        for (let t = 0.5; t < long; t++) { const p = { x: a.x + ((b.x - a.x) * t) / long, z: a.z + ((b.z - a.z) * t) / long }; its.push(Math.max(groundAt(level, add(p, off)), groundAt(level, add(p, scale(off, -1))))) }
        by.set(id.replace(/\.\d+$/, ''), its)
      }
      return Math.max(0, ...[...by.values()].map((ys) => Math.max(...ys) - Math.min(...ys)))
    }
    const { act } = zoneWith(6, (a) => (falls(a.level) > 1.2 ? true : null)), { level } = act, w = worldOf(level), under: string[] = []
    for (const c of level.geometry.colliders) {
      if (!/^(fence|groundFence):/.test(c.id) || c.shape.kind !== 'wall') continue
      const { a, b } = c.shape, n = Math.max(1, Math.round(distance(a, b)))
      for (let i = 0; i < n; i++) {
        const p = { x: a.x + ((b.x - a.x) * (i + 0.5)) / n, z: a.z + ((b.z - a.z) * (i + 0.5)) / n }
        for (const q of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([x, z]) => on(level, { x: p.x + x!, z: p.z + z! }))) if (below(level, q) === null && fitsAt(w, q, q.y, PLAYER.radius, HEIGHTS.you.stand) && distance(q, p) < c.shape.thickness / 2 + PLAYER.radius) under.push(`${c.id} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`)
      }
    }
    expect(under).toEqual([])
  }, 120_000)

  it('takes hold of a round door from before it, and not down through the turf behind it', () => {
    const { act, it: doors } = zoneWith(6, (a) => {
      const all = pensIn(a.level).flatMap(({ h }) => (h.comesUp === true && h.hold !== 'out' && a.level.land?.below?.doors.some((d) => d.pen === h.pen) === true ? [h.gate] : []))
      return all.length > 0 ? all : null
    })
    // As high as the turf bears him there.
    const { level } = act, turf = (p: Vec2): number => floorAt(worldOf(level), p, groundAt(level, p) + 2.6), grips = (p: Vec2, gate: Vec2): boolean => usableOf(level, put(act, { ...p, y: turf(p) }, gate).breach)?.kind === 'gate'
    for (const { at: door, inside } of doors) {
      const out = scale(add(inside, scale(door, -1)), 1 / distance(inside, door)), to = (ahead: number, aside: number): Vec2 => add(door, { x: out.x * ahead - out.z * aside, z: out.z * ahead + out.x * aside })
      const behind = [-0.4, -0.9, -1.4, -1.9, -2.3].flatMap((k) => [-1.8, -0.9, -0.3, 0.3, 0.9, 1.8].map((v) => to(k, v))).filter((p) => below(level, { ...p, y: turf(p) }) === null)
      expect([grips(to(1.5, 0), door), behind.filter((p) => grips(p, door)).length]).toEqual([true, 0])
    }
  })

  it('lets a round through over the earth of a flower bed, between its flowers, and ends it in the earth', () => {
    const { act, it: bed } = zoneWith(6, (a) => a.level.land?.stands.find((s) => s.kind === 'bed' && s.look === undefined) ?? null)
    const { level } = act, y = groundAt(level, bed.at), across = forward(bed.yaw), from = add(bed.at, scale(across, 2.5)), eye = { ...from, y: y + PLAYER.eyeHeight }
    const ends = (high: number): string | null => { const by = roundStop(level, eye, scale(across, -1), (y + high - eye.y) / 2.5, 2.7, goneNow(level, act.breach)).by; return by === null || by === 'ground' ? by : by.id.replace(/#.*/, '') }
    expect([ends(0.9), ends(0.2)]).toEqual([null, `land:${bed.id}`])
  })

  it('hangs no leaf of a round door that stands open into the passage that climbs to it beside its stair', () => {
    const along = ({ a, b }: LandTunnel): readonly Spot[] => Array.from({ length: 21 }, (_, k) => ({ x: a[0] + ((b[0] - a[0]) * k) / 20, z: a[1] + ((b[1] - a[1]) * k) / 20, y: a[2] + ((b[2] - a[2]) * k) / 20 }))
    // Where it is so high under the pen beside the door that his head is over its sill.
    const { act, it: climbs } = zoneWith(9, (a) => {
      const dug = a.level.land?.below, all = (dug?.doors ?? []).flatMap((d) => (d.open === true ? dug!.tunnels.filter((t) => t.cell === d.cell && t.id.endsWith(':climb') && along(t).some((p) => p.y + HEIGHTS.you.stand > d.y && distance(p, add(d.at, scale(d.out, 1))) < 2.3)) : []))
      return all.length > 0 ? all : null
    })
    const w = worldOf(act.level)
    for (const p of climbs.flatMap(along)) expect(fitsAt(w, p, p.y, PLAYER.radius, HEIGHTS.you.stand), `${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(true)
  }, 120_000)

  // The four nights of 2027-01-02.
  it('a keepers’ door above the ground stands in a wall, and nobody walks through it', () => {
    const above = ({ level }: BreachAct) => (level.rooms ?? []).flatMap((r) => r.ways).filter((w) => w.own === undefined && !inHisTunnel(level, w)), { act } = zoneWith(1264, (a) => (above(a).length > 0 ? true : null)), { level } = act
    for (const { door } of above(act)) {
      const u = scale(add(door.before, scale(door.at, -1)), 1 / distance(door.before, door.at)), from = add(door.at, scale(u, 2.5)), end = goes(put(act, on(level, from), door.at), 3, { moveZ: 1 }).breach.player.at
      expect((door.at.x - end.x) * u.x + (door.at.z - end.z) * u.z, 'metres past its leaf').toBeLessThan(0.3)
    }
  }, 120_000)

  it('an hotel’s doorway to its kitchen lets him through from either side, and the half door of its cage that holds him is there to be seen', () => {
    const { act, it: hotel } = zoneWith(1264, (a) => a.level.houses?.houses.find((h) => h.plan === 'hotel') ?? null), { level } = act
    const at = (x: number, z: number): Spot => on(level, placed(hotel, { x, z })), walls = planOf(hotel).parts.flatMap((p) => (p.k === 'wall' ? [p] : [])), side = walls.find((p) => p.a.x === 46 && p.b.x === 46 && p.from === 0 && (p.open ?? []).some((o) => p.a.z + o.at < 20))!
    for (const o of side.open!.filter((x) => x.fill === 'open' && side.a.z + x.at < 20)) for (const s of [1, -1]) {
      const z = side.a.z + o.at, end = goes(put(act, at(46 - s * 1.3, z), at(46 + s, z)), 2.5, { moveZ: 1 }).breach.player.at
      expect(distance(end, at(46 - s * 1.3, z)), `through the doorway at ${z}`).toBeGreaterThan(2.4)
    }
    let half = 0
    walls.forEach((p) => p.open?.forEach((o) => {
      if (o.fill !== 'leaf') return
      const long = distance(p.a, p.b), mid = add(p.a, scale({ x: (p.b.x - p.a.x) / long, z: (p.b.z - p.a.z) / long }, o.at)), leaf = at(mid.x, mid.z), { entities } = breachView(put(act, at(mid.x, mid.z + 2), leaf), [])
      half++
      expect(entities.some((e) => e.asset === 'built.mover' && e.variant === 9 && distance(e.at, leaf) < 1.2), 'the half door is drawn').toBe(true)
    }))
    expect(half).toBeGreaterThan(0)
  }, 120_000)

  // Where the ladder comes up under the bars (nearer than 3 m): one came up 6.7 m from them, out of his hand's reach.
  it('under a ramp’s bars he goes as soon as his eye is clear of them, and one hold of E takes him up the ladder and has them up', () => {
    const { act, it: m } = zoneWith(6, (a) => a.level.land?.below?.mouths.find((x) => a.level.rooms!.some((r) => r.ways.some((w) => w.own === undefined && distance(w.door.at, x.at) < 3))) ?? null), { level } = act, n = level.land!.below!.mouths.indexOf(m), share = (a: BreachAct): number => a.breach.rooms!.arches?.[n] ?? 0
    const before = { ...add(m.at, scale(m.out, -1.2)), y: m.y }
    // As far as three seconds of E had them as the players counted them, 0.853; with the 0.856 it took he was held by what hung a hand's breadth over his eyes.
    let wound = put(act, before, m.at)
    while (share(wound) < 0.83) wound = goes(wound, 1 / 30, { use: true })
    expect(share(wound)).toBeLessThan(0.856)
    const gone = goes(wound, 2, { moveZ: 1 }).breach.player.at
    expect((gone.x - m.at.x) * m.out.x + (gone.z - m.at.z) * m.out.z, 'metres past the bars').toBeGreaterThan(1)
    // And lower, where they hang before his eyes, they hold him.
    const low = goes(goes(put(act, before, m.at), 2, (t) => ({ use: t > 0 })), 2, { moveZ: 1 }).breach.player.at
    expect((low.x - m.at.x) * m.out.x + (low.z - m.at.z) * m.out.z).toBeLessThan(0)
    const way = level.rooms!.flatMap((r) => r.ways).find((w) => w.own === undefined && distance(w.door.at, m.at) < 3)!, stair = stairAt(way), { feet: _f, ...down } = put(act, { ...way.at, y: 0 }, stair).breach.player
    const held = goes({ ...act, breach: { ...put(act, { ...way.at, y: 0 }, stair).breach, player: { ...down, underground: way.id } } }, 12, { use: true })
    expect(held.breach.player.underground).toBeNull()
    expect(share(held)).toBe(1)
  }, 120_000)

  it('at the foot of a ladder he stands before its rungs and comes to no place behind them', () => {
    const { act } = zoneWith(6, (a) => (a.level.rooms?.some((r) => r.ways.some((w) => w.own === undefined)) ? true : null))
    for (const room of act.level.rooms!) for (const way of room.ways) for (const aside of [-0.5, 0, 0.5]) {
      const u = tunnelWay(way), rungs = stairAt(way), from = add(way.at, add(scale(u, 1.4), { x: u.z * aside, z: -u.x * aside })), { feet: _f, ...you } = put(act, { ...from, y: 0 }, add(rungs, { x: u.z * aside, z: -u.x * aside })).breach.player
      const end = goes({ ...act, breach: { ...put(act, { ...from, y: 0 }, rungs).breach, player: { ...you, underground: way.id } } }, 3, { moveZ: 1 }).breach.player.at
      expect((end.x - rungs.x) * u.x + (end.z - rungs.z) * u.z, 'metres before the rungs').toBeGreaterThan(PLAYER.radius)
    }
  }, 120_000)
})
