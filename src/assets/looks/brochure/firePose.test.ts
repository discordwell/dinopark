/**
 * Regression (lane/actors round five, on the print at 4 frames a second; stranger H's "a raptor lit red right in
 * front of me was gone in the next frame"): the fire pose stood the rifle on the line of the shot and kicked it up
 * into it, so for the 0.3 s after a shot its receiver and rear sight covered the animal shot at 6 to 13 m.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { BRASS, HANDS, NIGHT_PRINT } from '../../../core/data/look.ts'
import { brassRow } from '../../../game/fp/brass.ts'
import { createLeadMark } from '../../../game/scene/marks.ts'
import { PLAYER } from '../../../core/data/breach.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { fpLengths } from '../../firstperson/pose.ts'

const W = 320
const H = 180

/** The print's pixels the held rifle and hands cover at a clip and time (camera space, the camera at the origin). */
function heldMask(clip: string, t: number, gun: 'fp.rifle' | 'fp.heavy' = 'fp.rifle', pieces: readonly string[] = [gun, 'fp.hands'], paint: ((r: number, g: number, b: number) => boolean) | null = null, drop = 0): Uint8Array {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const mask = new Uint8Array(W * H)
  const toPixel = (v: T.Vector3): [number, number] => {
    const p = v.clone().project(camera)
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]
  }
  const edge = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
  const fill = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => {
    // Nothing nearer than the near plane is drawn (a held piece reaches back past the eye).
    if (a.z > -NIGHT_PRINT.near || b.z > -NIGHT_PRINT.near || c.z > -NIGHT_PRINT.near) return
    const P = [toPixel(a), toPixel(b), toPixel(c)] as const
    const xs = P.map((p) => p[0])
    const ys = P.map((p) => p[1])
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.ceil(Math.max(...xs))); x++) {
        const s = [edge(P[0], P[1], x + 0.5, y + 0.5), edge(P[1], P[2], x + 0.5, y + 0.5), edge(P[2], P[0], x + 0.5, y + 0.5)]
        if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) mask[y * W + x] = 1
      }
    }
  }
  for (const name of pieces as readonly ('fp.rifle' | 'fp.heavy' | 'fp.hands')[]) {
    const piece = getAsset(name, assetSpec(name).size, name === 'fp.hands' && gun === 'fp.heavy' ? 1 : 0, 'breach')
    // Hung on the camera, as the screen hangs it (the brochure's equipment drops its display stand then).
    // `drop`: lowered on the long walk (HANDS.drop), as the view hangs them.
    const hung = new T.Group().add(piece.root)
    hung.position.y = -drop
    hung.updateMatrixWorld(true)
    piece.setPose(clip, t)
    piece.root.updateMatrixWorld(true)
    piece.root.traverse((n) => {
      if (!(n instanceof T.Mesh)) return
      for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
      const pos = n.geometry.getAttribute('position')
      const colour = n.geometry.getAttribute('paint')
      const index = n.geometry.index
      const count = n instanceof T.InstancedMesh ? n.count : 1
      const m = new T.Matrix4()
      const im = new T.Matrix4()
      for (let k = 0; k < count; k++) {
        if (n instanceof T.InstancedMesh) m.multiplyMatrices(n.matrixWorld, (n.getMatrixAt(k, im), im))
        else m.copy(n.matrixWorld)
        const at = (i: number) => new T.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(m)
        const corners = index ? index.count : pos.count
        for (let i = 0; i < corners; i += 3) {
          const j = index ? index.getX(i) : i
          if (paint && !(colour && paint(colour.getX(j), colour.getY(j), colour.getZ(j)))) continue
          fill(at(i), at(i + 1), at(i + 2))
        }
      }
    })
    piece.dispose()
  }
  return mask
}

/** The share of an animal standing on the line of the shot (a metre and a fifth across, 1.1 m tall) the mask covers. */
function covered(mask: Uint8Array, metres: number): number {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const pixel = (x: number, y: number) => {
    const p = new T.Vector3(x, y - PLAYER.eyeHeight, -metres).project(camera)
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H] as const
  }
  const [left, top] = pixel(-0.6, 1.1)
  const [right, bottom] = pixel(0.6, 0)
  let all = 0
  let hidden = 0
  for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
    for (let x = Math.floor(left); x < Math.ceil(right); x++) {
      all++
      hidden += mask[y * W + x]!
    }
  }
  return hidden / all
}

describe('the fire pose', () => {
  // The brochure's rifle and hands (equipment.ts carry) stand for src/assets/firstperson's in every look.
  it.each(['fp.rifle','fp.heavy'] as const)('%s leaves an animal on the line of the shot at 6 to 13 m in view for the whole kick', gun => {
    for (let t = 0; t <= fpLengths.fire; t += fpLengths.fire / 12) {
      const mask = heldMask('fire', t, gun)
      expect(covered(mask, 6), `6 m at ${t.toFixed(2)} s`).toBeLessThan(0.1)
      for (const metres of [8, 10, 13]) expect(covered(mask, metres), `${metres} m at ${t.toFixed(2)} s`).toBe(0)
    }
  })

  it('is still in the frame: the rifle is seen to fire', () => {
    for (const t of [0.03, fpLengths.fire / 2, 0.3]) expect(heldMask('fire', t).reduce((a, b) => a + b, 0)).toBeGreaterThan(W * H * 0.03)
  })
})

