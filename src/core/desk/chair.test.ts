/** The chair's move (09 section 7.4) as one clock: its ends, its middle, and the way back mirrored. */
import { describe, expect, it } from 'vitest'
import { CHAIR } from '../data/chair.ts'
import { chairFrame } from './chair.ts'

describe('the chair\'s move', () => {
  it('starts on the builder in focus and ends on the response screen in focus, full size', () => {
    const a = chairFrame(0, 'there')
    expect(a).toMatchObject({ blurPx: 0, room: 0, picture: 'builder', done: false })
    expect(a.builder).toEqual({ x: 0, scale: 1, glow: 0, picture: 1 })
    const z = chairFrame(CHAIR.pushEnd, 'there')
    expect(z).toMatchObject({ blurPx: 0, room: 0, picture: 'response', done: true })
    expect(z.response).toEqual({ x: 0, scale: 1, glow: 0, picture: 1 })
  })

  it('crosses a dark room out of focus with two glows and no picture', () => {
    const mid = chairFrame((CHAIR.shrinkEnd + CHAIR.slideEnd) / 2 + CHAIR.pictureFade / 2, 'there')
    expect(mid.builder.picture).toBe(0)
    expect(mid.response.picture).toBe(0)
    expect(mid.builder.glow).toBe(1)
    expect(mid.response.glow).toBe(1)
    expect(mid.room).toBe(CHAIR.room)
    expect(mid.blurPx).toBe(CHAIR.fuzzPx)
  })

  it('slides right only: the monitors move left across the window, never back', () => {
    let last = Infinity
    for (let t = 0; t <= CHAIR.pushEnd; t += 0.05) {
      const x = chairFrame(t, 'there').response.x
      expect(x).toBeLessThanOrEqual(last + 1e-12)
      last = x
    }
  })

  it('goes back mirrored', () => {
    for (let t = 0; t <= CHAIR.pushEnd; t += 0.1) {
      const back = chairFrame(t, 'back')
      const there = chairFrame(CHAIR.pushEnd - t, 'there')
      expect({ ...back, done: false }).toEqual({ ...there, done: false })
    }
    expect(chairFrame(CHAIR.pushEnd, 'back').builder).toEqual({ x: 0, scale: 1, glow: 0, picture: 1 })
  })
})
