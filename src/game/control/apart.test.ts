/** At the catch the truck stood on the animal, and its name, two clocks, "needs 2 darts", the truck's number and the ring shared some sixty pixels: which was the animal could not be told (2026-12-31). */
import { expect, it } from 'vitest'
import { createApart, type Body, type Point } from './apart.ts'
import { createSigns, type Rect } from './signs.ts'

const drawn = (b: Body, off: Point): Rect => ({ x0: b.at.x + off.x - b.half, x1: b.at.x + off.x + b.half, y0: b.at.y + off.y - b.high, y1: b.at.y + off.y })
const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
const animal: Body = { key: 'b0', at: { x: 640, y: 380 }, half: 26, high: 40, most: 0 }

it('draws five trucks, and men, that stand on an animal beside it and beside each other, and the animal where it is', () => {
  const bodies = [animal, ...[0, 1, 2, 3, 4].flatMap((n): Body[] => [{ key: `t${n}`, at: { x: 640 + n * 3, y: 382 - n * 2 }, half: 30, high: 40, most: 170 }, { key: `m${n}`, at: { x: 636 - n, y: 385 }, half: 14, high: 24, most: 170 }])]
  const apart = createApart()
  for (let i = 0; i < 90; i++) apart.settle(bodies, 1 / 30)
  expect(apart.of('b0')).toEqual({ x: 0, y: 0 })
  const all = bodies.map((b) => drawn(b, apart.of(b.key)))
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(over(all[i]!, all[j]!), `${bodies[i]!.key} on ${bodies[j]!.key}`).toBeLessThan(0.12 * bodies[j]!.half * 2 * bodies[j]!.high)
})

it('moves nobody by a jump, and lets him go back to his place', () => {
  const apart = createApart(), truck: Body = { key: 't', at: { x: 500, y: 380 }, half: 30, high: 40, most: 170 }
  apart.settle([animal, truck], 1 / 30)
  let last = apart.of('t'), most = 0
  const now = (at: Point): void => { apart.settle([animal, { ...truck, at }], 1 / 30); const p = apart.of('t'); most = Math.max(most, Math.hypot(p.x - last.x, p.y - last.y)); last = p }
  for (let i = 0; i < 60; i++) now({ x: 641, y: 380 })
  expect(over(drawn(animal, { x: 0, y: 0 }), drawn({ ...truck, at: { x: 641, y: 380 } }, last))).toBeLessThan(150)
  for (let i = 0; i < 120; i++) now({ x: 500, y: 380 })
  expect(Math.hypot(last.x, last.y)).toBeLessThan(1)
  expect(most).toBeLessThan(5)
})

it('gives each plate at the catch a place on no figure and on no other plate, inside the map', () => {
  const beast = drawn(animal, { x: 0, y: 0 }), trucks = [0, 1, 2, 3, 4].map((n) => ({ x0: 540 + n * 62, x1: 600 + n * 62, y0: 385 + (n % 2) * 20, y1: 425 + (n % 2) * 20 })), room = { x0: 8, y0: 8, x1: 1272, y1: 590 }
  const signs = [{ key: 'beast', w: 210, h: 84, of: beast }, ...trucks.map((of, n) => ({ key: `t${n}`, w: 62, h: 20, of })), { key: 'ring', w: 150, h: 27, of: { x0: 590, x1: 690, y0: 340, y1: 440 }, likes: 'under' as const }]
  const full = [{ ...beast, weighs: 3 }, ...trucks.map((r) => ({ ...r, weighs: 2 }))], all = createSigns(), laid = all.lay(signs, full, room, 1, 0)
  const boxes = signs.map((s) => { const at = laid.get(s.key)!; return { x0: at.x, y0: at.y, x1: at.x + s.w, y1: at.y + s.h } })
  for (const [i, b] of boxes.entries()) {
    expect(b.x0 >= room.x0 && b.x1 <= room.x1 && b.y0 >= room.y0 && b.y1 <= room.y1, signs[i]!.key).toBe(true)
    for (const f of full) expect(over(b, f), `${signs[i]!.key} on a figure`).toBe(0)
    for (let j = i + 1; j < boxes.length; j++) expect(over(b, boxes[j]!), `${signs[i]!.key} on ${signs[j]!.key}`).toBe(0)
  }
  // Asked again it stays where it is.
  expect(all.lay(signs, full, room, 1, 1 / 30)).toEqual(laid)
})
