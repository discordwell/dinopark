import { describe, expect, it } from 'vitest'
import type { JobsView } from '../../contract/view.ts'
import { SOCKETS } from '../../core/data/look.ts'
import { beaconAt, createSockets, doorPicture } from './sockets.ts'

const lit = (svg: string) => svg.split(`fill="${SOCKETS.lit}"`).length - 1
const empty = (svg: string) => svg.split(`fill="${SOCKETS.empty}"`).length - 1
const jobs = (done: readonly boolean[], sockets = done.length): JobsView => ({ sockets, jobs: done.map((d, i) => ({ shape: i % 2 ? 'lab' : 'triceratops', done: d })) })

describe('the shelter door\'s sockets (05 section 2)', () => {
  it('draws K sockets, a job pulled filling the next with its shape, no words', () => {
    const door = doorPicture(5, ['lab', 'triceratops'])
    expect(lit(door.svg)).toBe(2)
    expect(empty(door.svg)).toBe(3)
    expect(door.svg).not.toMatch(/<text/)
  })

  it('fills in the order the jobs are pulled, the one just filled outlined for a while', () => {
    const sockets = createSockets(3)
    expect(sockets.frame(undefined, 0.1)).toBeNull()
    const none = sockets.frame(jobs([false, false, false]), 0.1)!
    expect([lit(none.svg), empty(none.svg)]).toEqual([0, 3])
    expect(none.big).toBeUndefined()
    const one = sockets.frame(jobs([false, false, true]), 0.1)!
    expect(lit(one.svg)).toBe(1)
    expect(one.svg).toContain('#ff1506')
    expect(sockets.frame(jobs([false, false, true]), 3)!.svg).not.toContain('#ff1506')
    const two = sockets.frame(jobs([true, false, true]), 0.1)!
    expect(lit(two.svg)).toBe(2)
    // A night begun again empties them; the door stays, its sockets empty.
    expect(lit(sockets.frame(jobs([false, false, false]), 0.1)!.svg)).toBe(0)
  })

  // Look round twenty-one, stranger P (docs/play/breach-p): "the H" and the panel that "appears only after the first job"
  // were never learned in two nights. The door is in the corner from the night's door, its sockets empty, and no letter.
  it('stands from the door with its sockets empty and no H', () => {
    const door = createSockets(3).frame(jobs([false, false, false, false], 3), 0.1)!
    expect(empty(door.svg)).toBe(3)
    expect(door.svg).not.toContain(`fill="${SOCKETS.h}"`)
  })

  it('a door first seen mid-night marks no socket as just filled', () => {
    expect(createSockets(3).frame(jobs([true, false, true]), 0.1)!.svg).not.toContain('#ff1506')
  })

  it('shows more ink than sockets as K sockets only', () => {
    const sockets = createSockets(3)
    const door = sockets.frame(jobs([true, true, true, true, false, false, false], 5), 0.1)!
    expect(lit(door.svg) + empty(door.svg)).toBe(5)
  })

  it('the last socket sounds the siren: the beacon flashes, then stays lit; dark before', () => {
    const siren = (svg: string) => svg.includes(`fill="${SOCKETS.siren}"`)
    const sockets = createSockets(3)
    expect(siren(sockets.frame(jobs([true, false]), 0.1)!.svg)).toBe(false)
    expect(siren(sockets.frame(jobs([true, true]), 0.1)!.svg)).toBe(true)
    expect(siren(sockets.frame(jobs([true, true]), SOCKETS.blinkSeconds)!.svg)).toBe(false)
    expect(siren(sockets.frame(jobs([true, true]), SOCKETS.sirenSeconds)!.svg)).toBe(true)
    expect(siren(sockets.frame(jobs([true, true]), SOCKETS.blinkSeconds)!.svg)).toBe(true)
    // A night begun again puts it out.
    expect(siren(sockets.frame(jobs([true, false]), 0.1)!.svg)).toBe(false)
    expect(beaconAt(Infinity)).toBe('lit')
  })

  it('a door first seen with every socket filled shows the siren lit, not flashing', () => {
    const sockets = createSockets(3)
    expect(sockets.frame(jobs([true, true]), 0.1)!.svg).toContain(`fill="${SOCKETS.siren}"`)
    expect(sockets.frame(jobs([true, true]), SOCKETS.blinkSeconds)!.svg).toContain(`fill="${SOCKETS.siren}"`)
  })

  // Look round seventeen (05 rule 7, K of M; stranger K's first change: "When the player lights the first relay, they
  // see the H gate's lamp board with that lamp turning white, so they know in minute one what the six are for").
  // Look round twenty (stranger O: "the two grey squares under the H card" never changed and nothing said what they were).
  it('draws only the K sockets the door needs, no grey slot for the jobs it does not', () => {
    const spare = (svg: string) => svg.split(`fill="${SOCKETS.spare}"`).length - 1
    const door = createSockets(3).frame(jobs([true, false, false, false, false, false], 4), 0.1)!
    expect(lit(door.svg)).toBe(1)
    expect(empty(door.svg)).toBe(3)
    expect(spare(door.svg)).toBe(0)
  })

  // Look round twenty (stranger O read "the night begins again" as the work lost, though the pulls are kept).
  it('shows large with the sockets it keeps when the night begins again', () => {
    const sockets = createSockets(3)
    sockets.frame(jobs([true, false, false, false], 4), 0.1)
    expect(sockets.frame(jobs([true, false, false, false], 4), 10)!.big).toBeUndefined()
    const kept = sockets.frame(jobs([true, false, false, false], 4), 0.1, true)!
    expect(kept.big).toBe(true)
    expect(lit(kept.svg)).toBe(1)
    expect(sockets.frame(jobs([true, false, false, false], 4), 3.5)!.big).toBeUndefined()
  })

  // Round nineteen (stranger M: "Nothing says what the H panel is until a square lights"): the first job fills its socket
  // with the door large. Look round twenty-one: the door stands empty at its size before that.
  it('shows the door large as the first job fills a socket', () => {
    const sockets = createSockets(3)
    expect(sockets.frame(jobs([false, false, false, false, false, false], 4), 0.1)!.big).toBeUndefined()
    expect(sockets.frame(jobs([false, false, false, false, false, false], 4), 30)!.big).toBeUndefined()
    const door = sockets.frame(jobs([true, false, false, false, false, false], 4), 0.1)!
    expect(door.big).toBe(true)
    expect(lit(door.svg)).toBe(1)
  })

  it('shows the door large while a socket has just filled, and at its size before and after', () => {
    const sockets = createSockets(3)
    expect(sockets.frame(jobs([false, false, false], 2), 0.1)!.big).toBeUndefined()
    expect(sockets.frame(jobs([true, false, false], 2), 0.1)!.big).toBe(true)
    expect(sockets.frame(jobs([true, false, false], 2), 1)!.big).toBe(true)
    expect(sockets.frame(jobs([true, false, false], 2), 2.5)!.big).toBeUndefined()
    // A door first seen mid-night is not large.
    expect(createSockets(3).frame(jobs([true, true, false], 2), 0.1)!.big).toBeUndefined()
  })
})
