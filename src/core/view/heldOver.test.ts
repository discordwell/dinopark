/** "Build here $22.2M" for a hotel was pressed, and the security station of the zone next door was moved for $2.8M: the pointer had crossed it on the way from the tile to the button (a newcomer, 2027-01-02). */
import { expect, it } from 'vitest'
import { RESTS, STANDS, heldOver, type Box, type HeldOver, type Spot } from './heldOver.ts'

const CARD: Box = { left: 8, top: 440, right: 234, bottom: 560 }, TOOL = {}, FRAME = 1 / 60
const onCard = (p: Spot): boolean => p.x >= CARD.left && p.x <= CARD.right && p.y >= CARD.top && p.y <= CARD.bottom
/** The pointer along these places, a picture at each. */
const along = (was: HeldOver | null, way: readonly Spot[], from = was ? was.since : 0): HeldOver[] => { let now = was, t = from; return way.map((p) => (now = heldOver(now, TOOL, p, !onCard(p), [CARD], (t += FRAME))!)) }
const line = (a: Spot, b: Spot, bend = 0, n = 40): Spot[] => Array.from({ length: n }, (_, i) => { const u = (i + 1) / n, s = bend * 4 * u * (1 - u) * Math.hypot(b.x - a.x, b.y - a.y), l = Math.hypot(b.x - a.x, b.y - a.y); return { x: a.x + (b.x - a.x) * u - ((b.y - a.y) / l) * s, y: a.y + (b.y - a.y) * u + ((b.x - a.x) / l) * s } })
const stands = (p: Spot, seconds: number): Spot[] => Array.from({ length: Math.ceil(seconds / FRAME) }, () => p)

it('its card stands on a straight or slightly bent way to it from where the thing was held, with a rest on the way', () => {
  for (const from of [{ x: 700, y: 200 }, { x: 300, y: 120 }, { x: 1200, y: 600 }, { x: 420, y: 700 }, { x: 260, y: 500 }]) for (const bend of [-0.1, 0, 0.1]) for (const to of [{ x: 20, y: 450 }, { x: 78, y: 470 }, { x: 220, y: 550 }]) {
    const open = along(null, stands(from, 1)).at(-1)!
    expect(open).toMatchObject({ rests: true, going: false })
    const way = line(from, to, bend), half = way.length >> 1, t = 1
    const went = along(open, [...way.slice(0, half), ...stands(way[half - 1]!, STANDS * 0.7), ...way.slice(half)], t)
    // The first pictures may not have left the place yet.
    expect(went.slice(3).filter((h) => !h.going || h.from.x !== from.x || h.from.y !== from.y).map((h) => h.at), JSON.stringify([from, bend, to])).toEqual([])
  }
})
it('goes with the pointer to any other ground, and is held there as soon as it stands', () => {
  const from = { x: 500, y: 400 }, open = along(null, stands(from, 1)).at(-1)!
  for (const to of [{ x: 900, y: 400 }, { x: 560, y: 180 }, { x: 640, y: 640 }, { x: 530, y: 330 }]) {
    const went = along(open, [...line(from, to), ...stands(to, RESTS + 2 * FRAME)], 1)
    expect(went.slice(3, -10).some((h) => h.rests)).toBe(false)
    expect(went.at(-1)).toMatchObject({ rests: true, going: false, from: to })
  }
})
it('is held on ground that lies towards its card once he has stood there for as long as nobody stands on his way', () => {
  const from = { x: 700, y: 200 }, to = { x: 400, y: 330 }, open = along(null, stands(from, 1)).at(-1)!
  const went = along(open, [...line(from, to), ...stands(to, STANDS + 0.1)], 1)
  // It is for that ground as soon as he rests there; the card waits till he means it.
  expect(went.at(-10)).toMatchObject({ going: true, rests: true })
  expect(went.at(-1)).toMatchObject({ going: false, rests: true })
})
it('begins anew at the tile it is taken from, and with another thing', () => {
  const tile = { x: 90, y: 620 }, on = heldOver(null, TOOL, tile, false, [CARD], 0)!, off = along(on, line(tile, { x: 120, y: 480 }, 0.05), 0)
  expect(on).toMatchObject({ going: false, rests: false, from: tile })
  expect(off.slice(2).every((h) => h.going)).toBe(true)
  expect(heldOver(off.at(-1)!, {}, { x: 600, y: 300 }, true, [CARD], 9)).toMatchObject({ from: { x: 600, y: 300 }, going: false })
  expect(heldOver(on, null, tile, true, [CARD], 9)).toBe(null)
})
it('knows where he was, also of a pointer that is one thing and goes along', () => {
  const mouse = { x: 700, y: 200 }
  let held = heldOver(null, TOOL, mouse, true, [CARD], 0)
  for (const p of line({ x: 700, y: 200 }, { x: 300, y: 400 })) { mouse.x = p.x; mouse.y = p.y; held = heldOver(held, TOOL, mouse, true, [CARD], held!.since + FRAME) }
  expect(held).toMatchObject({ going: true, from: { x: 700, y: 200 } })
})
