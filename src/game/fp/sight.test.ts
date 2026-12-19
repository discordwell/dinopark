import { expect, test } from 'vitest'
import { NIGHT_PRINT, SIGHT } from '../../core/data/look.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { sightSvg } from './sight.ts'

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

// Round sixteen (stranger local-3: "There is a tiny white dot at the centre and nothing else"): the sight was 3 screen
// pixels at .55, under one pixel of the 320 x 180 print. It is now paper inside a dark rim, a whole print pixel wide.
test('the sight is paper in a dark rim, a print pixel wide at least, with its middle open', () => {
  expect(luminance(SIGHT.ink)).toBeGreaterThan(0.85)
  expect(luminance(SIGHT.rimInk)).toBeLessThan(0.05)
  expect(SIGHT.width).toBeGreaterThanOrEqual(1)
  expect(SIGHT.gap).toBeGreaterThan(0)
  const { svg, size } = sightSvg()
  expect(size).toBeCloseTo(2 * (SIGHT.gap + SIGHT.tick + SIGHT.rim), 9)
  expect(svg.match(new RegExp(`fill="${SIGHT.ink}"`, 'g'))).toHaveLength(4)
  expect(svg.match(new RegExp(`fill="${SIGHT.rimInk}"`, 'g'))).toHaveLength(4)
  // Every rim is painted before any paper.
  expect(svg.lastIndexOf(SIGHT.rimInk)).toBeLessThan(svg.indexOf(SIGHT.ink))
})

// Look round eighteen, step 2 (a far animal that can be aimed at; docs/proof/look/night/r18): with the sight held on a
// raptor coming at you 25 m off, its ticks lay over the body (a gap of 1.5 print pixels against a body 5.8 across), so
// the sight hid what it was laid on. The open middle now takes a raptor's width at 25 m, the ticks framing it.
test('the open middle holds a raptor coming at you at 25 m, the ticks either side of it', () => {
  const perMetreAt = (metres: number) => NIGHT_PRINT.rows / 2 / Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) / metres
  const across = assetSpec('animal.velociraptor').size[0] * perMetreAt(25)
  expect(2 * SIGHT.gap).toBeGreaterThanOrEqual(across)
  // And not so wide it loses a raptor at 40 m in its middle: the ticks reach within two of its widths there.
  expect(SIGHT.gap + SIGHT.tick).toBeLessThan(assetSpec('animal.velociraptor').size[0] * perMetreAt(40) * 2.5)
})
