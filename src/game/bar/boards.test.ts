import { describe, expect, it } from 'vitest'
import { gateSigns } from '../../core/frontback/view.ts'
import { playRunning } from '../../core/running/play.ts'
import { isQuiet, quietPens, wanting } from './boards.ts'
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
