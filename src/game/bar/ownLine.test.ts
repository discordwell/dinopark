/**
 * The owner's lines are there to be read. On the live page of 2026-12-28 the first of them flickered under the game's name, went by itself after three and a half seconds, and never came at all for whoever pressed
 * while the name stood, which is what everybody does.
 */
import { describe, expect, it } from 'vitest'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import { NAME_STANDS } from '../front/title.ts'
import { OWN_LINE, createOwnLine, staysFor } from './ownLine.ts'

const FRAME = 1 / 60
/** The seconds in which the line is seen, on a page where the name goes at the first of these presses or after it has stood. */
function seen(text: string, presses: readonly number[], waits: boolean, until = 120): { from: number; till: number } | null {
  const line = createOwnLine(), left = [...presses], nameGoes = Math.min(presses[0] ?? Infinity, NAME_STANDS)
  let from: number | null = null, closed = false
  for (let t = 0; t < until; t += FRAME) {
    // As on the page: it is told anew whenever anything beside it changes.
    if (!closed) line.tell({ text, waits, close: () => { closed = true } })
    const clear = t > nameGoes
    // The press that takes the name away is heard before the name is gone.
    if (left.length && t >= left[0]!) { left.shift(); if (clear) line.press() }
    line.frame(FRAME, clear)
    if (line.text() !== null && clear) from ??= t
    if (closed) return { from: from ?? t, till: t }
  }
  return from === null ? null : { from, till: Infinity }
}

describe('the owner’s first line', () => {
  const { clone } = OWNER_LINES
  it('stands as soon as the name is gone, and till he presses, however long that is', () => {
    expect(seen(clone, [], true)).toEqual({ from: expect.closeTo(NAME_STANDS, 1), till: Infinity })
    expect(seen(clone, [60], true)).toEqual({ from: expect.closeTo(NAME_STANDS, 1), till: expect.closeTo(60, 1) })
  })
  it('is there for whoever presses while the name stands, at any moment of it', () => {
    for (const at of [0.2, 1, 2.5, 3.9]) expect(seen(clone, [at], true), `a press at ${at} s`).toEqual({ from: expect.closeTo(at, 1), till: Infinity })
  })
  it('is not taken away by a press that comes just as it does: a double click on the name, or one meant for it', () => {
    expect(seen(clone, [2, 2.2], true)!.till).toBe(Infinity)
    expect(seen(clone, [NAME_STANDS + 0.3], true)!.till).toBe(Infinity)
    expect(seen(clone, [2, 2 + OWN_LINE.press + 0.1], true)!.till).toBeCloseTo(3.1, 1)
  })
})

it('gives the others the time one needs to read them, and four seconds at the least, or till he presses', () => {
  expect(staysFor(OWNER_LINES.underwhelmed, false)).toBe(OWN_LINE.least)
  for (const text of [OWNER_LINES.expect, OWNER_LINES.tower]) {
    const words = text.split(/\s+/).length
    expect(words / staysFor(text, false)).toBeLessThanOrEqual(OWN_LINE.words)
    const alone = seen(text, [0], false)!, pressed = seen(text, [0, 5], false)!
    expect(alone.till - alone.from).toBeCloseTo(words / OWN_LINE.words, 0)
    expect(pressed.till).toBeCloseTo(5, 1)
  }
})

it('runs down only while it is seen: an alarm or a page over it takes nothing of its time', () => {
  let closed = 0
  const line = createOwnLine()
  line.tell({ text: 'one two three', waits: false, close: () => { closed++ } })
  for (let t = 0; t < 60; t += 0.5) line.frame(0.5, false)
  line.press()
  expect([closed, line.text()]).toEqual([0, 'one two three'])
  for (let t = 0; t < OWN_LINE.least; t += 0.5) line.frame(0.5, true)
  expect([closed, line.text()]).toEqual([1, null])
})
