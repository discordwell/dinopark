/** The van that comes for one of his (R391): day-5, 2026-12-26, "gone in one blink ... no farewell, no van, no word". */
import { Box3, Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { planScale } from '../../assets/looks/brochure/day-pen.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { penEnds, sideOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { playRunning } from '../../core/running/play.ts'
import { cellCentre } from './fbScene.ts'
import { fetchAt, fetchOf } from './fetched.ts'

let park: FbPark
beforeAll(() => { park = playRunning(5, 'careful', { days: 6, keepers: 'back' }).run.park }, 120_000)
const middle = (p: FbPen): { x: number; z: number; facing: number } => { const c = cellCentre(p.corner), half = (sideOf(p) * 24) / 2 - 12; return { x: c.x + half, z: c.z + half, facing: 0 } }

describe('one that is fetched', () => {
  it('is fetched over the lane that feeds it, led out at its back, and is gone with the van in under a minute', () => {
    for (const pen of park.pens) {
      const f = fetchOf(park, pen, middle(pen))!
      expect(f, pen.name).not.toBeNull()
      expect(f.lane.at(-1)).toEqual(cellCentre(penEnds(pen).back))
      const { there, turned, led, in: up, shut, gone } = f.times
      expect([there, turned, led, up, shut, gone]).toEqual([there, turned, led, up, shut, gone].sort((a, b) => a - b))
      expect(gone).toBeLessThan(60)
      // The van is there all along; the animal until it is up the ramp; and nothing after.
      const keys = (t: number): string[] => fetchAt(f, t, 40).views.map((v) => v.key)
      expect(keys(turned + 0.1)).toEqual([`fetch:${pen.id}:van`, `pen:${pen.id}:walk`, `fetch:${pen.id}:keeper`])
      expect(keys(shut)).toEqual([`fetch:${pen.id}:van`])
      expect([fetchAt(f, gone - 0.1, 40).done, fetchAt(f, gone, 40).done]).toEqual([false, true])
    }
  })
  it('goes nowhere at a jump: not the van, not the animal, not the keeper', () => {
    const pen = park.pens[0]!, f = fetchOf(park, pen, middle(pen))!, was = new Map<string, { x: number; z: number; s: number }>()
    for (let t = 0; t < f.times.gone; t += 1 / 30) for (const v of fetchAt(f, t, 40).views) {
      const w = was.get(v.key)
      if (w) { expect(Math.hypot(v.at.x - w.x, v.at.z - w.z), `${v.key} at ${t.toFixed(2)}`).toBeLessThan(2.4); expect(Math.abs(v.scale - w.s)).toBeLessThan(0.35) }
      was.set(v.key, { x: v.at.x, z: v.at.z, s: v.scale })
    }
  })
  // Seen on the island, 2026-12-26: Tansy was half her size from the moment she was sold.
  it('is as large as the plan draws it in its pen, from near and from afar', () => {
    const pen = park.pens[0]!, f = fetchOf(park, pen, middle(pen))!, born = pen.genes ? drawnScale(pen.genes) : 1
    for (const half of [30, 62, 110]) expect(fetchAt(f, 0.5, half).views.find((v) => v.key === `pen:${pen.id}:walk`)!.scale).toBeCloseTo(planScale(pen.species, half) * born, 6)
  })
  it('is only gone where no lane leads to its pen', () => { expect(fetchOf({ laneParent: new Int16Array(park.laneParent.length).fill(-2) }, park.pens[0]!, middle(park.pens[0]!))).toBeNull() })
})

it('has a van that is as large as it says, and whose ramp comes down to the ground behind it', () => {
  const { size } = assetSpec('vehicle.box'), van = getAsset('vehicle.box', size, 0, 'builder'), box = (clip: string, t: number): Box3 => { van.setPose(clip, t); return new Box3().setFromObject(van.root, true) }
  const shut = box('closed', 9), s = shut.getSize(new Vector3())
  s.toArray().forEach((v, i) => expect(v).toBeLessThanOrEqual(size[i]! + 0.005))
  expect(Math.abs(shut.min.y)).toBeLessThan(0.05)
  const down = box('open', 9)
  expect(down.min.z).toBeLessThan(shut.min.z - 2)
  expect(Math.abs(down.min.y)).toBeLessThan(0.12)
  van.dispose()
})
