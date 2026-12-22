import {
  Euler,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Quaternion,
  Vector3,
  type Mesh,
  type Object3D,
} from 'three'
import type { OwnHands, Chamber } from '../../../contract/ownHands.ts'
import { Cut, loft, tile, type Press, type V, PI } from './ink.ts'
import { ease } from './motion.ts'

/** The eye-mounted hands are deliberately made from the brochure stock.  The game
 * patches that stock once, after this module has built every mesh. */
export interface OwnHandsRig {
  readonly root: Object3D
  /** At the active gun's muzzle, pointing down the bore. */
  readonly muzzle: Object3D
  pose(h: OwnHands): void
  dispose(): void
}

const steel = '#111920'
const steelEdge = '#52646b'
const steelCold = '#24343b'
const steelBlack = '#070c10'
const wood = '#6d3f2c'
const woodEdge = '#9a6241'
const brass = '#b88945'
const brassBright = '#d0a65b'
const brassDull = '#76603c'
const skin = '#c99178'
const skinLight = '#e1b09a'
const skinJoint = '#9d665c'
const jacket = '#121b20'
const jacketEdge = '#3a4a4e'
const blood = '#8c2828'

const up = new Vector3(0, 1, 0)
const scratch = new Vector3()
const scratch2 = new Vector3()
const scratchQ = new Quaternion()
const zero = new Vector3()

