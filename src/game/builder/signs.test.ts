import { describe, expect, it } from 'vitest'
import type { Rect } from './boxPlace.ts'
import { setApart, type Wanted } from './signs.ts'

const ROOM: Rect = { left: 6, top: 6, right: 1274, bottom: 714 }, box = (x: number, y: number, w: number, h: number): Rect => ({ left: x, top: y, right: x + w, bottom: y + h })
const lies = (s: Wanted, p: { readonly x: number; readonly y: number }): Rect => box(p.x, p.y, s.w, s.h)
const over = (a: Rect, b: Rect): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

describe('the signs over the ground', () => {
  it('leaves one alone that lies free', () => {
    expect(setApart([{ x: 300, y: 200, w: 100, h: 24 }], [], ROOM)).toEqual([{ x: 300, y: 200 }])
  })
  it('puts the box that asks about a track beside the whole of the track', () => {
    const track = Array.from({ length: 12 }, (_, i) => box(300 + 22 * i, 200 + 9 * i, 26, 40)), ask: Wanted = { x: 380, y: 210, w: 340, h: 76, about: track }
    const [at] = setApart([ask], [], ROOM)
    expect(track.some((t) => over(t, lies(ask, at!)))).toBe(false)
  })
  it('lets no two of a crowd lie on each other, nor on a panel, and all in the window', () => {
    const panels = [box(0, 676, 1280, 44), box(0, 564, 720, 112)], crowd: Wanted[] = Array.from({ length: 26 }, (_, i) => ({ x: 40 + ((i * 137) % 900), y: 380 + ((i * 53) % 260), w: 80 + ((i * 29) % 120), h: 24 }))
    const at = crowd.map((s, i) => lies(s, setApart(crowd, panels, ROOM)[i]!))
    for (const [i, a] of at.entries()) {
      expect(panels.some((p) => over(a, p))).toBe(false)
      expect(at.some((b, k) => k !== i && over(a, b))).toBe(false)
      expect(a.left >= ROOM.left && a.right <= ROOM.right && a.top >= ROOM.top && a.bottom <= ROOM.bottom).toBe(true)
    }
  })
  // The coordinator, 2026-12-29: "Safari" and "Resort 2" at arches side by side, with large words in a small window.
  it('sets the names at arches side by side clear of each other and of what waits there', () => {
    const names: Wanted[] = [[300, 200, 110, 40], [360, 210, 130, 40], [340, 236, 90, 40], [700, 200, 90, 40]].map(([x, y, w, h]) => ({ x: x!, y: y!, w: w!, h: h! })), stands = [box(280, 250, 160, 30)]
    const at = setApart(names, stands, ROOM), all = [...at.map((p, i) => lies(names[i]!, p!)), ...stands]
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(over(a, b)).toBe(false)
    expect(at.at(-1)).toEqual({ x: 700, y: 200 })
  })
  it('keeps the side it went to while the ground moves under it', () => {
    const sign: Wanted = { x: 400, y: 300, w: 120, h: 24 }, name = box(440, 290, 90, 30), [first] = setApart([sign], [name], ROOM), by = { x: first!.x - sign.x, y: first!.y - sign.y }
    // The other sides are nearer now, and it stays all the same.
    const moved = { ...sign, x: 418 }, [then] = setApart([moved], [box(458 + 14, 290, 90, 30)], ROOM, [by])
    expect({ x: then!.x - moved.x, y: then!.y - moved.y }).toEqual(by)
  })
  it('rather goes a little aside than onto an animal, and onto it where all else is taken', () => {
    const sign: Wanted = { x: 400, y: 300, w: 120, h: 24 }, animal = box(420, 280, 90, 60)
    const [at] = setApart([sign], [], ROOM, [], [animal])
    expect(over(lies(sign, at!), animal)).toBe(false)
    expect(setApart([sign], [], { left: 390, top: 290, right: 530, bottom: 330 }, [], [animal])).toEqual([{ x: 400, y: 300 }])
  })
  it('sees what stands at the edge it is brought in to, however far off it began', () => {
    const [at] = setApart([{ x: -400, y: 300, w: 120, h: 24, within: 500 }], [box(0, 290, 150, 60)], ROOM, [], [box(600, 300, 40, 40)])
    expect(at === null || !over(lies({ x: 0, y: 0, w: 120, h: 24 }, at!), box(0, 290, 150, 60))).toBe(true)
  })
  it('shows none that has no room near what it marks', () => {
    expect(setApart([{ x: 100, y: 100, w: 60, h: 20, within: 40 }], [box(0, 0, 400, 400)], ROOM)).toEqual([null])
  })
})
