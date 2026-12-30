/**
 * The keeper rooms as the frame draws them (roomView.ts): nothing of them on any other night; on the one night the pens' fences whole
 * and open at their keeper's gates, the zone you are under and its tunnels round you, the eye below ground, the rain gone
 * there, the hand that goes to the wheel and in behind the terminal, and what its little gate says.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { HATCH_PEEK, ROOM, ROOM_LOOK } from '../data/room.ts'
import { gateHeld } from '../data/hubs.ts'
import { TERMINAL } from '../data/terminal.ts'
import { PLAYER } from '../data/breach.ts'
import { nightOf } from '../frontback/night.ts'
import { groundAt } from '../ground/world.ts'
import { depthUnder, tunnelLegs } from '../breach/roomPlace.ts'
import { ART } from './roomPieces.ts'
import { fromCheckpoint, hold, tick as step, using, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { oneNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachScenery, breachView } from './firstPersonView.ts'

const roomed = fromCheckpoint(oneNight('compact'))
const { level } = roomed.act
const zone = level.rooms!.findIndex((r) => r.pens.some((h) => h.hold === 'out' && h.fence === 'whole'))
const room = level.rooms![zone]!
const out = room.pens.findIndex((h) => h.hold === 'out')

/** You put down at a place, above ground or below it, every animal dead. */
const placed = (p: Played, at: { x: number; z: number }, below: boolean): Played => {
  const { feet: _f, ...player } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...player, at: { x: at.x, z: at.z }, inside: null, underground: below ? room.pens[out]!.pen : null } } } }
}
const tick = (p: Played, input: Partial<FirstPersonInput>): Played => step(p, { ...IDLE_INPUT, ...input })
const moveOf = (p: Played) => p.act.breach.rooms!.move
const seen = (p: Played) => breachView(p.act, []).entities