function colour(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function setPaint(mesh: Mesh, from: number, to: number, hex: string) {
  const paint = mesh.geometry.getAttribute('paint') as Float32BufferAttribute
  const [r = 0, g = 0, b = 0] = colour(hex)
  for (let i = from; i < to; i++) paint.setXYZW(i, r, g, b, tile.leaflet)
  paint.needsUpdate = true
}

function mesh(cut: Cut, name: string) {
  const out = cut.finish(false)
  out.name = name
  return out
}

function box(c: Cut, col: string, x: number, y: number, z: number, w: number, h: number, d: number) {
  c.box(col, x, y, z, w, h, d)
}

function makeRevolverBody(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  // Frame, top strap and the long six-and-a-quarter-inch barrel.
  box(c, steel, 0, 0.015, -0.245, 0.085, 0.095, 0.155)
  box(c, steelCold, 0, 0.052, -0.445, 0.057, 0.045, 0.43)
  box(c, steelEdge, 0, 0.077, -0.445, 0.071, 0.009, 0.43)
  box(c, steelBlack, 0, -0.005, -0.445, 0.070, 0.035, 0.43)
  // Underlug and the rod housing.
  box(c, steelCold, 0, 0.008, -0.45, 0.050, 0.033, 0.40)
  c.beam(steelEdge, [0, 0.023, -0.25], [0, 0.023, -0.69], 0.009, 0.009)
  c.beam(steelBlack, [0, -0.007, -0.24], [0, -0.007, -0.68], 0.010, 0.010)
  // Trigger guard, rear shoulders and an exaggerated ramped front blade.
  c.beam(steelCold, [-0.035, -0.02, -0.20], [-0.035, -0.082, -0.17], 0.009)
  c.beam(steelCold, [-0.035, -0.082, -0.17], [-0.035, -0.02, -0.12], 0.009)
  c.beam(steelCold, [0.035, -0.02, -0.20], [0.035, -0.082, -0.17], 0.009)
  c.beam(steelCold, [0.035, -0.082, -0.17], [0.035, -0.02, -0.12], 0.009)
  box(c, steelEdge, 0, 0.076, -0.105, 0.052, 0.018, 0.032)
  box(c, steelBlack, 0, 0.082, -0.104, 0.024, 0.012, 0.018)
  // The front blade is broad enough for a hard-pixel sight picture.
  box(c, steelEdge, 0, 0.045, -0.655, 0.018, 0.071, 0.022)
  box(c, '#bd4a3c', 0, 0.073, -0.667, 0.008, 0.020, 0.008)
  const out = mesh(c, 'revolver body')
  const frontSight = new Group()
  frontSight.name = 'frontSight'
  frontSight.position.set(0, 0.084, -0.655)
  out.add(frontSight)
  const rearSight = new Group()
  rearSight.name = 'rearSight'
  rearSight.position.set(0, 0.087, -0.104)
  out.add(rearSight)
  return out
}

function makeRevolverGrip(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  c.at([0, -0.048, -0.19], 0, () => {
    loft(c, [
      [0.12, -0.005, 0.040, 0.052],
      [0.045, -0.010, 0.050, 0.062],
      [-0.055, -0.018, 0.047, 0.071],
      [-0.135, -0.035, 0.036, 0.060],
      [-0.18, -0.04, 0.030, 0.042],
    ], (row, sector) => sector === 0 || sector === 7 ? woodEdge : row === 1 ? woodEdge : wood, 8)
    // Worn target-grip checkering is only a few heavy cuts, never lettering.
    for (let i = 0; i < 4; i++) {
      c.beam(woodEdge, [-0.032, -0.02 - i * 0.028, -0.006], [0.032, -0.03 - i * 0.028, -0.006], 0.003, 0.003)
    }
  })
  return mesh(c, 'wood target grip')
}

function makeHammer(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  box(c, steelCold, 0, 0.025, -0.19, 0.022, 0.075, 0.025)
  box(c, steelEdge, 0, 0.062, -0.185, 0.030, 0.018, 0.035)
  box(c, steelBlack, 0, 0.078, -0.19, 0.023, 0.020, 0.016)
  return mesh(c, 'hammer')
}

function makeTrigger(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  c.beam(steelEdge, [0, -0.022, -0.16], [0, -0.058, -0.16], 0.010, 0.011)
  box(c, steelBlack, 0, -0.024, -0.145, 0.017, 0.020, 0.011)
  return mesh(c, 'trigger')
}

interface ChamberRange { from: number; to: number }

function makeCylinder(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  // Cut's lathe axis is Y.  The cylinder group turns this mesh through Z so
  // the revolver cylinder axis is X, as it is in a real swing-out frame.
  c.at([0, 0, 0], 0, () => c.lathe((i) => i % 4 === 0 ? steelEdge : steel, [
    [-0.061, 0.070, 0.070],
    [-0.050, 0.076, 0.076],
    [0.050, 0.076, 0.076],
    [0.061, 0.070, 0.070],
  ], 12), 1, -PI / 2)
  const inner: ChamberRange[] = []
  // Six oversized chamber mouths, each with its own brass rim.  The inner
  // triangles are repainted by pose so mixed live, spent and empty loads read.
  for (let i = 0; i < 6; i++) {
    const a = (2 * PI * i) / 6
    const cy = 0.041 * Math.sin(a), cz = 0.041 * Math.cos(a)
    const n = 8
    for (let j = 0; j < n; j++) {
      const p0: V = [-0.066, cy + 0.017 * Math.sin((2 * PI * j) / n), cz + 0.017 * Math.cos((2 * PI * j) / n)]
      const p1: V = [-0.066, cy + 0.017 * Math.sin((2 * PI * (j + 1)) / n), cz + 0.017 * Math.cos((2 * PI * (j + 1)) / n)]
      const q0: V = [-0.068, cy + 0.010 * Math.sin((2 * PI * j) / n), cz + 0.010 * Math.cos((2 * PI * j) / n)]
      const q1: V = [-0.068, cy + 0.010 * Math.sin((2 * PI * (j + 1)) / n), cz + 0.010 * Math.cos((2 * PI * (j + 1)) / n)]
      c.tri(brass, p0, p1, q1)
      c.tri(brassBright, p0, q1, q0)
    }
    const from = c.vertexCount
    for (let j = 0; j < n; j++) {
      const q0: V = [-0.069, cy + 0.010 * Math.sin((2 * PI * j) / n), cz + 0.010 * Math.cos((2 * PI * j) / n)]
      const q1: V = [-0.069, cy + 0.010 * Math.sin((2 * PI * (j + 1)) / n), cz + 0.010 * Math.cos((2 * PI * (j + 1)) / n)]
      c.tri(steelBlack, [-0.069, cy, cz], q0, q1)
    }
    inner.push({ from, to: c.vertexCount })
  }
  return { mesh: mesh(c, 'six chamber cylinder'), inner }
}

function makeEjector(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  c.beam(steelEdge, [0, 0.022, -0.29], [0, 0.022, -0.69], 0.006, 0.006)
  box(c, steelBlack, 0, 0.022, -0.30, 0.018, 0.014, 0.030)
  return mesh(c, 'ejector rod')
}

function makeFlash(press: Press) {
  const c = new Cut(press)
  c.surface = tile.lens
  const points: V[] = [[0, 0, 0], [0.030, 0.003, 0], [0.11, 0, 0], [0.028, -0.010, 0], [0, -0.055, 0], [-0.026, -0.010, 0], [-0.11, 0, 0], [-0.026, 0.008, 0], [0, 0.052, 0], [0.024, 0.009, 0]]
  for (let i = 1; i < points.length - 1; i++) c.tri(i % 2 ? '#ffffeb' : '#ffb52d', points[0]!, points[i]!, points[i + 1]!)
  // A second ragged star is at the cylinder gap.
  c.at([0, 0, 0.43], 0, () => {
    for (let i = 0; i < 8; i++) {
      const a = (2 * PI * i) / 8
      c.tri('#ff9c26', [0, 0, 0], [0.022 * Math.cos(a), 0.022 * Math.sin(a), 0], [0.060 * Math.cos(a + 0.24), 0.060 * Math.sin(a + 0.24), 0])
    }
  })
  return mesh(c, 'muzzle flash')
}

function makeSmoke(press: Press, side: number) {
  const c = new Cut(press)
  c.surface = tile.breath
  for (let i = 0; i < 4; i++) {
    const x = side * (0.012 + i * 0.010)
    const y = 0.01 + i * 0.018
    const z = -0.02 - i * 0.015
    c.tri('#9a9e98', [x, y + 0.026, z], [x - 0.028, y - 0.012, z], [x + 0.022, y - 0.008, z])
  }
  return mesh(c, side < 0 ? 'smoke left' : 'smoke right')
}

function makeRifle(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  // Receiver and park stock, closely following assets/fp.rifle.ts dimensions.
  loft(c, [
    [-0.425, 0.057, 0.037, 0.043], [-0.302, 0.057, 0.046, 0.050], [-0.051, 0.053, 0.048, 0.049],
    [0.043, 0.051, 0.043, 0.039], [0.094, 0.048, 0.025, 0.028], [0.216, 0.033, 0.035, 0.046], [0.289, 0.024, 0.037, 0.063],
  ], (j: number, i: number) => j < 3 ? (i === 1 || i === 6 ? steelEdge : steel) : i === 0 ? '#c8b18a' : wood, 8)
  box(c, steelBlack, 0, 0.018, 0.292, 0.075, 0.124, 0.015)
  box(c, steelCold, 0, 0.071, -0.146, 0.091, 0.059, 0.329)
  box(c, steel, 0, 0.106, -0.162, 0.071, 0.017, 0.342)
  box(c, wood, 0, -0.022, 0.013, 0.039, 0.116, 0.052)
  box(c, steelEdge, 0, -0.032, -0.041, 0.016, 0.011, 0.079)
  box(c, steelEdge, 0, -0.008, -0.081, 0.016, 0.057, 0.008)
  box(c, steelBlack, 0, 0.015, -0.159, 0.074, 0.029, 0.115)
  // Bolt knob, trigger guard, rear aperture and front bead.
  c.post(steelEdge, 0, 0.055, -0.56, 0.017, 0.20, 0.019, 10)
  c.post(steelBlack, 0, 0.019, -0.097, 0.028, 0.086, 0.026, 10)
  c.beam(steelEdge, [0, 0.018, -0.103], [0, -0.048, -0.087], 0.007)
  c.beam(steelEdge, [0, -0.048, -0.087], [0, -0.048, -0.025], 0.007)
  box(c, steelEdge, 0, 0.129, -0.105, 0.038, 0.042, 0.026)
  c.panel(steelBlack, 0, 0.137, -0.089, 0.015, 0.019)
  // A simple ring made of four shoulders leaves a clean aperture gap.
  box(c, steelEdge, -0.017, 0.168, -0.105, 0.008, 0.010, 0.010)
  box(c, steelEdge, 0.017, 0.168, -0.105, 0.008, 0.010, 0.010)
  box(c, steelEdge, 0, 0.172, -0.105, 0.030, 0.008, 0.010)
  box(c, steelEdge, 0, 0.159, -0.105, 0.030, 0.006, 0.010)
  box(c, steelEdge, 0, 0.113, -0.50, 0.019, 0.090, 0.023)
  box(c, '#d2a965', 0, 0.169, -0.50, 0.013, 0.014, 0.014)
  const rifle = mesh(c, 'park bolt rifle')
  const front = new Group(); front.name = 'rifle front bead'; front.position.set(0, 0.176, -0.50); rifle.add(front)
  const rear = new Group(); rear.name = 'rifle rear ring'; rear.position.set(0, 0.176, -0.105); rifle.add(rear)

  const magCut = new Cut(press)
  magCut.surface = tile.leaflet
  box(magCut, steelEdge, 0, -0.053, -0.156, 0.061, 0.129, 0.091)
  box(magCut, steelBlack, 0, -0.116, -0.156, 0.065, 0.022, 0.104)
  const rounds: ChamberRange[] = []
  for (let i = 0; i < 12; i++) {
    const from = magCut.vertexCount
    box(magCut, brassBright, -0.020 + (i % 2) * 0.040, -0.105 + i * 0.010, -0.156, 0.010, 0.007, 0.011)
    rounds.push({ from, to: magCut.vertexCount })
  }
  const magazine = mesh(magCut, 'rifle magazine')
  return { rifle, magazine, rounds }
}

function makeSleeve(press: Press, side: number) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  c.lathe((i, j) => j === 3 || j === 7 ? jacketEdge : jacket, [
    [0, 0.060, 0.060], [0.055, 0.067, 0.064], [0.15, 0.064, 0.063], [0.21, 0.058, 0.057], [0.245, 0.049, 0.050],
  ], 10)
  c.at([side * 0.052, 0.235, 0.002], 0, () => c.box(jacketEdge, 0, 0, 0, 0.060, 0.010, 0.060))
  return mesh(c, side < 0 ? 'left wet cuff' : 'right wet cuff')
}

