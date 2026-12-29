/** Whatever is drawn on his land answers a click (2026-12-29: a stable, a hall, a house of glass, a tower and an animal of the zone next door did not, and a rack in a pen was its animal). */
import { describe, expect, it } from 'vitest'
import { dayHouses, standsOf } from '../../core/areas/night.ts'
import { groundOf } from '../../core/areas/site.ts'
import { areaOf, withArea, type Area, type Isle } from '../../core/areas/state.ts'
import { tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { KINDS, areaSpec, heartOf, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { TURNS, W, cellOf, penEnds, sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { SW, cornerSpot } from '../../core/frontback/pieces.ts'
import { AT, LAND } from '../../core/testing/zonesThere.ts'
import { houseBy, houseHtml } from './houseCard.ts'
import { houseOn, standsUnder } from './underPointer.ts'

/** The ground of the island behind a place of a zone, `y` metres up, as the pointer over its picture has it. */
const behind = (id: HeartId, x: number, z: number, y: number): { x: number; z: number } => ({ x: areaSpec(id).x + x - 1.2247 * y, z: areaSpec(id).z + z - 1.2247 * y })
const rich: Isle = { ...LAND, cashM: 900 }
const does = (isle: Isle, act: AreaAct): Isle | null => { const out = tryAct(isle, act); return out.ok ? out.isle : null }
/** The first pen of this kind that has room in a zone. */
function withPen(isle: Isle, area: HeartId, from = 0): Isle {
  for (let corner = from; corner < 600; corner++) for (const turn of TURNS) { const out = does(isle, { do: 'site', area, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }); if (out) return out }
  throw new Error(`no room for a pen in ${area}`)
}

describe('what he points at', () => {
  it('opens a window, for every house of every kind of zone, on its walls and on its roof', () => {
    for (const kind of KINDS) {
      const area = areaOf(LAND, AT[kind])!, dumb: string[] = []
      for (const p of standsOf(area)) {
        if (['net', 'crag'].includes(p.what) || p.highM <= 0) continue
        for (const up of [0.1, 0.5, 0.8]) {
          const at = behind(area.id, (p.x + p.w / 2) * M, (p.y + p.d / 2) * M, p.highM * up), hit = standsUnder([area], at)
          if (!hit || (hit.is.kind === 'heart' && houseHtml(area, hit.is.key, '') === '')) dumb.push(`${p.what} at ${up} of its height`)
        }
      }
      for (const b of dayHouses(area)) if (b.cells.length && !standsUnder([area], behind(area.id, b.at.x, b.at.z, 4))) dumb.push(b.what)
      expect(dumb, kind).toEqual([])
    }
  })
  it('opens one for every yard, strip and gorge that lies flat, by the squares it covers', () => {
    for (const kind of KINDS) {
      const area = areaOf(LAND, AT[kind])!
      for (const p of heartOf(area).pieces) {
        const is = houseOn(area, cellOf(p.x + (p.w >> 1), p.y + (p.d >> 1)))
        expect(is, `${kind}: ${p.what}`).not.toBeNull()
        if (is?.kind === 'heart') expect(houseHtml(area, is.key, '')).toContain(houseBy(area, is.key) ? 'data-a="house"' : '')
      }
    }
  })
  it('is of the zone next door where that is what he sees', () => {
    const isle = withPen(rich, AT.stables), all = isle.areas, area = areaOf(isle, AT.stables)!, pen = area.site.pens.at(-1)!, k = (sideOf(pen) / 2) * M, x = xOf(pen.corner) * M + k, z = yOf(pen.corner) * M + k
    const drawn = (id: HeartId) => (id === area.id ? [{ pen: pen.id, x, z, long: 12, tall: 6 }] : [])
    expect(standsUnder(all, behind(area.id, x, z, 3), drawn)).toEqual({ on: area.id, is: { kind: 'pen', id: pen.id } })
    const front = penEnds(pen).front
    expect(standsUnder(all, behind(area.id, (xOf(front) + 0.5) * M, (yOf(front) + 0.5) * M, 4))).toEqual({ on: area.id, is: { kind: 'pen', id: pen.id } })
  })
  it('is the piece of the garden and not the pen it stands in', () => {
    const isle = withPen(rich, AT.landing), area = areaOf(isle, AT.landing)!, pen = area.site.pens.at(-1)!
    let laid: Area | null = null, spot = 0
    for (let j = 0; j < 8 && !laid; j++) for (let i = 0; i < 8 && !laid; i++) {
      spot = cornerSpot(pen.corner) + i + j * SW
      const out = does(isle, { do: 'site', area: area.id, action: { type: 'decor', put: [{ kind: 'rack', spot, turn: 'south', look: 0, ink: 0 }], take: [] } })
      if (out) laid = areaOf(out, area.id)!
    }
    const rack = laid!.site.decor!.at(-1)!, x = (spot % SW) * 6 + 3, z = Math.floor(spot / SW) * 6 + 3
    for (const y of [0.2, 1.5, 2.5]) expect(standsUnder([laid!], behind(area.id, x, z, y)), `${y} m up`).toEqual({ on: area.id, is: { kind: 'piece', id: rack.id } })
    // Somebody stands before it: he is what is seen, but with the garden's tray open.
    const before = () => [{ pen: pen.id, x: x + 3, z: z + 3, long: 12, tall: 6 }]
    expect(standsUnder([laid!], behind(area.id, x, z, 1), before)?.is).toEqual({ kind: 'pen', id: pen.id })
    expect(standsUnder([laid!], behind(area.id, x, z, 1), before, [], true)?.is).toEqual({ kind: 'piece', id: rack.id })
  })
  it('is nothing on bare ground', () => {
    const area = areaOf(LAND, AT.landing)!, bare = area.site.kind.findIndex((k, c) => k === 0 && area.site.terrain[c] === 'open' && xOf(c) > 20 && yOf(c) > 14 && !groundOf(area, 0)?.cells.includes(c))
    expect(bare).toBeGreaterThan(W)
    expect(standsUnder([withArea(LAND, area).areas[0]!], behind(area.id, (xOf(bare) + 0.5) * M, (yOf(bare) + 0.5) * M, 0))).toBeNull()
  })
})