describe('the rooms in the frame', () => {
  it("on the map's night without them nothing of them is drawn", () => {
    const found = referencePark('compact')
    const mapped = fromCheckpoint(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')).act
    const view = breachView(mapped, [])
    expect(view.entities.filter((e) => e.key.startsWith('zone'))).toEqual([])
    expect(view.room).toBeUndefined()
  })

  it("the fences of its pens stop either side of each keeper's gate, and each pen's gate stands shut", () => {
    const scenery = breachScenery(level, roomed.act.park).entities
    for (const h of level.rooms!.flatMap((r) => r.pens.filter((x) => x.fence === 'whole'))) {
      const fences = scenery.filter((e) => e.key.startsWith(`pen:${h.pen}:fence:`) && e.length !== null)
      expect(fences.length).toBeGreaterThan(0)
      for (const e of fences) {
        const alongX = Math.abs(Math.sin(e.facing)) < 0.5
        const [along, across, gAlong, gAcross] = alongX ? [e.at.x, e.at.z, h.gate.at.x, h.gate.at.z] : [e.at.z, e.at.x, h.gate.at.z, h.gate.at.x]
        if (Math.abs(across - gAcross) > 0.5) continue
        expect(Math.abs(gAlong - along)).toBeGreaterThanOrEqual(e.length! / 2 + ROOM_LOOK.wicketSpanMetres / 2 - 1e-6)
      }
      expect(scenery.filter((e) => e.asset === 'gate.pen' && e.key === `pen:${h.pen}:gate`).map((e) => e.clip)).toEqual(['closed'])
    }
  })

  it('below, wherever you can stand in a tunnel a piece of it stands round you', () => {
    // So nothing above ground shows (the hand's walk, 2026-12-20, frame 079).
    const round = seen(placed(roomed, room.pens[out]!.gate.inside, true)).filter((e) => ([ART.tunnel, ART.corner, ART.shaft] as string[]).includes(e.asset))
    for (const h of room.pens) for (const [a, b] of tunnelLegs(h)) for (let t = 0; t <= 1; t += 0.01) {
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      expect(round.some((e) => {
        const [dx, dz] = [p.x - e.at.x, p.z - e.at.z]
        const [x, z] = [dx * Math.cos(e.facing) - dz * Math.sin(e.facing), dx * Math.sin(e.facing) + dz * Math.cos(e.facing)]
        if (e.asset === ART.shaft) return Math.abs(x) <= 1.5 && z >= -1.5 && z <= 2.5 + 1e-6
        return Math.abs(x) <= (e.length ?? 3.2) / 2 + 1e-6 && Math.abs(z) <= 1.6 + 1e-6
      }), `pen ${h.pen} at ${t}`).toBe(true)
    }
  })

  // 2026-12-23 (playtest two-4, 1509): the red lamp of the siren of then lay in the gutters of the tunnel outside its shut door, and was taken for blood.
  it("no lamp of the room reaches down a tunnel whose door is shut, its bay's and its terminal's among them", () => {
    const h = room.pens[out]!
    const [mouth, next] = tunnelLegs(h)[0]!
    const long = Math.hypot(next.x - mouth.x, next.z - mouth.z)
    const down = (m: number) => breachView(placed(roomed, { x: mouth.x + ((next.x - mouth.x) * m) / long, z: mouth.z + ((next.z - mouth.z) * m) / long }, true).act, [])
    expect(down(0.5).room!.behindDoor).toBeUndefined()
    const shut = down(Math.min(long, 8))
    const { min, max } = shut.room!.behindDoor!
    for (const e of shut.entities.filter((x) => ['keeper.terminal', ART.floor, ART.bay, ART.bench, ART.rack].includes(x.asset as never))) {
      expect(e.at.x > min.x && e.at.x < max.x && e.at.z > min.z && e.at.z < max.z, e.key).toBe(true)
    }
  })

  it("above ground the empty pen's gate stands bent; below, the eye is on the tunnel's floor, no rain falls, and each pane shows what stands over it", () => {
    const h = room.pens[out]!
    const above = breachView(placed(roomed, h.gate.inside, false).act, [])
    expect(above.room?.below).toBe(false)
    expect(above.entities.find((e) => e.key === `zone${zone}:room:wicket:${out}`)?.clip).toBe('bent')
    expect(above.entities.find((e) => e.key === `zone${zone}:room:hatch:${out}`)?.at.y).toBeCloseTo(groundAt(level, h.gate.inside), 6)
    const p = placed(roomed, h.gate.inside, true)
    const below = breachView(p.act, [])
    expect(below.room?.below).toBe(true)
    expect(below.camera.at.y).toBeCloseTo(PLAYER.eyeHeight - ROOM.floorDepthMetres - depthUnder(level, room), 6)
    expect(below.rain).toBe(false)
    expect(below.entities.filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual(room.pens.map(() => 1))
    const raptor = roomed.act.breach.actors.find((a) => a.kind === 'velociraptor')!
    const watch: Played = { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => (a.id === raptor.id ? { ...a, mode: 'rest' as const, at: h.gate.inside } : a)) } } }
    expect(seen(watch).filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual(room.pens.map((_, i) => (i === out ? 2 : 1)))
  })

  // Found by a fresh player (one-1, 479 to 482, 2026-12-23): going down, the view jumped outside, then to a slab in black with plants hanging in it.
  it('down a hatch you go over its rim and down its shaft, and up again by the shaft: your eye is never in the ground or the concrete', () => {
    const h = room.pens[out]!
    const pen = groundAt(level, h.gate.inside)
    // The room under it lies as deep as its zone's: from the lid down, heights are the room's own.
    const over = (p: Played, below: boolean): number => breachView(p.act, []).camera.at.y - (below ? -depthUnder(level, room) : pen)
    const off = (p: Played): number => Math.hypot(p.act.breach.player.at.x - h.gate.inside.x, p.act.breach.player.at.z - h.gate.inside.z)
    for (const [side, ahead] of [[0, 2], [2, 0], [-1.6, 1], [2.3, -0.7]] as const) {
      const [s, c] = [Math.sin(h.facing), Math.cos(h.facing)]
      const from = { x: h.gate.inside.x - s * ahead + c * side, z: h.gate.inside.z - c * ahead - s * side }
      let p = tick(placed(roomed, from, false), using(placed(roomed, from, false)))
      for (let i = 0; i < 300 && p.act.breach.player.underground === null; i++) p = tick(p, using(p))
      expect(moveOf(p)?.kind, `from ${side}, ${ahead}`).toBe('down')
      const ways: string[] = []
      while (moveOf(p) !== undefined) {
        const view = breachView(p.act, [])
        const below = view.room!.below
        const eye = over(p, below)
        ways.push(below ? 'below' : 'above')
        // Lower than a hand over the rim's highest edge, you are inside it.
        if (eye < 1.45) expect(off(p), `eye ${eye.toFixed(2)}`).toBeLessThan(0.8)
        // Its hatch and the shaft under it are there to be seen the whole way, above ground and below.
        expect(view.entities.some((e) => e.asset === ART.shaft && Math.hypot(e.at.x - h.gate.inside.x, e.at.z - h.gate.inside.z) < 0.01)).toBe(true)
        expect(view.entities.some((e) => e.key === `zone${zone}:room:hatch:${out}`)).toBe(true)
        p = tick(p, {})
      }
      expect(ways.indexOf('below')).toBeGreaterThan(0)
      expect(ways.slice(ways.indexOf('below')).includes('above')).toBe(false)
      // And up to look: along the tunnel's floor to the ladder, then up the shaft.
      const [a, b] = tunnelLegs(h).at(-1)!
      const d = Math.hypot(a.x - b.x, a.z - b.z)
      p = placed(p, { x: h.gate.inside.x + ((a.x - b.x) / d) * 1.6, z: h.gate.inside.z + ((a.z - b.z) / d) * 1.6 }, true)
      p = tick(p, { ...using(p), crouch: true })
      expect(moveOf(p)?.kind).toBe('peek')
      while (moveOf(p) !== undefined) {
        const eye = over(p, breachView(p.act, []).room!.below)
        if (eye > -ROOM.floorDepthMetres + 2.6) expect(off(p), `eye ${eye.toFixed(2)}`).toBeLessThan(0.8)
        p = tick(p, { crouch: true })
      }
      // However low you held yourself, under the lid you look out over the rim.
      expect(over(p, false)).toBeCloseTo(HATCH_PEEK.eyeMetres, 1)
    }
  })

  it("your hand goes to a hatch's wheel and round with its knob, and in behind the terminal, and E does nothing where it does not go", () => {
    const h = room.pens[out]!
    const handOf = (p: Played) => breachView(p.act, []).hands!.reach
    // (The guard post's paper has gone down first: both hands were on it.)
    let p = hold(placed(roomed, { x: h.gate.inside.x - Math.sin(h.facing) * 1.4, z: h.gate.inside.z - Math.cos(h.facing) * 1.4 }, false), 1.5)
    const facing = (q: Played, yaw: number): Played => ({ ...q, act: { ...q.act, breach: { ...q.act.breach, player: { ...q.act.breach.player, yaw } } } })
    // Looked away from, the wheel is nobody's.
    const away = facing(p, h.facing)
    expect(handOf(away)).toBeNull()
    expect(tick(away, { ...IDLE_INPUT, use: true }).act.breach.rooms!.zones[zone]!.wheels[out]).toBe(0)
    p = facing(p, h.facing + Math.PI)
    const rest = handOf(p)!
    expect([rest.grip, rest.done]).toEqual(['crank', null])
    p = hold(p, ROOM.wheelSeconds / 2, { use: true })
    const half = handOf(p)!
    expect(half.done).toBeCloseTo(0.5, 1)
    expect(Math.hypot(half.at.x - rest.at.x, half.at.y - rest.at.y, half.at.z - rest.at.z)).toBeGreaterThan(0.2)
    // Turning it, one may look behind oneself.
    p = facing(hold(p, ROOM.wheelSeconds / 4, { use: true }), h.facing)
    expect(tick(p, { ...IDLE_INPUT, use: true }).act.breach.rooms!.zones[zone]!.wheels[out]).toBeGreaterThan(p.act.breach.rooms!.zones[zone]!.wheels[out]!)
    p = facing(hold(placed(roomed, room.lever.at, true), 1.5), room.lever.facing)
    const waits = handOf(p)!, casing = seen(p).find((e) => e.asset === 'keeper.terminal')!, toWall = { x: -Math.sin(casing.facing), z: -Math.cos(casing.facing) }
    expect([waits.grip, waits.done, waits.behind!.in]).toEqual(['behind', null, 0])
    // One press; and a while on it is round behind the casing, nearer the wall than its middle.
    p = hold(tick(p, { ...IDLE_INPUT, use: true }), 4)
    const inside = handOf(p)!
    expect([inside.grip, inside.behind!.in]).toEqual(['behind', 1])
    expect((inside.at.x - casing.at.x) * toWall.x + (inside.at.z - casing.at.z) * toWall.z).toBeGreaterThan(0.2)
    p = hold(p, TERMINAL.seconds - 2)
    expect(p.act.breach.rooms!.zones[zone]!.thrownAt).toBeDefined()
    expect([handOf(p), breachView(p.act, []).hands!.torn !== undefined]).toEqual([null, true])
    expect(seen(p).find((e) => e.asset === 'keeper.terminal')?.clip).toBe('dead')
    // His eyes are used to the glass: for a while after it is dark he makes out little.
    const dazed = (q: Played): number => breachView(q.act, []).room!.dazed ?? 0
    expect([dazed(p), dazed(hold(p, TERMINAL.dark.stays + TERMINAL.dark.back))]).toEqual([1, 0])
    expect(breachView(hold(p, 4).act, []).hands!.torn).toBeUndefined()
  })
})

