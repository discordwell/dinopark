import { walkLamp } from '../fixtures.ts'
import { SET } from '../../../../core/view/openingSet.ts'
import {
  define,
  Cut,
  ink,
  tile,
  gold,
  red,
  paper,
  sea,
  blue,
  instance,
  PI,
  cream,
  arc,
  stripe,
  light,
  lettering,
  rose,
  rim,
} from '../kit.ts'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const steel = '#9aa9a0',
  dark = '#172227'
function dogs(m: Cut) {
  for (const s of [-1, 1]) {
    for (const y of [0.48, 2.13]) {
      m.box(dark, s * 0.93, y, 0.128, 0.357, 0.152, 0.102)
      m.box(steel, s * 0.818, y, 0.152, 0.104, 0.28, 0.108)
      m.box(gold, s * 1.055, y, 0.16, 0.077, 0.211, 0.098)
    }
  }
}

/** Its hub at the origin, its face to +Z (opening.wheel.ts has the one he turns). */
export function wheel(m: Cut) {
  m.surface = tile.leaflet
  m.at([0, 0, 0.112], 0, () => rim(m, 0.337, 0.061, 0.049, m.night ? red : gold))
  for (let i = 0; i < 5; i++) {
    const [s, c] = arc(i, 5)
    m.beam(dark, [0, 0, 0.074], [0.314 * s, 0.314 * c, 0.116], 0.051)
    m.beam(steel, [0, 0, 0.109], [0.297 * s, 0.297 * c, 0.146], 0.024)
  }
  m.at([0, 0, 0.081], 0, () => m.post(ink, 0, 0, 0, 0.091, 0.172, 0.078, 8), 1, 0, PI / 2)
  rose(m, [0, 0, 0.171], 0.073)
  m.surface = tile.enamel
}

function panel(m: Cut) {
  // A through light 64 cm wide. Both faces have a rubber gasket. Keep
  // the centre clear for the animal running down the axis behind the leaf.
  m.box(blue, 0, 0.606, 0, 2.36, 1.172, 0.16)
  m.box(blue, 0, 2.178, 0, 2.36, 0.804, 0.16)
  m.box(blue, -0.818, 1.484, 0, 0.724, 0.584, 0.16)
  m.box(blue, 0.682, 1.484, 0, 0.996, 0.584, 0.16)
  for (const s of [-1, 1])
    m.at([0, 0, 0], s === 1 ? 0 : PI, () => {
      m.panel(sea, 0, 0.643, 0.082, 2.18, 0.976)
      for (const x of [-1, 1]) {
        m.box(ink, x * 1.119, 1.3, 0.092, 0.095, 2.54, 0.043)
        m.box(steel, x * 1.058, 1.3, 0.097, 0.035, 2.52, 0.038)
        m.box(ink, x * 0.934, 1.309, 0.12, 0.094, 0.999, 0.08)
      }
      m.at([s * -0.136, 1.484, 0.09], 0, () => {
        for (const d of [-1, 1]) {
          m.box(dark, 0, d * 0.327, 0, 0.817, 0.113, 0.09)
          m.box(dark, d * 0.369, 0, 0, 0.079, 0.586, 0.1)
          m.box(cream, 0, d * 0.362, 0.049, 0.78, 0.024, 0.021)
          for (const k of [-1, 1]) m.panel(steel, k * 0.353, d * 0.312, 0.054, 0.032, 0.028)
        }
      })
      dogs(m)
      m.box(ink, 0, 2.249, 0.101, 1.43, 0.394, 0.059)
      m.surface = tile.leaflet
      lettering(m, 'STAFF', 0, 2.251, 0.137, 1.23, 0.238, cream)
      m.surface = tile.enamel
      m.label(stripe, 0, 0.24, 0.107, 2.05, 0.193, true)
      for (let i = 0; i < 3; i++) m.box(ink, 0, 0.538 + i * 0.102, 0.089, 1.37, 0.045, 0.043)
      if (s < 0) m.at([s * 0.524, 1.181, 0.098], 0, () => wheel(m))
      if (m.night) {
        for (let i = 0; i < 3; i++) {
          const x = -s * 0.74 + i * 0.113
          m.tri(ink, [x, 1.77, 0.119], [x + 0.048, 1.75, 0.119], [x + 0.194, 1.03 + i * 0.107, 0.121])
          m.tri(
            steel,
            [x + 0.061, 1.732, 0.121],
            [x + 0.049, 1.75, 0.12],
            [x + 0.194, 1.03 + i * 0.107, 0.122],
          )
        }
      } else {
        for (const x of [-1, 1])
          for (let i = 0; i < 9; i++) m.panel(cream, x * 1.115, 0.26 + i * 0.253, 0.119, 0.04, 0.04)
      }
    })
}

