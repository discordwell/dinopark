import { describe, expect, it } from 'vitest'
import type { JobsView } from '../../contract/view.ts'
import { SOCKETS, SOCKET_FLY, SOCKET_PAIR } from '../../core/data/look.ts'
import { createPairing, createSockets, doorPicture, lampMiddle } from './sockets.ts'
import { flySvg } from './hud.ts'
import { JOB_LAMP_INK } from '../../assets/looks/brochure/wayout.ts'

// The kit's sign (art/wayout): a lamp's bezel is amber once lit, teal until then (look round twenty-four, R157 (1)); the one just lit sits on white.
const lit = (svg: string) => svg.split('fill="#ffe496"').length - 1
const empty = (svg: string) => svg.split(`fill="${JOB_LAMP_INK.todo.bezel}"`).length - 1
const freshMark = '#ffffff'
const edgeLit = (svg: string) => svg.includes('stroke="#ffe496"')
const jobs = (done: readonly boolean[], sockets = done.length): JobsView => ({ sockets, jobs: done.map((d, i) => ({ shape: i % 2 ? 'lab' : 'triceratops', done: d })) })

describe('the shelter door\'s sockets (05 section 2)', () => {
  it('draws K lamps, a job pulled lighting the next, no words', () => {
    const door = doorPicture(5, 2)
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
    expect(lit(sockets.frame(jobs([false, false, true]), 0.1)!.svg)).toBe(0)
    // Look round twenty-two: it fills as the shape lands (SOCKET_FLY).
    const one = sockets.frame(jobs([false, false, true]), SOCKET_FLY.seconds)!
    expect(lit(one.svg)).toBe(1)
    expect(one.svg).toContain(freshMark)
    expect(sockets.frame(jobs([false, false, true]), 3)!.svg).not.toContain(freshMark)
    sockets.frame(jobs([true, false, true]), 0.1)
    const two = sockets.frame(jobs([true, false, true]), SOCKET_FLY.seconds)!
    expect(lit(two.svg)).toBe(2)
    // A night begun again empties them; the door stays, its sockets empty.
    expect(lit(sockets.frame(jobs([false, false, false]), 0.1)!.svg)).toBe(0)
  })

  // Look round twenty-one, stranger P (notes/play/breach-p): "the H" and the panel that "appears only after the first job"
  // were never learned in two nights. The door is in the corner from the night's door, its sockets empty, and no letter.
  it('stands from the door with its sockets empty and no H', () => {
    const door = createSockets(3).frame(jobs([false, false, false, false], 3), 0.1)!
    expect(empty(door.svg)).toBe(3)
    expect(door.svg).not.toMatch(/<text/)
  })

  it('a door first seen mid-night marks no socket as just filled', () => {
    expect(createSockets(3).frame(jobs([true, false, true]), 0.1)!.svg).not.toContain(freshMark)
  })

  it('shows more ink than sockets as K sockets only', () => {
    const sockets = createSockets(3)
    const door = sockets.frame(jobs([true, true, true, true, false, false, false], 5), 0.1)!
    expect(lit(door.svg) + empty(door.svg)).toBe(5)
  })

  // Look round twenty-two (art/wayout): the siren picture is gone; the sign's edge lights amber with its last lamp.
  it('lights the sign\'s edge as the last lamp lands, dark before, out when the night begins again', () => {
    const sockets = createSockets(3)
    expect(edgeLit(sockets.frame(jobs([true, false]), 0.1)!.svg)).toBe(false)
    expect(edgeLit(sockets.frame(jobs([true, true]), 0.1)!.svg)).toBe(false)
    expect(edgeLit(sockets.frame(jobs([true, true]), SOCKET_FLY.seconds)!.svg)).toBe(true)
    expect(edgeLit(sockets.frame(jobs([true, false]), 0.1)!.svg)).toBe(false)
  })

  it('a sign first seen with every lamp lit has its edge lit', () => {
    expect(edgeLit(createSockets(3).frame(jobs([true, true]), 0.1)!.svg)).toBe(true)
  })

  // Look round seventeen (05 rule 7, K of M; stranger K's first change: "When the player lights the first relay, they
  // see the H gate's lamp board with that lamp turning white, so they know in minute one what the six are for").
  // Look round twenty (stranger O: "the two grey squares under the H card" never changed and nothing said what they were).
  it('draws only the K sockets the door needs, no grey slot for the jobs it does not', () => {
    const door = createSockets(3).frame(jobs([true, false, false, false, false, false], 4), 0.1)!
    expect(lit(door.svg)).toBe(1)
    expect(empty(door.svg)).toBe(3)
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
    expect(sockets.frame(jobs([true, false, false, false, false, false], 4), 0.1)!.big).toBe(true)
    const door = sockets.frame(jobs([true, false, false, false, false, false], 4), SOCKET_FLY.seconds)!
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

// Look round twenty-two (R152; local-5: "I still did not know what 'H' meant or what happens when the four squares are
// full."): the first time the map is up, its K jobs and the door's K sockets are shown to be the same things.
describe('the jobs and the sockets paired', () => {
  it('pulses each socket with one job on the map in turn, once, the first time the map is up with nothing done', () => {
    const pairing = createPairing()
    const four = jobs([false, false, false, false, false], 4)
    expect(pairing(null, four)).toBeNull()
    expect(pairing(SOCKET_PAIR.from - 0.1, four)).toBeNull()
    const beats = [0, 1, 2, 3].map((i) => pairing(SOCKET_PAIR.from + (i + 0.5) * SOCKET_PAIR.step, four))
    expect(beats.map((b) => [b?.socket, b?.board])).toEqual([[0, 1], [1, 2], [2, 3], [3, 4]])
    expect(pairing(SOCKET_PAIR.from + 4.1 * SOCKET_PAIR.step, four)).toBeNull()
    // Once: the map raised again shows nothing more.
    expect(pairing(SOCKET_PAIR.from + 0.5 * SOCKET_PAIR.step, four)).toBeNull()
  })
  it('does not play once a socket is filled', () => {
    expect(createPairing()(SOCKET_PAIR.from + 0.5 * SOCKET_PAIR.step, jobs([true, false, false], 3))).toBeNull()
  })
  it('rings the paired unlit lamp on the sign', () => {
    const plain = doorPicture(4, 0)
    const paired = doorPicture(4, 0, null, 2)
    expect(empty(paired.svg)).toBe(empty(plain.svg))
    const ring = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"[^>]*stroke="([^"]+)"/.exec(paired.svg.slice(plain.svg.length - 6))!
    expect(ring[4]).toBe(SOCKETS.fresh)
    const m = lampMiddle(2)
    expect(Number(ring[1]) + Number(ring[3]) / 2).toBeCloseTo(m.x)
    expect(Number(ring[2]) + Number(ring[3]) / 2).toBeCloseTo(m.y)
    expect(plain.svg).not.toContain(`stroke="${SOCKETS.fresh}"`)
  })
})

// Look round twenty-two (R152: "a job done is seen to fill a socket"): the job's shape flies from the frame's middle to
// its socket and fills it as it lands.
describe('a job done flying to its socket', () => {
  it('keeps the lamp unlit while it is on its way, then lights it', () => {
    const sockets = createSockets(3)
    sockets.frame(jobs([false, false, false]), 0.1)
    const leaving = sockets.frame(jobs([true, false, false]), 0.01)!
    expect(leaving.flying).toMatchObject(lampMiddle(0))
    expect(lit(leaving.svg)).toBe(0)
    const half = sockets.frame(jobs([true, false, false]), SOCKET_FLY.seconds / 2)!
    expect(half.flying!.k).toBeGreaterThan(leaving.flying!.k)
    const landed = sockets.frame(jobs([true, false, false]), SOCKET_FLY.seconds)!
    expect(landed.flying).toBeUndefined()
    expect(lit(landed.svg)).toBe(1)
  })
  it('leaves from the frame\'s middle and lands on its lamp in the corner', () => {
    const at = (svg: string) => [Number(/left:(-?\d+)px/.exec(svg)![1]), Number(/top:(-?\d+)px/.exec(svg)![1])]
    const door = doorPicture(4, 0)
    const m = lampMiddle(1)
    expect(at(flySvg({ k: 0, ...m }, door.width, 8, 4, 1280, 720))).toEqual([640, 360])
    expect(at(flySvg({ k: 1, ...m }, door.width, 8, 4, 1280, 720))).toEqual([Math.round(1280 - 16 - door.width * 8 + m.x * 8), Math.round(16 + m.y * 8)])
  })

  // Look round twenty-three (the coordinator: "the job's lamp fills as E is held"): the next lamp fills from its foot.
  it('fills the next lamp from its foot as the job is pulled, and not before or once the sign is full', () => {
    const half = createSockets(3).frame(jobs([true, false, false, false]), 0.1, false, null, 0.5)!.svg
    const crop = half.match(/<svg x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/)
    expect(crop).not.toBeNull()
    const [x, y, , h] = crop!.slice(1).map(Number) as [number, number, number, number]
    expect(x).toBe(SOCKETS.lamp.x + SOCKETS.lamp.step)
    expect(h).toBeCloseTo(SOCKETS.lamp.size / 2)
    expect(y + h).toBeCloseTo(SOCKETS.lamp.y + SOCKETS.lamp.size)
    expect(createSockets(3).frame(jobs([true, false, false, false]), 0.1, false, null, null)!.svg).not.toMatch(/<svg x=/)
    expect(doorPicture(4, 4, null, null, 0.5).svg).not.toMatch(/<svg x=/)
  })
})