describe('the terminal among several rooms', () => {
  it('its little gate says how many rooms still hold the town gate, and says it in every one of them', () => {
    const many = roomed.act
    const zones = many.level.rooms!
    const under = (z: number, signalled: readonly number[]) => {
      const night = many.breach.rooms!
      const breach = { ...many.breach, player: { ...many.breach.player, at: zones[z]!.lever.at, inside: null, underground: zones[z]!.pens[0]!.pen }, rooms: { ...night, zones: night.zones.map((x, i) => (signalled.includes(i) ? { ...x, thrownAt: many.breach.tick } : x)) } }
      return breachView({ ...many, breach }, []).entities.find((e) => e.asset === 'keeper.terminal')!
    }
    expect(zones.length).toBeGreaterThan(1)
    const left = (e: { readonly variant?: number }): number => gateHeld(e.variant!).held.length
    expect([left(under(0, [])), left(under(1, [])), left(under(1, [0]))]).toEqual([zones.length, zones.length, zones.length - 1])
    // The one he is in stays till he has seen its slat fall.
    expect(left(under(0, [0]))).toBe(zones.length)
    expect([under(0, []).clip, under(0, [0]).clip]).toEqual(['on', 'dead'])
  })

  // Fresh player one-3, 2026-12-23: "a ratchet and a heavy clunk" far off after the first of the sirens there were then sent him back across the hall to see what had opened.
  it("its wires out, the slat that falls is heard at the terminal and seen there, and only then counted aloud", () => {
    const z = level.rooms!.findIndex((r) => r.pens.length > 1)
    const lever = level.rooms![z]!.lever
    let p = placed(roomed, lever.at, true)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, yaw: lever.facing, underground: level.rooms![z]!.pens[0]!.pen }, mapNight: { ...p.act.breach.mapNight!, lockdown: { tick: p.act.breach.tick, at: 'town' as const } } } } }
    for (let i = 0; i < (TERMINAL.seconds + 4) * 30 && !p.events.some((e) => e.kind === 'sensorOut'); i++) p = tick({ ...p, events: [] }, { ...IDLE_INPUT, use: true })
    const { sounds, entities } = breachView(p.act, p.events)
    const bolt = sounds.find((c) => c.sound === 'wire.slat')!
    const machine = entities.find((e) => e.asset === 'keeper.terminal')!
    expect(bolt.at).not.toBeNull()
    expect(Math.hypot(bolt.at!.x - machine.at.x, bolt.at!.z - machine.at.z)).toBeLessThan(ROOM.panel.deepMetres + 0.1)
    expect(sounds.some((c) => c.sound === 'job.done')).toBe(false)
    expect(sounds.find((c) => c.line === 'you.one')!.after!).toBeGreaterThan(bolt.after!)
  })
})