export default define('opening.door', (press) => {
  const frame = new Cut(press)
  for (const s of [-1, 1]) {
    frame.box(ink, s * 1.4, 1.3, 0, 0.4, 2.6, 0.6)
    frame.box(sea, s * 1.419, 1.34, 0.24, 0.316, 2.38, 0.12)
    frame.panel(cream, s * 1.525, 1.29, 0.301, 0.049, 2.32)
    frame.box(gold, s * 1.425, 0.31, 0, 0.34, 0.62, 0.598)
  }
  frame.box(ink, 0, 2.9, 0, 3.2, 0.6, 0.6)
  for (const s of [-1, 1]) {
    frame.box(sea, s * 0.91, 2.863, 0, 0.83, 0.351, 0.591)
    frame.panel(cream, s * 0.921, 2.85, 0.301, 0.58, 0.07)
  }
  light(frame, [0, 2.888, 0], 0.564, 0.146, press.night, 0.604)
  frame.shadowShape((c) => c.box(ink, 0, 1.6, 0, 3.2, 3.2, 0.6))
  const moving = new Cut(press)
  panel(moving)
  const leaf = moving.finish(false).geometry
  const door = frame.finish(),
    jamb = door.geometry
  const geometry = mergeGeometries([leaf, jamb])
  geometry.userData = jamb.userData
  door.geometry = geometry
  jamb.dispose()
  // The loose door is supplied flat in its frame. When installed, transform
  // only the leaf range of the common buffer from that immutable bind pose.
  // The jamb, both gaskets, wheel and swinging leaf cost one submission.
  const rot = new Matrix4(),
    at = new Matrix4(),
    v = new Vector3(),
    pin = new Matrix4().makeTranslation(-1.2, 0, 0)
  let angle = 0
  function install() {
    rot.makeRotationY(angle)
    at.copy(rot).setPosition(1.2, 0, 0.32).multiply(pin)
    for (const key of ['position', 'normal']) {
      const src = leaf.getAttribute(key),
        dst = geometry.getAttribute(key)
      for (let i = 0; i < src.count; i++) {
        v.fromBufferAttribute(src, i).applyMatrix4(key === 'position' ? at : rot)
        dst.setXYZ(i, v.x, v.y, v.z)
      }
      dst.needsUpdate = true
    }
    geometry.boundingBox = null
    geometry.boundingSphere = null
  }
  door.addEventListener('added', install)
  const model = instance(door, { open: 1, closed: 1 }, (clip, t) => {
    const after = Math.max(0, t - 1)
    const swing = clip === 'open' ? 1 : 1 - MathUtils.smoothstep(t, 0, 1)
    const shake = clip === 'open' ? 0 : 0.035 * Math.sin(after * 47) * Math.exp(-3 * after)
    const next = (swing * 100 * PI) / 180 + shake
    if (next === angle) return
    angle = next
    if (door.parent) install()
  })
  model.setPose('open', 0)
  return model
}, () => [[SET.doorLamp.u, walkLamp[1], -SET.doorLamp.v, walkLamp[3]]])