function makeHand(press: Press, side: number) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  loft(c, [
    [-0.115, 0.018, 0.030, 0.022, side * 0.010],
    [-0.084, 0.015, 0.043, 0.038, side * 0.008],
    [-0.025, 0.010, 0.044, 0.051, side * 0.004],
    [0.025, 0.004, 0.035, 0.044, 0],
    [0.060, -0.005, 0.027, 0.030, 0],
  ], (_, sector) => sector === 0 || sector === 7 ? skinLight : sector === 3 || sector === 4 ? skinJoint : skin, 9)
  return mesh(c, side < 0 ? 'left palm' : 'right palm')
}

function makeFingerSet(press: Press, side: number) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  // Four blunt, splayed fingers and a thumb make an open hand read in the dark.
  for (let i = 0; i < 4; i++) {
    const x = side * (0.010 + i * 0.017)
    const z = -0.127 - (i === 3 ? 0.008 : 0)
    c.at([x, 0.013 - i * 0.006, z], side * (0.07 - i * 0.025), () => {
      c.box(i === 0 ? skinLight : skin, 0, 0, 0, 0.015, 0.020, 0.070)
      c.box(skinLight, 0, 0.010, -0.037, 0.011, 0.004, 0.012)
    })
  }
  c.at([side * 0.045, 0.020, -0.060], side * 0.55, () => c.box(skinLight, 0, 0, 0, 0.026, 0.025, 0.070))
  return mesh(c, side < 0 ? 'left fingers' : 'right fingers')
}

