/**
 * The keeper rooms as the frame draws them (roomView.ts): nothing of them on any other night; on the one night the pens' fences whole
 * and open at their keeper's gates, the zone you are under and its tunnels round you, the eye below ground, the rain gone
 * there, the hand that goes in behind the terminal, and what its little gate says.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { ROOM, ROOM_LOOK } from '../data/room.ts'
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
const out = room.pens.findIndex((h) => h.hold === 'out'), way = room.ways[0]!

/** You put down at a place, above ground or below it, every animal dead. */
const placed = (p: Played, at: { x: number; z: number }, below: boolean): Played => {
  const { feet: _f, ...player } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...player, at: { x: at.x, z: at.z }, inside: null, underground: below ? way.id : null } } } }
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
    const round = seen(placed(roomed, way.at, true)).filter((e) => ([ART.tunnel, ART.corner, ART.shaft] as string[]).includes(e.asset))
    for (const h of room.ways) for (const [a, b] of tunnelLegs(h)) for (let t = 0; t <= 1; t += 0.01) {
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      expect(round.some((e) => {
        const [dx, dz] = [p.x - e.at.x, p.z - e.at.z]
        const [x, z] = [dx * Math.cos(e.facing) - dz * Math.sin(e.facing), dx * Math.sin(e.facing) + dz * Math.cos(e.facing)]
        if (e.asset === ART.shaft) return Math.abs(x) <= 1.5 && z >= -1.5 && z <= 2.5 + 1e-6
        return Math.abs(x) <= (e.length ?? 3.2) / 2 + 1e-6 && Math.abs(z) <= 1.6 + 1e-6
      }), `way ${h.id} at ${t}`).toBe(true)
    }
  })

  // 2026-12-23 (playtest two-4, 1509): the red lamp of the siren of then lay in the gutters of the tunnel outside its shut door, and was taken for blood.
  it("no lamp of the room reaches down a tunnel whose door is shut, its bay's and its terminal's among them", () => {
    const [mouth, next] = tunnelLegs(way)[0]!
    const long = Math.hypot(next.x - mouth.x, next.z - mouth.z)
    const down = (m: number) => breachView(placed(roomed, { x: mouth.x + ((next.x - mouth.x) * m) / long, z: mouth.z + ((next.z - mouth.z) * m) / long }, true).act, [])
    expect(down(0.5).room!.behindDoor).toBeUndefined()
    const shut = down(Math.min(long, 8))
    const { min, max } = shut.room!.behindDoor!
    for (const e of shut.entities.filter((x) => ['keeper.terminal', ART.floor, ART.bay, ART.bench, ART.rack].includes(x.asset as never))) {
      expect(e.at.x > min.x && e.at.x < max.x && e.at.z > min.z && e.at.z < max.z, e.key).toBe(true)
    }
  })

  it("above ground the empty pen's gate stands bent; below, the eye is on the passage's floor and no rain falls", () => {
    const h = room.pens[out]!
    const above = breachView(placed(roomed, h.gate.inside, false).act, [])
    expect(above.room?.below).toBe(false)
    expect(above.entities.find((e) => e.key === `zone${zone}:room:wicket:${out}`)?.clip).toBe('bent')
    const below = breachView(placed(roomed, way.at, true).act, [])
    expect(below.room?.below).toBe(true)
    expect(below.camera.at.y).toBeCloseTo(PLAYER.eyeHeight - ROOM.floorDepthMetres - depthUnder(level, room), 6)
    expect(below.rain).toBe(false)
  })

  // Found by a fresh player (one-1, 479 to 482, 2026-12-23): going down, the view jumped outside, then to a slab in black with plants hanging in it.
  it('down by a door you go in at it and down its stair, and up again by it: the picture changes once, and there is no jump in your eye', () => {
    const start = (at: { x: number; z: number }, below: boolean, yaw: number): Played => { const p = placed(roomed, at, below); return { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, yaw, ...(below ? {} : { feet: groundAt(level, at) }) } } } } }
    const [a, b] = tunnelLegs(way).at(-1)!
    for (const [kind, from] of [['down', start(way.door.before, false, way.door.facing)], ['up', start(way.at, true, Math.atan2(a.x - b.x, a.z - b.z))]] as const) {
      let p = tick(from, using(from))
      for (let i = 0; i < 60 && moveOf(p) === undefined; i++) p = tick(p, using(p))
      expect(moveOf(p)?.kind).toBe(kind)
      const seen_: string[] = [], eyes: number[] = []
      while (moveOf(p) !== undefined) {
        const view = breachView(p.act, [])
        seen_.push(view.room!.below ? 'below' : 'above')
        eyes.push(view.camera.at.y)
        // Look from outside, version 336: he went down on a slant, through the earth beside the well, and saw a bare drum from without.
        if (view.room!.below) expect(Math.hypot(view.camera.at.x - way.at.x, view.camera.at.z - way.at.z), `${kind}: inside the well`).toBeLessThan(ROOM_ART.cage.radius)
        expect(view.entities.some((e) => (view.room!.below ? e.asset === ART.shaft : e.key === `zone${zone}:room:way:0`)), `${kind}: its own stair or its door is there`).toBe(true)
        p = tick(p, {})
      }
      expect(seen_.filter((s, i) => i > 0 && s !== seen_[i - 1]), kind).toEqual([kind === 'down' ? 'below' : 'above'])
      // As long as the stair is: this park's yard stands on a bank, and since 2027-01-02 the door in its wall is four metres up (0.35 till then, for a stair of eight metres; this one has ten).
      for (let i = 1; i < eyes.length; i++) expect(Math.abs(eyes[i]! - eyes[i - 1]!), `${kind}, tick ${i}`).toBeLessThan(0.4)
    }
  })

  it("your hand goes in behind the terminal, and E does nothing where it does not go", () => {
    const handOf = (p: Played) => breachView(p.act, []).hands!.reach
    const facing = (q: Played, yaw: number): Played => ({ ...q, act: { ...q.act, breach: { ...q.act.breach, player: { ...q.act.breach.player, yaw } } } })
    // (The guard post's paper has gone down first: both hands were on it.)
    let p = facing(hold(placed(roomed, room.lever.at, true), 1.5), room.lever.facing)
    const away = facing(p, room.lever.facing + Math.PI)
    expect(tick(away, { ...IDLE_INPUT, use: true }).act.breach.rooms!.arm).toBeUndefined()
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
      const breach = { ...many.breach, player: { ...many.breach.player, at: zones[z]!.lever.at, inside: null, underground: zones[z]!.ways[0]!.id }, rooms: { ...night, zones: night.zones.map((x, i) => (signalled.includes(i) ? { ...x, thrownAt: many.breach.tick } : x)) } }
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
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, yaw: lever.facing, underground: level.rooms![z]!.ways[0]!.id }, mapNight: { ...p.act.breach.mapNight!, lockdown: { tick: p.act.breach.tick, at: 'town' as const } } } } }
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
