import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { wayLevelOf } from '../breach/mapNight.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { checkpointsOf, tunnelExit } from './checkpoint.ts'
import { nightOf, parkStateOf } from './night.ts'
import { W, buildingsOf, doorOf, doorSide } from './park.ts'
import { playFollower } from '../testing/fbPlay.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'

describe("the guard post at the control room's tunnel (R179, 08 section 3.1)", () => {
  // The owner: "the exit of that tunnel, it just pops up. You don't control it." The booth the player saw by day is
  // where the map's night begins: the same point as the night's own booth, on each of the test page's parks.
  it("stands by day where the map's night stands its booth, on every test park", () => {
    for (const name of REFERENCE_PARK_NAMES) {
      const { park, seed } = referencePark(name)
      const rooms = buildingsOf(park, 'control')
      const posts = checkpointsOf(park)
      expect(posts.map((p) => p.room)).toEqual(rooms.map((r) => r.id))
      const { act } = nightOf(park, seed as Seed)
      const night = wayLevelOf(act).checkpoint
      expect(posts[0]!.at.x).toBeCloseTo(night.desk.x, 6)
      expect(posts[0]!.at.z).toBeCloseTo(night.desk.z, 6)
      expect(posts[0]!.outward).toBeCloseTo(night.facing, 6)
      // The tunnel's exit is the night's opening door.
      expect(tunnelExit(rooms[0]!).door).toEqual(act.level.opening.door)
    }
  })

  // The coordinator's 01:54Z: the night's opening door is the room's own door under the map's night; the conversion
  // carries it so the map's night can read it (on the follower's seed 1 the level's own rule picks a side door).
  it("carries the room's own door to the night, on the edge where the post stands", () => {
    const parks = [...REFERENCE_PARK_NAMES.map((n) => referencePark(n).park), playFollower(1, (f) => f.beat.kind === 'end').park]
    for (const park of parks) {
      const room = buildingsOf(park, 'control')[0]!
      const state = parkStateOf(park)
      expect(state.bunker).toBe(doorSide(room))
      expect(state.bunkerDoor).toBe(doorOf(room))
      const exit = tunnelExit(room)
      const m = CELL_WORLD_METRES
      const mid = (c: number) => ({ x: ((c % W) + 0.5) * m, z: (Math.floor(c / W) + 0.5) * m })
      const a = mid(state.bunker!), b = mid(state.bunkerDoor!)
      expect(exit.door.x).toBeCloseTo((a.x + b.x) / 2, 9)
      expect(exit.door.z).toBeCloseTo((a.z + b.z) / 2, 9)
    }
    const bare = parks[0]!
    expect(parkStateOf({ ...bare, buildings: bare.buildings.filter((b) => b.kind !== 'control') }).bunkerDoor).toBeUndefined()
  })

  it('comes with each control room and with nothing else, and moves with its room', () => {
    const { park } = referencePark('compact')
    const room = buildingsOf(park, 'control')[0]!
    expect(checkpointsOf({ ...park, buildings: park.buildings.filter((b) => b.kind !== 'control') })).toEqual([])
    const turned = checkpointsOf({ ...park, buildings: park.buildings.map((b) => (b.id === room.id ? { ...b, turn: room.turn === 'south' ? 'north' : 'south' } : b)) })
    expect(turned).toHaveLength(1)
    expect(turned[0]!.at).not.toEqual(checkpointsOf(park)[0]!.at)
  })
})
