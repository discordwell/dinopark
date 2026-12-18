import { describe, expect, it } from 'vitest'
import { stakeCorners } from '../../core/frontback/actions.ts'
import { nightAhead } from '../../core/frontback/iceAge.ts'
import { flowAct, flowAt } from '../../core/view/fbFlow.ts'
import { REFERENCE_PARK_NAMES } from '../../core/testing/referenceParks.ts'
import { openTestDoor } from './testDoor.ts'

const door = (address: string) => openTestDoor(new URLSearchParams(address), { night: null, builder: null })

describe('the test door', () => {
  // The coordinator on 80d13720: ?park=compact, one more part staked, no cut. The test page promises the
  // next part is the cut on a park that is not over; on one over at its bell, B is the way.
  it.each(REFERENCE_PARK_NAMES)('opens %s in the builder where the next part staked is the cut, or B is the only way', (name) => {
    const { park } = door(`park=${name}`)
    const f = flowAt(park!.seed, park!.park)
    expect(f.beat.kind).toBe('build')
    const corners = stakeCorners(f.park)
    if (f.park.over) {
      expect(corners).toEqual([])
      return
    }
    expect(corners.length).toBeGreaterThan(0)
    for (const corner of corners) {
      const next = flowAct(f, { type: 'stake', corner })
      expect(next?.beat.kind, `the part at ${corner}`).toBe('end')
      expect(nightAhead(next!.park)).toBe(true)
    }
  })

  it('says what it added to a park for the night, never where (proofj, finding 25)', () => {
    const { park } = door('park=compact')
    let said: string | null = null
    const d = door('park=compact')
    d.cut({ ...park!.park, buildings: park!.park.buildings.filter((b) => b.kind !== 'station') }, park!.seed, false)
    d.arm(() => {}, (line) => (said ??= line), true)
    expect(said).toMatch(/added a station/)
    expect(said).not.toMatch(/\(\d+, \d+\)/)
  })
})
