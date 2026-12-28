import * as T from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import { CHOMP } from '../../core/data/opening.ts'
import type { EntityView } from '../../contract/view.ts'
import { fillTrunk, girthOf } from '../../assets/looks/brochure/bodies/build.ts'
import { SKULLS, grown, taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { horns } from '../../assets/looks/brochure/bodies/crowns/shapes.ts'
import { SPANS, dress } from '../../assets/looks/brochure/bodies/markings.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { Cut, loft, type Press } from '../../assets/looks/brochure/ink.ts'
import { ease } from '../../assets/looks/brochure/motion.ts'
import { hide } from './wetSkin.ts'
import { jaws } from './skull.ts'

/** Its hips, which its whole body leans about; from there to where its skull hinges; and from that hinge its eye (its left one) and the end of its jaws: metres. */
const HIPS = new T.Vector3(0, 3.26, 0), NECK = new T.Vector3(0, 1.27, 2.78)
const HEAD = { eye: [0.8, 0.42, 0.72], mouth: [0, -0.3, 2.35] } as const
/** Its head over one who lies at its feet: how far it is turned down, radians, and let down, metres. */
const LOOKS_DOWN = { turn: 0.6, low: 0.5 } as const

// Keep the skull socket used by stageBite. The massive neck runs forward
// into a shelf of bone at the back of the head, with slack skin under it.
export function bull(root: T.Object3D, stock: Press, look?: Traits) {
  const press: Press = look ? { ...stock, traits: look } : stock
  const skull = root.getObjectByName('skull')!
  const chin = skull.children[0]!
  const trunk = skull.parent!,
    rig = trunk.parent!
  const counter = trunk.children.find((child) => child !== skull)!
  const { head, jaw } = jaws(stock, true, false, look)
  const m = new Cut(press)
  m.surface = hide
  const umber = '#493632',
    slate = '#302e32',
    mud = '#605048'
  loft(
    m,
    [
      [-2.49, 3.19, 0.56, 0.62],
      [-1.68, 3.26, 0.92, 1.08],
      [-0.81, 3.37, 1.15, 1.33],
      [0.08, 3.29, 1.244, 1.49],
      [0.76, 3.315, 1.22, 1.47],
      [1.29, 3.37, 1.154, 1.38],
      [1.69, 3.54, 0.99, 1.23],
      [1.94, 3.76, 0.88, 1.09],
      [2.49, 4.11, 0.858, 1.034],
      [2.86, 4.29, 0.761, 0.963],
      [3.22, 4.42, 0.574, 0.714],
    ],
    (j, i) => (i >= 4 && i <= 7 ? mud : i === 0 || i === 11 ? slate : j === 6 || j === 2 ? '#392f2d' : umber),
    12,
  )
  for (const s of [-1, 1]) {
    // Two dark bars set well into the heavy nape.
    for (let i = 0; i < 2; i++) {
      const z = 2.18 - 0.54 * i
      m.tri(
        '#23232a',
        [0.2 * s, 5.19 - 0.204 * i, z],
        [0.461 * s, 5.12 - 0.216 * i, z - 0.35],
        [(1 + 0.163 * i) * s, 3.81 - 0.264 * i, z - 0.18],
      )
    }
    loft(
      m,
      [
        [1.76, 3.45, 0.054, 0.03, 0.859 * s],
        [2.24, 3.59, 0.149, 0.07, 0.795 * s],
        [2.57, 3.896, 0.12, 0.1, 0.765 * s],
        [2.94, 4.14, 0.04, 0.069, 0.62 * s],
      ],
      '#56423b',
      7,
    )
    m.lathe(
      umber,
      [
        [2.473, 0.083, 0.142, 1.057 * s, 1.38],
        [2.747, 0.176, 0.178, 1.011 * s, 1.431],
        [3.36, 0.202, 0.217, 0.958 * s, 1.34],
      ],
      7,
    )
    loft(
      m,
      [
        [1.31, 2.579, 0.082, 0.103, 1.01 * s],
        [1.65, 2.619, 0.127, 0.15, 0.966 * s],
        [1.979, 2.541, 0.078, 0.087, 0.817 * s],
      ],
      slate,
      6,
    )
    for (const dx of [-0.065, 0.065]) {
      m.lathe(
        '#25252a',
        [
          [2.218, 0.011, 0.01, 0.78 * s + dx, 1.98],
          [2.371, 0.046, 0.081, 0.836 * s + dx, 2.13],
          [2.62, 0.062, 0.066, 0.801 * s + dx, 1.936],
        ],
        5,
      )
    }
  }
  // Its crown stands on the day's skull, whose place and turn the night's is given; it is one more piece.
  const plume = new Cut(press)
  if (look) {
    grown(press, 'tyrannosaurus', { head: plume, neck: m, trunk: m, tail: new Cut(press) })
    const brow = taller(look, 'horns')
    if (brow) horns(plume, { ...SKULLS.tyrannosaurus, great: 0.62 }, brow)
    fillTrunk(m, girthOf(look), 3.3, 1.2, 2.7)
  }
  const body = m.finish()
  if (look) dress(look, SPANS.tyrannosaurus, [{ mesh: body, where: 'trunk', from: 0 }])
  const crown = plume.vertexCount ? plume.finish() : null
  if (crown) body.add(crown)
  const tail = new T.Mesh((counter as T.Mesh).geometry, press.stock)
  const support = new T.Group()
  const tip = new T.Vector3(),
    up = new T.Vector3()
  const inverse = new T.Quaternion()
  root.add(support)
  support.add(body)
  body.add(head, tail)
  const [toRoot, hinge, eye] = [new T.Matrix4(), new T.Vector3(), new T.Vector3()], [x, y, z] = [new T.Vector3(), new T.Vector3(), new T.Vector3()], [aim, lean, size] = [new T.Quaternion(), new T.Quaternion(), new T.Vector3()], basis = new T.Matrix4()
  /** R446: its eye, or its mouth, where `over` has it: the whole of it leans about its hips till its neck is there, and its head turns on that. */
  function reach(over: NonNullable<EntityView['over']>): void {
    root.updateWorldMatrix(true, false)
    toRoot.copy(root.matrixWorld).multiply(basis.compose(support.position, support.quaternion, support.scale)).invert()
    z.set(over.nose.x, over.nose.y, over.nose.z).normalize()
    y.set(over.crown.x, over.crown.y, over.crown.z)
    x.crossVectors(y, z).normalize()
    y.crossVectors(z, x)
    size.setFromMatrixScale(root.matrixWorld)
    const [ex, ey, ez] = over.mouth === true ? HEAD.mouth : [over.side * HEAD.eye[0], HEAD.eye[1], HEAD.eye[2]]
    eye.set(over.eye.x, over.eye.y, over.eye.z).addScaledVector(x, -ex * size.x).addScaledVector(y, -ey * size.y).addScaledVector(z, -ez * size.z)
    hinge.copy(eye).applyMatrix4(toRoot).sub(HIPS)
    lean.setFromUnitVectors(eye.copy(NECK).normalize(), x.copy(hinge).normalize())
    aim.setFromRotationMatrix(basis.makeBasis(x.crossVectors(y, z), y, z)).premultiply(new T.Quaternion().setFromRotationMatrix(basis.extractRotation(toRoot)))
    body.quaternion.copy(lean)
    body.position.copy(HIPS).sub(eye.copy(HIPS).applyQuaternion(lean))
    lean.invert()
    head.position.copy(hinge.applyQuaternion(lean)).add(HIPS)
    head.quaternion.copy(aim).premultiply(lean)
  }
  // The grip in stageBite is measured inside the scaled skull socket.
  head.scale.set(4.13, 4.78, 3.99).multiply(skull.scale)
  head.rotation.order = skull.rotation.order
  return (e: EntityView, seconds: number, since: number, phase: number, bite?: number, saving = false) => {
    trunk.visible = false
    support.scale.copy(rig.scale)
    support.quaternion.copy(rig.quaternion)
    support.position.copy(rig.position)
    body.position.copy(trunk.position)
    body.quaternion.copy(trunk.quaternion)
    tail.position.copy(counter.position)
    tail.quaternion.copy(counter.quaternion)
    head.position.copy(skull.position)
    head.quaternion.copy(skull.quaternion)
    const look = e.clip === 'idle' || e.clip === 'walk' || e.clip === 'warn' || e.clip === 'run'
    const caught = bite !== undefined && bite >= 0
    if (look && !caught && !saving && since > 0.48) {
      const breathing = Math.sin(1.31 * seconds + phase)
      const settle = bite === undefined ? 1 : ease(-bite / 0.32)
      head.position.y -= (0.44 + trunk.position.y) * settle
      head.rotation.x = T.MathUtils.lerp(skull.rotation.x, 0.197 - trunk.rotation.x + 0.008 * breathing, settle)
      head.rotation.y *= 1 - 0.46 * settle
    }
    let gape = look && !saving ? 0.025 : Math.max(0.02, chin.rotation.x - 0.16)
    if (e.over !== undefined && e.over.foot === undefined) {
      reach(e.over)
      gape = e.over.gape
    } else if (e.over !== undefined) {
      // R385: it looks down past its own chest at him who lies there.
      head.rotation.x += LOOKS_DOWN.turn
      head.position.y -= LOOKS_DOWN.low
      gape = e.over.gape
    }
    if (bite !== undefined) {
      const open = ease((bite + 0.29) / 0.255)
      const biteDown = ease((bite - 0.385) / 0.218)
      const release = ease((bite - 0.96) / 0.14) - ease((bite - 1.144) / 0.151)
      gape = 0.005 + 0.535 * open - 0.385 * biteDown + 0.266 * release - 0.126 * ease((bite - 1.21) / 0.19)
      if (bite > 2.65) gape += (0.085 + 0.07 * Math.cos(seconds * 2.52)) * ease((bite - 2.65) / 0.54)
    }
    jaw.rotation.x = gape
    // The deeper mandible hits the paving a little before the day's one.
    // Constrain its two lowest corners while it feeds, never during the grip.
    if ((bite !== undefined && bite > 2.45) || (bite === undefined && e.clip === 'eat')) {
      jaw.updateWorldMatrix(true, false)
      const floor = root.matrixWorld.elements[13]
      const low = Math.min(tip.set(0, -0.201, 0.542).applyMatrix4(jaw.matrixWorld).y, tip.set(0, -0.183, 0.582).applyMatrix4(jaw.matrixWorld).y)
      if (low < floor + 0.02) {
        body.getWorldQuaternion(inverse)
        up.set(0, floor + 0.02 - low, 0).applyQuaternion(inverse.invert())
        head.position.addScaledVector(up, 1 / Math.max(0.001, root.scale.y))
      }
    }
    if (crown) {
      crown.position.copy(head.position)
      crown.quaternion.copy(head.quaternion)
      crown.scale.copy(skull.scale)
    }
  }
}

// The grip owns the saddle. Arrest the stride under it, let the beak
// swing below it, then hand the landing back to the kit's death clip.
export function seized(prey: AssetInstance, t: number) {
  const neck = prey.root.getObjectByName('neck')!
  const head = prey.root.getObjectByName('head')!
  const tail = prey.root.getObjectByName('tail')!
  const take = ease((t - 0.47) / 0.23)
  const slack = ease((t - 0.61) / 0.28) * (1 - ease((t - 1.13) / 0.36))
  if (t > 0.47 && t < 1.02) {
    const brake = 1 - Math.exp(-11 * (t - 0.47))
    prey.setPose('run', CHOMP.biteSeconds + 0.47 + brake / 11)
  }
  if (t < 1.02) {
    neck.rotation.x += 0.22 * (1 - take)
    tail.rotation.y *= 1 - take
  }
  if (slack > 0) {
    neck.rotation.x += slack * (2.27 - neck.rotation.x)
    head.rotation.x += slack * (-0.56 - head.rotation.x)
    tail.rotation.x -= 0.43 * slack
  }
}