function makeLooseRounds(press: Press) {
  const c = new Cut(press)
  c.surface = tile.leaflet
  const ranges: ChamberRange[] = []
  for (let i = 0; i < 6; i++) {
    const from = c.vertexCount
    c.post(brassBright, -0.030 + (i % 3) * 0.030, 0.006 + Math.floor(i / 3) * 0.022, -0.095, 0.008, 0.042, 0.008, 8)
    ranges.push({ from, to: c.vertexCount })
  }
  return { mesh: mesh(c, 'loose rounds'), ranges }
}

function makeBlood(press: Press) {
  const c = new Cut(press)
  c.surface = tile.enamelRed
  c.box(blood, 0.012, 0.012, -0.061, 0.012, 0.042, 0.008)
  c.box(blood, -0.004, -0.002, 0.015, 0.010, 0.075, 0.006)
  c.box(blood, 0.020, -0.024, -0.018, 0.007, 0.015, 0.009)
  return mesh(c, 'blood on right hand')
}

function setTransform(node: Object3D, position: Vector3, quaternion: Quaternion, scale = 1) {
  node.position.copy(position)
  node.quaternion.copy(quaternion)
  node.scale.setScalar(scale)
}

function curlFingers(node: Group, amount: number, side: number) {
  const curl = MathUtils.clamp(amount, 0, 1)
  node.rotation.set(-0.52 * curl, 0, side * 0.09 * curl, 'YXZ')
  node.position.z = 0.024 * curl
  node.scale.setScalar(1 - 0.035 * curl)
}

