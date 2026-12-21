/**
 * The coordinating session's ruling R218 (2026-12-21): the gun in your hands is seen in your hands. A cold check of the map's
 * night (its frames 645 to 655): after the rifle's last round the pistol came to the hands by itself (R207) and nothing
 * showed in them until it was fired, and the pistol held from the start showed nothing on the walk either. On the long
 * walk the hands hang lower (HANDS.drop), and the pistol, already hung lower and further right (PISTOL_HELD.at), left the
 * frame. Measured here as the share of the print's pixels (320 by 180) the pistol covers, as the view hangs it.
 */
import * as T from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { EntityView } from '../../contract/view.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { HANDS, NIGHT_PRINT } from '../../core/data/look.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { getAsset } from '../../assets/registry.ts'

const W = 320
const H = 180

/** The share of the print's pixels a held piece covers, hung on the camera as the screen hangs it. */
function covers(e: EntityView): number {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const mask = new Uint8Array(W * H)
  const toPixel = (v: T.Vector3): [number, number] => {
    const p = v.clone().project(camera)
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]
  }
  const edge = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
  const piece = getAsset(e.asset, assetSpec(e.asset).size, e.variant, 'breach')
  const hung = new T.Group().add(piece.root)
  hung.position.set(e.at.x, e.at.y, e.at.z)
  hung.updateMatrixWorld(true)
  piece.setPose(e.clip ?? "", e.clipTime)
  piece.root.updateMatrixWorld(true)
  piece.root.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
    const pos = n.geometry.getAttribute('position')
    const index = n.geometry.index
    const at = (i: number) => new T.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(n.matrixWorld)
    const corners = index ? index.count : pos.count
    for (let i = 0; i < corners; i += 3) {
      const tri = [at(i), at(i + 1), at(i + 2)] as const
      if (tri.some((v) => v.z > -NIGHT_PRINT.near)) continue
      const P = tri.map(toPixel)
      const xs = P.map((p) => p[0])
      const ys = P.map((p) => p[1])
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++)
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.ceil(Math.max(...xs))); x++) {
          const s = [edge(P[0]!, P[1]!, x + 0.5, y + 0.5), edge(P[1]!, P[2]!, x + 0.5, y + 0.5), edge(P[2]!, P[0]!, x + 0.5, y + 0.5)]
          if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) mask[y * W + x] = 1
        }
    }
  })
  piece.dispose()
  return mask.reduce((n, v) => n + v, 0) / (W * H)
}

it('shows the pistol in the hands on the long walk, as the rifle is shown', () => {
  const found = referencePark('compact')
  const act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  // Control back, nothing near: the hands hang lowered on the long walk.
  const calm: BreachAct = { ...act, breach: { ...act.breach, opening: null, armed: true, rounds: 7, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
  const pistol = breachView(calm, []).entities.find((e) => e.key === 'held:pistol')!
  expect(pistol).toBeDefined()
  const rest = covers(pistol)
  const before = covers({ ...pistol, at: { ...pistol.at, y: -0.04 - HANDS.drop } })
  expect(rest).toBeGreaterThan(0.03)
  // Lowered by the rifle's drop it was out of the frame.
  expect(before).toBeLessThan(0.005)
})
