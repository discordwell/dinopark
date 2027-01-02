import { describe, expect, it } from 'vitest'
import { gateSigns } from '../../core/frontback/view.ts'
import { playRunning } from '../../core/running/play.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { createQuiet, isQuiet, quietPens, wanting } from './boards.ts'
import { NEAR_HALF } from './seam.ts'

const { park } = playRunning(101, 'follower', { days: 9 }).run, FAR = NEAR_HALF + 60

describe('the boards over the pens', () => {
  it('has pens to speak of', () => { expect(park.pens.length).toBeGreaterThan(2) })

  it('hang all of them near by', () => {
    expect(quietPens(park, NEAR_HALF, [])).toEqual([])
  })

  it('from far hang only where something is missing, where he points, and where a window is open', () => {
    const needs = new Set(gateSigns(park).filter((s) => s.lack).map((s) => s.pen)), calm = park.pens.filter((p) => !needs.has(p.id))
    expect(quietPens(park, FAR, []).map((p) => p.id)).toEqual(calm.map((p) => p.id))
    if (calm[0]) expect(quietPens(park, FAR, [calm[0].id, null, undefined]).map((p) => p.id)).toEqual(calm.slice(1).map((p) => p.id))
  })

  it('never leaves out a pen whose fence is down', () => {
    const [first] = park.pens, down = { ...park, broken: [first!.id] }
    expect(wanting(down).has(first!.id)).toBe(true)
    expect(quietPens(down, FAR, []).some((p) => p.id === first!.id)).toBe(false)
  })

  it('knows a board by its place', () => {
    expect(isQuiet([{ x: 10, z: 20 }], { x: 10.2, z: 19.8 })).toBe(true)
    expect(isQuiet([{ x: 10, z: 20 }], { x: 12, z: 20 })).toBe(false)
  })
})

// "Ruby" stood over her pen while the pointer was in it, and was gone as it came to the board: between the fence and the board lay ground that is no pen's (tools/areas/asRead.ts on zoo 4, 2027-01-02).
it('a name that came for a pen stays while the pointer goes from there to it, and goes when it goes elsewhere', () => {
  const { park: calm, pen } = firstWith(101, (seed) => { const { run } = playRunning(seed, 'follower', { days: 9 }), its = quietPens(run.park, FAR, [])[0]; return its ? { park: run.park, pen: its.id } : null }, 24, 'a pen that wants nothing')
  const IN = { x: 600, y: 400 }, BOX = { left: 560, top: 300, right: 660, bottom: 322 }
  /** Whether it is drawn at each of these places; in its pen up to twenty dots from its middle. */
  const along = (way: readonly { x: number; y: number }[]): boolean[] => { const quiet = createQuiet(); return way.map((pointer, i) => !quiet(calm, FAR, { piece: null, over: [Math.abs(pointer.y - IN.y) < 20 && Math.abs(pointer.x - IN.x) < 60 ? pen : null], open: null, before: () => null, pointer, now: i / 60, box: (id) => (id === pen ? BOX : null) }).some((p) => p.id === pen)) }
  const line = (a: typeof IN, b: typeof IN, n = 20): (typeof IN)[] => Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n }))
  for (const to of [{ x: 610, y: 311 }, { x: 570, y: 305 }, { x: 655, y: 318 }]) expect(along([IN, IN, ...line(IN, to)])).not.toContain(false)
  const away = along([IN, IN, ...line(IN, { x: 900, y: 420 })])
  expect([away[0], away.at(-1)]).toEqual([true, false])
  // And slowly: a dot in each picture.
  expect(along([IN, ...line(IN, { x: 610, y: 311 }, 90)])).not.toContain(false)
})