// Round sixteen (stranger local-3 at a real frame rate: "in the red light my own hands on the relay looked like a raptor's
// claws, and I put four rounds into the box"). Through a hold the hands played the one-shot 'interact' at the hold's
// seconds: past 1.35 s an open left hand pawed the air beside the rifle at the ready. The pull ('hold' at its share) lowers
// the rifle out of the frame's middle and closes the left hand on the lever, in view above the brass row.
describe('the pull', () => {
  const rows = (mask: Uint8Array, from: number, to: number, x0 = 0, x1 = W) => {
    let n = 0
    for (let y = Math.floor(from * H); y < Math.floor(to * H); y++) for (let x = x0; x < x1; x++) n += mask[y * W + x]!
    return n
  }
  it('lowers the rifle out of the frame but for its lowest quarter, and keeps the left hand in view on the lever', () => {
    for (const share of [0, 0.5, 1]) {
      const rifle = heldMask('hold', share, 'fp.rifle', ['fp.rifle'])
      expect(rows(rifle, 0, 0.75), `rifle above the lowest quarter at ${share}`).toBe(0)
      const hands = heldMask('hold', share, 'fp.rifle', ['fp.hands'])
      // The left fist: in the middle band of the frame (over the brass row), left of the middle.
      expect(rows(hands, 0.45, 0.8, 0, W / 2), `left hand at ${share}`).toBeGreaterThan(W * H * 0.005)
    }
    // At the ready, by contrast, the rifle stands in the frame's middle band.
    expect(rows(heldMask('walk', 0, 'fp.rifle', ['fp.rifle']), 0, 0.75)).toBeGreaterThan(W * H * 0.02)
  })
})

// Look round eighteen (round seventeen's own finding): a pull works from any side, and made facing away from the lever the
// fist gripped at the frame's middle with nothing in it. It now holds the lever's handle in small, the amber of the
// lever's own grip, on a strap that fills a segment a second down from the fist.
describe('what the fist holds through a pull', () => {
  const near = (hex: string) => {
    const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
    return (r: number, g: number, b: number) => Math.abs(r - cr) + Math.abs(g - cg) + Math.abs(b - cb) < 0.02
  }
  const seen = (clip: string, share: number, hex: string) => heldMask(clip, share, 'fp.rifle', ['fp.hands'], near(hex)).reduce((a, b) => a + b, 0)
  it('shows the handle\'s glass in the frame from the grip, lit more as the pull goes on, and nothing of it at the ready', () => {
    expect(seen('hold', 0, '#4a3512'), 'its dim glass at the grip').toBeGreaterThan(40)
    const shares = [0, 0.3, 0.6, 0.95]
    const lit = shares.map((s) => seen('hold', s, '#ffc653'))
    expect(lit[0]).toBe(0)
    for (let i = 1; i < lit.length; i++) expect(lit[i], `lit at ${shares[i]}`).toBeGreaterThan(lit[i - 1]!)
    expect(seen('walk', 0.3, '#ffc653') + seen('walk', 0.3, '#4a3512')).toBe(0)
  })
})

// The feel lane (round two, docs/proof/feel/tracer/hit-5m-on-body.jpg): the brass row in the bottom's middle "covers the
// rifle and the bottom of the view in every shot frame". Round eighteen: its plate stands in the bottom left corner.
describe('the brass row', () => {
  it('covers nothing of the rifle at the ready, aiming or firing, two rows of it as published', () => {
    const plate = brassRow(24, 24)!
    const [left, top] = [BRASS.left, H - BRASS.bottom - plate.height]
    for (const [clip, t] of [['walk', 0.3], ['idle', 0], ['aim', 0], ['fire', 0.05], ['fire', 0.2]] as const) {
      const mask = heldMask(clip, t, 'fp.rifle', ['fp.rifle'])
      let under = 0
      for (let y = top; y < H - BRASS.bottom; y++) for (let x = left; x < left + plate.width; x++) under += mask[y * W + x]!
      expect(under, `${clip} at ${t}`).toBe(0)
    }
  })
})

// Look round eighteen's own finding (docs/proof/look/night/r18, exposed armed), and round twenty-two's three players at
// full speed ("The floor arrow sitting right under the rifle and the flare, so 'straight on' looked like 'no arrow'."): the
// lead lying on the ground ahead lay under the rifle and the left hand. The one arrow stands where no held piece reaches.
describe('the lead\'s arrow', () => {
  it('is clear of the rifle and the hands at the ready, walking, lowered, aiming, firing and pulling, whichever way it points', () => {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.position.set(0, PLAYER.eyeHeight, 0)
    camera.updateMatrixWorld()
    const masks = ([['walk', 0, HANDS.drop], ['walk', 0.3, HANDS.drop], ['walk', 0.6, HANDS.drop], ['walk', 0.3, 0], ['run', 0.2, 0], ['idle', 0, 0], ['aim', 0, 0], ['fire', 0.05, 0], ['hold', 0.5, 0], ['flinch', 0.1, 0]] as const).map(([clip, t, drop]) => heldMask(clip, t, 'fp.rifle', ['fp.rifle', 'fp.hands'], null, drop))
    for (let degrees = -180; degrees < 180; degrees += 15) {
      const a = (degrees * Math.PI) / 180
      const mark = createLeadMark()({ x: 0, z: 400, kind: 'staffed', toward: { x: Math.sin(a) * 20, z: -Math.cos(a) * 20 }, clear: false, here: false }, camera, 0, W, H)!
      for (const mask of masks)
        for (const r of mark.rects)
          for (let y = r.bottom; y < r.bottom + r.h; y++)
            for (let x = r.left; x < r.left + r.w; x++) expect(mask[(H - 1 - y) * W + x], `${degrees} degrees at ${x},${y}`).toBe(0)
    }
  })
})
