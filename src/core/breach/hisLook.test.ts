/** His hand goes to what he looks at and wants before anything else near it (the four nights of 2027-01-02). Each on the first island that has what it is about. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { KNOCKER } from '../data/unasked.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { onJeep } from '../journey/jeep.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight } from '../testing/oneNight.ts'
import { goes, on, put, zoneWith } from '../testing/zonesLaid.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { chestOf, chestUses } from './keeperChest.ts'
import { pipeIn } from './knocker.ts'
import { looseNow } from './looseRounds.ts'
import { rackPoint } from './power.ts'
import { clearBelow } from './roomPlace.ts'
import { usableOf } from './usable.ts'

/** He alone in a zone's hall for so long that he has heard the knocks, whole and with no dressing, at a place of its floor with his face to another. */
function inHall(act: BreachAct, zone: number, at: Vec2, to: Vec2): BreachAct {
  const way = act.level.rooms![zone]!.ways[0]!.id as PenId, { breach: b } = put(act, { ...at, y: 0 }, to), { feet: _f, ...you } = b.player, tick = tickOf(9000)
  return { ...act, breach: { ...b, tick, hurt: undefined, player: { ...you, underground: way }, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z, i) => (i === zone ? { ...z, enteredAt: tickOf(tick - 30 * TICK_HZ) } : z)) } } as BreachAct['breach'] }
}

describe('his hand', () => {
  it('goes to the keepers’ cupboard he stands at, and not past it to a pipe more than an arm away; to that where he looks at it', () => {
    /** Where he is at a drawer that is shut, the pipe of the hall beyond it: as far off as his hand came to it, and no farther aside. */
    const { act, it: { zone, at, use, pipe } } = zoneWith(6, (a) => {
      for (const [zone, room] of (a.level.rooms ?? []).entries()) {
        const chest = chestOf(room)
        if (chest === undefined || a.level.hallPipe?.zone !== zone) continue
        const night = inHall(a, zone, chest.at, chest.at), pipe = pipeIn(a.level, night.breach)!.at
        for (const use of chestUses(a.level, night.breach, zone)) for (let k = 0; k < 48; k++) for (const r of [0.9, 1.2]) {
          const d = { x: Math.cos((k * Math.PI) / 24), z: Math.sin((k * Math.PI) / 24) }, at = add(use.at, scale(d, r)), far = distance(at, pipe), aside = Math.abs(Math.atan2(d.x * (pipe.z - at.z) - d.z * (pipe.x - at.x), -d.x * (pipe.x - at.x) - d.z * (pipe.z - at.z)))
          if (d.x * chest.front.x + d.z * chest.front.z > 0.3 && far > KNOCKER.reach + 0.3 && far < KNOCKER.looks - 0.1 && aside < 0.4 && clearBelow(room, at)) return { zone, at, use: use.at, pipe }
        }
      }
      return null
    })
    for (const to of [use, { x: (use.x + pipe.x) / 2, z: (use.z + pipe.z) / 2 }]) expect(usableOf(act.level, inHall(act, zone, at, to).breach)?.kind).toBe('chest')
    // All three open and empty, looking down at it, E is for nothing three metres off; looking up at the pipe it is for that.
    const empty = (to: Vec2, pitch: number): string | undefined => { const n = inHall(act, zone, at, to), b = n.breach; return usableOf(act.level, { ...b, hands: { ...b.hands!, taken: looseNow(act.level, b).map((r) => r.id) }, player: { ...b.player, pitch }, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z, i) => (i === zone ? { ...z, opened: [0, 1, 2].map((which) => ({ which, at: b.tick })) } : z)) } })?.kind }
    expect(empty(use, -0.6)).not.toBe('pipe')
    expect(empty(pipe, -0.1)).toBe('pipe')
  }, 120_000)

  it('comes to cartridges at his feet, whichever way he stands, in a hall as in the open', () => {
    const { act, it: r } = zoneWith(6, (a) => a.level.loose?.find((x) => x.zone !== undefined && x.what === 'rounds') ?? null), { level } = act
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, at = add(r.at, { x: 0.2 * Math.cos(a), z: 0.2 * Math.sin(a) }), night = inHall(act, r.zone!, at, add(at, { x: 1, z: 0 })), u = usableOf(level, night.breach)
      if (clearBelow(level.rooms![r.zone!]!, at)) expect(u?.kind === 'rounds' && u.rounds.id, `turned ${k * 45} degrees from them`).toBe(r.id)
    }
  }, 120_000)

  const road = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact'))

  it('takes him into a jeep from anywhere beside it that he looks at it from, its open door above all', () => {
    // It has what it wanted.
    const jeep = { ...road.breach.jeeps![0]!, has: true as const }, night: BreachAct = { ...road, breach: { ...road.breach, jeeps: [jeep] } }, { half } = JEEP
    for (const right of [-1, 1]) for (const ahead of [-1.5, -1.15, 0, 1.2]) for (const look of [{ ahead: 0.58, right: -1.2 }, { ahead: half.long, right: right * half.wide }, { ahead, right: 0 }]) {
      // The open door is on the driver's side.
      if (look.right === -1.2 && right > 0) continue
      const from = onJeep(jeep, { ahead, right: right * (half.wide + 0.42) }), u = usableOf(road.level, put(night, on(road.level, from), onJeep(jeep, look)).breach)
      expect(u?.kind === 'jeep' && u.use.does, `${ahead} m ahead of its middle, on the ${right < 0 ? 'left' : 'right'}, looking at ${look.ahead},${look.right}`).toBe('in')
    }
    // Turned from it he is not taken in.
    expect(usableOf(road.level, put(night, on(road.level, onJeep(jeep, { ahead: 0, right: -half.wide - 0.42 })), onJeep(jeep, { ahead: 0, right: -9 })).breach)?.kind).not.toBe('jeep')
  })

  it('has a round out of a hut’s crate lie in his palm, though it goes into the rifle on his back', () => {
    const { level } = road, station = level.stations.find((s) => (road.breach.racksLeft.find((r) => r.station === s.cell)?.rounds ?? 1) > 0)!.cell, p = rackPoint(level, station)
    for (let k = 0; k < 16; k++) {
      const at = add(p, { x: 1.3 * Math.cos((k * Math.PI) / 8), z: 1.3 * Math.sin((k * Math.PI) / 8) }), b = put(road, { ...at, y: groundAt(level, at) }, p).breach, night: BreachAct = { ...road, breach: { ...b, mapNight: { ...b.mapNight!, gun: 'pistol', holstered: { gun: 'rifle', rounds: 1 } }, rounds: 3, hands: { ...b.hands!, took: undefined } } as BreachAct['breach'] }
      if (usableOf(level, night.breach)?.kind !== 'rack') continue
      const { hands, mapNight } = goes(night, 0.1, { use: true }).breach
      expect(mapNight!.holstered!.rounds).toBeGreaterThan(1)
      expect(hands!.took).toMatchObject({ what: 'rounds', rounds: mapNight!.holstered!.rounds - 1 })
      return
    }
    throw new Error('he came to no crate')
  })
})
