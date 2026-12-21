/**
 * Map night round five, over the 63 way parks (the three reference parks and the built ones, WAY_PARKS), each place the
 * night rings by name on the held map's sheet as mapFace draws it (namesForTheNight).
 *
 * Regression (the cold check of round four, frames 278 and 538: on sprawling the westernmost "Sensor" printed "Sanenr" in
 * every raise after the lockdown): no name's plate is ever printed cut. It stands wholly on the sheet, off the hands'
 * grips and every other plate, and every row and column of it is one the night's print shows (the sheet was larger than
 * the face as printed, and four of its rows and six of its columns never showed).
 *
 * Regression (frame 534: compact's airfield and first sensor printed as one ring with two names): two places are two
 * rings, a ring's half width apart or more as drawn, each place inside its own ring, and each plate touches its own ring
 * or is tied to it, clear of every other.
 */
import { describe, expect, it } from 'vitest'
import { MAP_FACE, PENCIL } from '../../core/data/look.ts'
import { wayParks } from '../../core/testing/wayParks.ts'
import { mapNightViewOf } from '../../core/view/wayView.ts'
import { RING } from '../../assets/looks/brochure/pencil.ts'
import { printedSheet, sheetOf } from '../../testing/heldSheet.ts'
import { namesForTheNight, type SheetBox } from './mapFace.ts'

const [W, H] = MAP_FACE.sheet
/** A sheet that measures the names' words about as wide as the paper's face prints them (bold 9 px: 5 to 6 a letter). */
const paper = { canvas: { width: W, height: H }, save() {}, restore() {}, measureText: (t: string) => ({ width: t.length * 6 }) } as unknown as CanvasRenderingContext2D
const apart = (p: SheetBox, q: SheetBox) => p.left + p.w <= q.left || q.left + q.w <= p.left || p.top + p.h <= q.top || q.top + q.h <= p.top
const inOval = ([x, y]: readonly [number, number], [cx, cy]: readonly [number, number], rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1

describe('the names on the held map, over the way parks', () => {
  const parks = wayParks()
  const printed = [16 / 9, 16 / 10].map((aspect) => printedSheet(parks[0]!.act, aspect))
  const grips = PENCIL.name.grips.map(([left, top, w, h]): SheetBox => ({ left, top, w, h }))
  const sheets = parks.map((p) => {
    const night = mapNightViewOf(p.act)!
    const at = sheetOf(p.act)
    const { places, names } = namesForTheNight(paper, at, night, p.act.level.cellWorldMetres)
    const truth = (night.places ?? []).map((q) => at(q.x * p.act.level.cellWorldMetres, q.y * p.act.level.cellWorldMetres))
    return { name: p.name, places, names, truth }
  })

  it('prints every plate whole: on the sheet, off the grips and the other plates, every row and column of it shown', () => {
    const cut: string[] = []
    for (const { name, places, names } of sheets)
      names.forEach(({ plate: p }, i) => {
        const what = `${name} ${places[i]!.name} at ${p.left},${p.top}`
        if (p.left < 1 || p.top < 1 || p.left + p.w > W - 1 || p.top + p.h > H - 1) cut.push(`${what}: off the sheet`)
        if (grips.some((g) => !apart(p, g))) cut.push(`${what}: under a grip`)
        if (names.some((o, j) => j !== i && !apart(p, o.plate))) cut.push(`${what}: under another plate`)
        for (const { rows, cols } of printed) {
          const lost = [...Array.from({ length: p.h }, (_, k) => p.top + k).filter((r) => !rows.has(r)).map((r) => `row ${r}`), ...Array.from({ length: p.w }, (_, k) => p.left + k).filter((c) => !cols.has(c)).map((c) => `column ${c}`)]
          if (lost.length > 0) cut.push(`${what}: ${lost.join(', ')} not printed`)
        }
      })
    expect(cut).toEqual([])
  }, 300_000)

  it('draws two places as two rings, each place inside its own, each plate its own ring\'s', () => {
    const wrong: string[] = []
    for (const { name, places, names, truth } of sheets)
      places.forEach((p, i) => {
        if (!inOval(truth[i]!, p.at, p.oval[0], p.oval[1])) wrong.push(`${name} ${p.name}: not inside its ring`)
        places.forEach((o, j) => {
          if (j > i && Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) < PENCIL.name.side * Math.max(p.oval[0], o.oval[0]) - 1e-9) wrong.push(`${name} ${p.name} and ${o.name}: one ring`)
        })
        const { plate, tie } = names[i]!
        if (tie === null) {
          // Touching: its nearest point within a pixel of the ring's drawn edge.
          const [rx, ry] = [p.oval[0] + RING.lead / 2, p.oval[1] + RING.lead / 2]
          let near = Infinity
          for (let k = 0; k < 360; k++) {
            const [x, y] = [p.at[0] + rx * Math.cos((k * Math.PI) / 180), p.at[1] + ry * Math.sin((k * Math.PI) / 180)]
            near = Math.min(near, Math.hypot(Math.max(plate.left - x, 0, x - (plate.left + plate.w)), Math.max(plate.top - y, 0, y - (plate.top + plate.h))))
          }
          if (near > PENCIL.name.clear + 1) wrong.push(`${name} ${p.name}: plate ${near.toFixed(1)} px off its ring, untied`)
        }
      })
    expect(wrong).toEqual([])
  }, 300_000)
})
