import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { ROBBED, TRAY } from './assets/station.ammo.ts'

// Look r27 step 4: a take on E is seen as the open rack emptying (gameplay round twenty: the locker's variant is the
// rounds it holds). Each slot's brass tip is shot at from the front.
function slotsShown(variant: number) {
  const asset = getAsset('station.ammo', assetSpec('station.ammo').size, variant, 'breach')
  asset.setPose('open', 0)
  asset.root.updateMatrixWorld(true)
  const parts: Mesh[] = []
  asset.root.traverseVisible(o => { if (o instanceof Mesh) parts.push(o) })
  const shown: number[] = []
  for (const [row, y] of [0.177, 0.498].entries()) {
    for (let i = 0; i < 7; i++) {
      const ray = new Raycaster(new Vector3((i - 3) * 0.125, y + 0.215, 1), new Vector3(0, 0, -1), 0, 0.7)
      if (ray.intersectObjects(parts, false).length > 0) shown.push(row * 7 + i)
    }
  }
  asset.dispose()
  return shown
}

it('an open rack shows the rounds it holds, from the bottom row up, and full when the view gives no count', () => {
  const all = Array.from({ length: 14 }, (_, k) => k)
  expect(slotsShown(14)).toEqual(all)
  expect(slotsShown(0)).toEqual(all)
  expect(slotsShown(9)).toEqual(all.slice(0, 9))
  expect(slotsShown(1)).toEqual([0])
  expect(slotsShown(30)).toEqual(all)
})

// Playtest new-2, 2026-12-24 (145 to 197, 857): E four times at an empty case, from behind it, beside it and over it, for its lid was shut and its shelves faced one way.
it("a hut's case on the night with hands of your own shows from every side what is in it: brass over its rim, or a bare plate and no light", () => {
  /** How much brass, and how much of the bare plate, one sees from a standing eye this many metres off, all round it. */
  const seen = (variant: number, metres: number) => Array.from({ length: 8 }, (_, k) => {
    const asset = getAsset('station.ammo', assetSpec('station.ammo').size, variant, 'breach')
    asset.setPose('open', 0)
    asset.root.updateMatrixWorld(true)
    const parts: Mesh[] = []
    asset.root.traverseVisible((o) => { if (o instanceof Mesh) parts.push(o) })
    const eye = new Vector3(Math.sin((k * Math.PI) / 4) * metres, 1.6, Math.cos((k * Math.PI) / 4) * metres)
    const count = { brass: 0, plate: 0 }
    for (let x = -0.55; x <= 0.55; x += 0.05) for (let y = 0.6; y <= 1; y += 0.025) {
      const side = new Vector3(eye.z, 0, -eye.x).normalize()
      const to = side.multiplyScalar(x).add(new Vector3(0, y, 0)).sub(eye).normalize()
      const hit = new Raycaster(eye, to, 0, metres + 2).intersectObjects(parts, false)[0]
      if (hit === undefined) continue
      const paint = (hit.object as Mesh).geometry.getAttribute('paint')
      const [r, g, b] = [0, 1, 2].map((i) => paint.getComponent(hit.face!.a, i)) as [number, number, number]
      if (r > 0.75 && b < r - 0.1) count.brass++
      else if (Math.abs(r - 0x97 / 255) < 0.01 && Math.abs(g - 0xa4 / 255) < 0.01) count.plate++
    }
    asset.dispose()
    return count
  })
  // From the hut's door, four metres off, and from beside it.
  for (const metres of [4, 1.4]) {
    for (const { brass } of seen(TRAY + 3, metres)) expect(brass, `3 rounds, ${metres} m`).toBeGreaterThan(5)
    for (const bare of [TRAY, ROBBED]) for (const { brass, plate } of seen(bare, metres)) {
      expect(brass, `${bare}, ${metres} m`).toBe(0)
      expect(plate, `${bare}, ${metres} m`).toBeGreaterThan(5)
    }
  }
})