function setGunPose(group: Group, base: Vector3, rotation: Quaternion, draw: number, kick: number, open: number) {
  const pos = scratch.copy(base).applyQuaternion(rotation)
  if (kick) pos.add(scratch2.set(0, 0.075 * kick, 0.075 * kick).applyQuaternion(rotation))
  pos.y -= (1 - draw) * 0.56
  group.position.copy(pos)
  scratchQ.setFromEuler(new Euler(-0.28 * kick, 0, 0, 'YXZ'))
  group.quaternion.copy(rotation).multiply(scratchQ)
  group.scale.setScalar(Math.max(0.0001, draw))
  if (open) {
    group.position.lerp(scratch.set(0.015, -0.035, -0.11), open)
    scratchQ.setFromEuler(new Euler(-0.72 * open, 0, 0, 'YXZ'))
    group.quaternion.slerp(scratchQ, open * 0.82)
  }
}

export function createOwnHands(press: Press): OwnHandsRig {
  const root = new Group()
  root.name = 'own hands rig'

  const revolver = new Group(); revolver.name = 'revolver'
  const rifle = new Group(); rifle.name = 'rifle'
  root.add(revolver, rifle)

  const body = makeRevolverBody(press)
  const grip = makeRevolverGrip(press)
  const hammer = makeHammer(press)
  const trigger = makeTrigger(press)
  const cylinderBuilt = makeCylinder(press)
  const cylinder = new Group(); cylinder.name = 'cylinder'; cylinder.add(cylinderBuilt.mesh)
  const ejector = makeEjector(press)
  const flash = makeFlash(press)
  const smokeLeft = makeSmoke(press, -1)
  const smokeRight = makeSmoke(press, 1)
  revolver.add(body, grip, hammer, trigger, cylinder, ejector, flash, smokeLeft, smokeRight)
  flash.visible = smokeLeft.visible = smokeRight.visible = false
  flash.position.set(0, 0, -0.73)

  const rifleBuilt = makeRifle(press)
  const magazine = new Group(); magazine.name = 'magazine'; magazine.add(rifleBuilt.magazine)
  rifle.add(rifleBuilt.rifle, magazine)

  const leftSleeve = new Group(), rightSleeve = new Group(), leftHand = new Group(), rightHand = new Group()
  leftSleeve.name = 'left arm'; rightSleeve.name = 'right arm'; leftHand.name = 'left reaching hand'; rightHand.name = 'right firing hand'
  leftSleeve.add(makeSleeve(press, -1)); rightSleeve.add(makeSleeve(press, 1))
  const leftHandMesh = makeHand(press, -1), rightHandMesh = makeHand(press, 1)
  const leftFingers = new Group(), rightFingers = new Group()
  leftFingers.add(makeFingerSet(press, -1)); rightFingers.add(makeFingerSet(press, 1))
  leftHand.add(leftHandMesh, leftFingers); rightHand.add(rightHandMesh, rightFingers)
  const looseBuilt = makeLooseRounds(press)
  const loose = looseBuilt.mesh
  const bloodMesh = makeBlood(press)
  rightHand.add(bloodMesh)
  leftHand.add(loose)
  root.add(leftSleeve, rightSleeve, leftHand, rightHand)

  const takenCut = new Cut(press); takenCut.surface = tile.leaflet; takenCut.box('#b7a786', 0, 0, -0.09, 0.085, 0.055, 0.105)
  const taken = mesh(takenCut, 'plain cartridge box')
  leftHand.add(taken)
  taken.visible = false

  const muzzle = new Group(); muzzle.name = 'muzzle'; root.add(muzzle)

  const revolverChambers = cylinderBuilt.inner
  function updateChambers(chambers: readonly Chamber[]) {
    const statuses: Chamber[] = Array.from({ length: 6 }, (_, i) => chambers[i] ?? 'empty')
    const cylinderMesh = cylinderBuilt.mesh
    for (let i = 0; i < 6; i++) {
      const status = statuses[i]
      setPaint(cylinderMesh, revolverChambers[i]!.from, revolverChambers[i]!.to,
        status === 'live' ? brassBright : status === 'spent' ? '#343029' : steelBlack)
    }
  }
  function updateLoose(count: number) {
    for (let i = 0; i < looseBuilt.ranges.length; i++)
      setPaint(loose, looseBuilt.ranges[i]!.from, looseBuilt.ranges[i]!.to, i < Math.round(MathUtils.clamp(count, 0, 6)) ? brassBright : steelBlack)
  }
  function updateMagazine(rounds: number, holds: number) {
    const count = Math.round(MathUtils.clamp(rounds, 0, Math.max(0, holds)))
    for (let i = 0; i < rifleBuilt.rounds.length; i++)
      setPaint(rifleBuilt.magazine, rifleBuilt.rounds[i]!.from, rifleBuilt.rounds[i]!.to, i < count ? brassBright : steelBlack)
  }

  const gunBase = new Vector3()
  const gunQ = new Quaternion()
  const hipPoseQ = new Quaternion()
  const eyeQ = new Quaternion()
  const openQ = new Quaternion().setFromEuler(new Euler(-0.72, 0, 0, 'YXZ'))
  const handQ = new Quaternion()
  const sleeveQ = new Quaternion()
  const handPos = new Vector3()
  const target = new Vector3()
  const line = new Vector3()

  function pose(h: OwnHands) {
    const raised = ease(h.raised)
    const draw = ease(h.drawn)
    const open = ease(h.open)
    const active = h.gun
    const shot = h.shot === null ? 0 : h.shot < 0.6 ? 1 - ease(h.shot / 0.6) : 0
    const tremble = (h.hurt ? 0.0032 : 0.0016) * Math.sin(h.seconds * 43) + (h.hurt ? 0.0018 : 0.0008) * Math.sin(h.seconds * 71)

    curlFingers(rightFingers, active ? 1 : 0, 1)

    eyeQ.setFromEuler(new Euler(-h.aim.pitch, h.aim.yaw, 0, 'YXZ'))
    const gaitPhase = (2 * PI * h.walk.metres) / 0.8
    const gaitAmp = h.walk.pace === 'run' ? 0.040 : h.walk.pace === 'walk' ? 0.018 : h.walk.pace === 'crouch' ? 0.009 : 0.002
    const gaitSwing = Math.sin(gaitPhase) * gaitAmp
    const gaitBob = Math.sin(2 * gaitPhase) * gaitAmp * (h.walk.pace === 'run' ? 0.72 : 0.42)
    hipPoseQ.setFromEuler(new Euler(-0.28 + gaitBob * 0.8, -0.44 + gaitSwing * 0.8, 0.11 + gaitSwing * 0.45, 'YXZ'))
    gunQ.copy(hipPoseQ).slerp(eyeQ, raised)
    const eyeHeight = active === 'rifle' ? -0.176 : -0.084
    gunBase.set(0.285 + gaitSwing, -0.285 + gaitBob, -0.39 - (h.walk.pace === 'run' ? 0.035 : 0))
    if (h.walk.pace === 'crouch') gunBase.z += 0.065
    gunBase.lerp(zero.set(0, eyeHeight, 0), raised)
    if (open) gunQ.slerp(openQ, open * 0.75)
    // The rules own the line of sight at full raise.  Tremble belongs to the
    // wrists and hip carry, so it fades out before the front blade reaches zero.
    gunBase.x += tremble * (1 - raised)
    if (active === 'revolver') {
      rifle.visible = false; revolver.visible = true
      setGunPose(revolver, gunBase, gunQ, draw, shot, open)
    } else if (active === 'rifle') {
      revolver.visible = false; rifle.visible = true
      setGunPose(rifle, gunBase, gunQ, draw, shot, 0)
    } else {
      revolver.visible = rifle.visible = false
    }
    const gunVisible = Boolean(active) && draw > 0.0001
    if (!gunVisible) { revolver.visible = rifle.visible = false }

    // Revolver moving parts.  Trigger travel contributes a sixth of a turn and
    // lifts a resting hammer into the same cocked position as hammer=1.
    const pull = MathUtils.clamp(h.trigger, 0, 1)
    hammer.rotation.set(-0.48 * Math.max(MathUtils.clamp(h.hammer, 0, 1), pull), 0, 0, 'YXZ')
    trigger.rotation.set(-0.42 * pull, 0, 0, 'YXZ')
    cylinder.position.set(-0.15 * open, 0.002 * open, -0.30 + 0.10 * open)
    cylinder.quaternion.setFromEuler(new Euler(2 * PI * (h.turned + pull / 6), open * PI / 2, 0, 'YXZ'))
    ejector.position.z = -0.020 * (h.loading?.of === 'cases' ? ease(h.loading.share) : 0)
    const flashOn = active === 'revolver' && h.shot !== null && h.shot >= 0 && h.shot < 0.05
    flash.visible = flashOn
    const smoke = active === 'revolver' && h.shot !== null && h.shot >= 0.04 && h.shot < 0.76
    smokeLeft.visible = smokeRight.visible = smoke
    const smokeAmount = smoke ? Math.max(0.0001, 1 - ease((h.shot! - 0.04) / 0.72)) : 0.0001
    smokeLeft.scale.setScalar(smokeAmount); smokeRight.scale.setScalar(smokeAmount)
    smokeLeft.position.set(-0.018, 0.02, -0.73); smokeRight.position.set(0.018, 0.02, -0.73)

    // Rifle magazine is part of the same static mesh, only its ink and group
    // transform change as it is drawn for inspection.
    const mag = h.magazine
    const magOut = mag ? ease(mag.out) : 0
    updateMagazine(mag?.rounds ?? 0, mag?.holds ?? 12)
    magazine.position.set(-0.115 * magOut, -0.058 + 0.11 * magOut, -0.156 - 0.08 * magOut)
    magazine.rotation.set(0.25 * magOut, 0.18 * magOut, -0.65 * magOut, 'YXZ')

    updateChambers(h.chambers)
    updateLoose(h.loose)

    // Right hand closes around whichever gun is in use.  The local offsets are
    // eye-space and are transformed with the same eye pivot as the gun.
    if (active) {
      const rightLocal = active === 'revolver' ? scratch.set(0.004, -0.060, -0.235) : scratch.set(0.004, -0.010, -0.010)
      handPos.copy(rightLocal).applyQuaternion(gunQ).add(revolver.visible ? revolver.position : rifle.position)
      handQ.copy(gunQ).multiply(scratchQ.setFromEuler(new Euler(0.12, active === 'revolver' ? 0.24 : 0, active === 'revolver' ? -0.18 : 0, 'YXZ')))
      setTransform(rightHand, handPos, handQ, Math.max(0.0001, draw))
      sleeveQ.copy(handQ).multiply(scratchQ.setFromEuler(new Euler(0, 0, PI, 'YXZ')))
      setTransform(rightSleeve, handPos, sleeveQ, Math.max(0.0001, draw))
    } else {
      rightHand.scale.setScalar(0.0001); rightSleeve.scale.setScalar(0.0001)
    }

    // Left hand priority is inspection/loading, then magazine, then an explicit
    // reach, then support under a raised gun.  At the hip it leaves the frame.
    const hasReach = h.reach !== null
    let leftVisible = open > 0.001 || Boolean(h.loading) || magOut > 0.001 || hasReach || Boolean(h.took) || raised > 0.48
    let leftScale = hasReach && !active ? 1 : Math.max(0.0001, draw)
    if (hasReach) {
      const r = h.reach!
      target.set(r.at.x, r.at.y, r.at.z)
      const distance = target.length()
      if (distance > 0.68) target.multiplyScalar(0.68 / distance)
      const share = ease(r.share)
      line.set(-0.34, -0.37, -0.43).lerp(target, share)
      leftScale *= Math.max(0.0001, share)
      const done = r.done === null ? 0 : ease(r.done)
      if (r.grip === 'lever') line.y -= 0.78 * done / 7
      if (r.grip === 'wheel') line.x += 0.035 * Math.sin(done * 2 * PI)
      line.x += (0.0025 + 0.004 * r.strain + (h.hurt ? 0.003 : 0)) * Math.sin(h.seconds * 39)
      line.y += (0.0025 + 0.004 * r.strain + (h.hurt ? 0.003 : 0)) * Math.sin(h.seconds * 53)
      handPos.copy(line)
      handQ.setFromEuler(new Euler(r.grip === 'lever' ? -0.9 * done : r.grip === 'take' ? -0.8 : 0.1, r.grip === 'wheel' ? done * 2 * PI : 0, r.grip === 'press' ? -0.6 : -0.25, 'YXZ'))
      if (r.done !== null) leftScale *= 1 + 0.025 * done
      curlFingers(leftFingers, done, -1)
    } else if (magOut > 0.001) {
      handPos.copy(magazine.position).add(rifle.position)
      handQ.copy(rifle.quaternion).multiply(scratchQ.setFromEuler(new Euler(-0.5, 0.1, 0.3, 'YXZ')))
      curlFingers(leftFingers, 0.55, -1)
    } else if (active) {
      const supportLocal = active === 'revolver' ? scratch.set(-0.055, -0.050, -0.43) : scratch.set(-0.060, -0.005, -0.27)
      handPos.copy(supportLocal).applyQuaternion(gunQ).add(revolver.visible ? revolver.position : rifle.position)
      handQ.copy(gunQ).multiply(scratchQ.setFromEuler(new Euler(0.1, -0.18, 0.34, 'YXZ')))
      curlFingers(leftFingers, raised, -1)
    } else {
      handPos.set(-0.34, -0.38, -0.43); handQ.identity(); leftVisible = false
      curlFingers(leftFingers, 0, -1)
    }
    if ((open > 0.001 || Boolean(h.loading)) && active === 'revolver') {
      const inspectionPos = scratch.copy(new Vector3(-0.20, -0.045, -0.24)).applyQuaternion(revolver.quaternion).add(revolver.position)
      const inspectionQ = scratchQ.copy(revolver.quaternion).multiply(new Quaternion().setFromEuler(new Euler(-0.12, -0.7, 0.25, 'YXZ')))
      handPos.lerp(inspectionPos, open)
      handQ.slerp(inspectionQ, open)
      curlFingers(leftFingers, h.loading?.of === 'round' ? ease(h.loading.share) : 0.18, -1)
    }
    if (h.took) {
      const back = ease(MathUtils.clamp(h.took.seconds / 0.7, 0, 1))
      handPos.lerp(scratch.set(-0.30, -0.22, -0.40), back)
      taken.visible = h.took.what === 'box'
      loose.visible = h.took.what === 'rounds'
      if (h.took.seconds >= 0.7) leftVisible = false
    } else taken.visible = false
    setTransform(leftHand, handPos, handQ, leftVisible ? leftScale : 0.0001)
    sleeveQ.copy(handQ).multiply(scratchQ.setFromEuler(new Euler(0, 0, PI, 'YXZ')))
    setTransform(leftSleeve, handPos, sleeveQ, leftVisible ? leftScale : 0.0001)
    loose.visible = h.took
      ? h.took.what === 'rounds' && h.took.seconds < 0.7
      : (open > 0.01 || Boolean(h.loading))

    // Loose rounds are in the left palm, while the chamber inspection stays at
    // the eye.  Loading one round lifts that palm towards the selected chamber.
    loose.position.set(0.016, 0.006, -0.055)
    if (h.loading?.of === 'round') {
      const seat = MathUtils.clamp(h.loading.chamber, 0, 5)
      loose.position.lerp(scratch.set(0, 0.035, -0.13 - seat * 0.002), ease(h.loading.share))
      loose.scale.setScalar(1)
    } else if (h.loading?.of === 'cases') {
      const eject = ease(h.loading.share)
      loose.position.y -= 0.38 * eject
      loose.rotation.z = 2.4 * eject
      loose.scale.setScalar(Math.max(0.0001, 1 - eject))
    } else loose.scale.setScalar(1)
    bloodMesh.visible = h.hurt

    const activeGroup = revolver.visible ? revolver : rifle.visible ? rifle : null
    if (activeGroup) {
      const localMuzzle = new Vector3(0, 0, activeGroup === revolver ? -0.73 : -0.75).applyQuaternion(activeGroup.quaternion)
      muzzle.position.copy(activeGroup.position).add(localMuzzle)
      muzzle.quaternion.copy(activeGroup.quaternion)
      muzzle.rotateY(PI)
    } else {
      muzzle.position.set(0, -1, 0); muzzle.scale.setScalar(0.0001)
    }
    if (activeGroup) muzzle.scale.setScalar(1)
  }

  function dispose() {
    const geometries = new Set<import('three').BufferGeometry>()
    root.traverse((o) => {
      if ((o as Object3D & { geometry?: import('three').BufferGeometry }).geometry) geometries.add((o as Object3D & { geometry: import('three').BufferGeometry }).geometry)
    })
    for (const geometry of geometries) geometry.dispose()
  }

  updateChambers(['empty', 'empty', 'empty', 'empty', 'empty', 'empty'])
  pose({ gun: null, drawn: 0, raised: 0, aim: { yaw: 0, pitch: 0 }, hammer: 0, trigger: 0, turned: 0, chambers: [], shot: null, open: 0, loading: null, loose: 0, magazine: null, reach: null, took: null, walk: { metres: 0, pace: 'still' }, seconds: 0, hurt: false })
  return { root, muzzle, pose, dispose }
}
