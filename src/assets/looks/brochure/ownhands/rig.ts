import { Euler, Group, type Mesh, Matrix4, type Object3D, Quaternion, type Vector3 } from 'three'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { BINDING, LAMP, OWN_ROLL, PEN_OUT, tookFor } from '../../../../core/data/ownHands.ts'
import { Cut, PI, random, tau, tile, type Press, type V } from '../ink.ts'
import { createHand as drawnHand } from './drawnHand.ts'
import { blend, HAND, SKIN, type HandMesh, type HandPose } from './hand.ts'
import { hold, inHand, opened, turnedSo, wristAt } from './hold.ts'
import { between, clamp, DOWN, hangOpen, held, inChamber, leftAtCylinder, muzzleUp, palmed as palmedRounds, rodAt, ROUND, ROUND_SIZE, smooth, turnOf, v, type AtCylinder, type Hang, type Wrist } from './loading.ts'
import { createRevolver, CYLINDER, HAMMER, MUZZLE, OPENS, ROD, SIGHT_LINE, TRIGGER } from './revolver.ts'
import { atPaper, cutFolded, cutPen, penShare } from './pen.ts'
import { onHisArm, onWheel, reaching } from './reaching.ts'
import { createPieces, cutCarton, cutCase, cutRound, cutTreat } from './rounds.ts'
import { createRifle, RIFLE } from './rifle.ts'
import { BOTTLE, cutBottle } from './bottle.ts'
import { cutLamp, STRAP } from './lamp.ts'

/**
 * lane/no-screen, 2026-12-22 (R237, R238): your own two hands and the gun in them, posed each frame from shares (`OwnHands`): nothing is a
 * clip, so anything can turn into anything else half way. Eye space: x right, y up, -z ahead, the eye at the origin.
 *
 * The right hand goes with the gun. The left goes where it is wanted most: to the open cylinder, the magazine, a thing it can use, what
 * it has just picked up, or over the right hand at the eye; and it eases from one to the next, so that it is one hand.
 */
export interface OwnHandsRig {
  readonly root: Object3D
  readonly muzzle: Object3D
  /** The free hand and its sleeve, with what it has torn out: whoever draws them may let the world hide them (R447). */
  readonly free: readonly Mesh[]
  /** His left hand, and the round between its fingers in the hand's own frame (null: none is): for whoever measures. */
  readonly leftHand: { readonly hand: HandMesh; readonly round: () => Matrix4 | null }
  /** The six as the star has them now, in the order of `OwnHands.chambers`, the root's own space: where fired cases fall from. */
  readonly starred: readonly Matrix4[]
  /** `seconds` since the last pose: what the left hand and the swing of the gun have had to move in (0: at once). */
  pose(h: OwnHands, seconds?: number): void
  dispose(): void
}

/** `k` of the way from the first through the second to the third. */
const through = (k: number, a: HandPose, b: HandPose, c: HandPose): HandPose => (k < 0.5 ? blend(a, b, 2 * k) : blend(b, c, 2 * k - 1))
const mix = (a: Hang, b: Hang, k: number): Hang => ({ at: a.at.clone().lerp(b.at, k), turn: a.turn.clone().slerp(b.turn, k) })

/** The sights' line on the middle of the view, the rear sight this far from the eye. */
const EYE = { pistol: 0.4, rifle: 0.29 } as const
/** High and far enough out that the hand on it is in the frame with it. */
const HIP: Hang = { at: v(0.196, -0.158, -0.43), turn: turnOf(0.07, 0.37, 0.07) }
const HIP_RIFLE: Hang = { at: v(0.185, -0.168, -0.43), turn: turnOf(0.03, 0.42, -0.06) }
/** The rifle put down to the right, and its magazine held up before the eye, its slot to it. */
/**
 * Crouched: how far the gun comes in, down and over, on top of where it hangs. The revolver goes over to the right, its cylinder, its guard and his hand on it still to be seen: laid over to the left it showed its rib alone, and
 * was taken for another gun (look from outside, version 336).
 */
const CROUCHED: Readonly<Record<'pistol' | 'rifle', { readonly at: readonly [number, number, number]; readonly turn: readonly [number, number, number] }>> = {
  pistol: { at: [-0.075, 0.012, 0.045], turn: [-0.12, 0.2, -0.3] },
  rifle: { at: [-0.065, -0.015, 0.05], turn: [-0.08, 0.1, 0.5] },
}
/**
 * The owner, 2026-12-27: "Fix clipping." With a wall before him, or his left arm across him to a wheel, he draws the gun in: its muzzle up by his right shoulder, where he still sees that he has it. From how much room before his eye on he begins to, at the
 * hip and at the eye, and by how much less he has it in, metres: nothing of it is farther out than a man standing against a wall has room.
 */
const DRAWN_IN: Readonly<Record<'pistol' | 'rifle', Hang & { readonly from: readonly [hip: number, eye: number]; readonly by: number }>> = {
  pistol: { at: v(0.178, -0.158, -0.272), turn: turnOf(1.27, 0.24, 0.1), from: [0.92, 0.76], by: 0.42 },
  rifle: { at: v(0.235, -0.24, -0.24), turn: turnOf(1.3, 0.2, 0.12), from: [1.36, 1.12], by: 0.62 },
}
/** Across him: from where his hand goes to, metres to his right, to where the gun is wholly out of its way. */
const ACROSS = { from: -0.12, to: 0.1 } as const
/** And with his hand gone out to what is on his right, a jeep's door or a rack, the gun goes down beside him, its muzzle to the ground: up by his shoulder it stood before the very hand that tells him of E (2026-12-27). */
const TO_RIGHT = { from: 0.05, to: 0.17 } as const
const LOWERED: Readonly<Record<'pistol' | 'rifle', Hang>> = { pistol: { at: v(0.3, -0.42, -0.3), turn: turnOf(-0.75, 0.3, 0.1) }, rifle: { at: v(0.33, -0.5, -0.32), turn: turnOf(-0.6, 0.35, 0.1) } }
const TIPPED: Hang = { at: v(0.215, -0.185, -0.45), turn: turnOf(0.1, 0.5, -0.5) }
const MAGAZINE = { at: v(-0.035, -0.022, -0.29), turn: turnOf(0.12, 0.16, -0.16) } as const

/** His hand is at the rifle's magazine by so much of the way out, and only then it leaves its well. */
const COMES_TO_IT = 0.3
/** The hammer cocked draws the trigger so far with it. */
const COCKS = 0.45
/** His own side of the arm he binds, eye space; and how far round from there he takes the roll before he lets it go behind, radians. */
const HIS_SIDE = v(-0.5, -0.62, 0.5), PASSES = 1.3
/** The thumb is on the latch till the cylinder is out so far of its way. */
const LATCH = 0.12
/** The most his free hand goes from one thing to another, metres a second. */
const FREE_HAND = 3.4
/** The most the muzzle goes up or down, shares of the way a second. */
const TIPS = 6.5
/** The gun drawn in and out again, shares of the way a second. */
const IN = 5

/** A hand that shakes, a unit each way at the most. */
const shaking = (s: number, k: number): Vector3 => v((Math.sin(s * 57 + k) + Math.sin(s * 41 + 3 * k)) / 2, (Math.sin(s * 63 + 1.7 * k) + Math.sin(s * 37 + k + 2)) / 2, 0)

/** An arm's length, wrist from the eye, at most. */
const ARM = 0.52

/** Out of the frame, by the coat. */
/** Where the right hand comes from without a gun in it. */
const AWAY = held(v(0.24, -0.42, -0.2), v(-0.25, 0.55, -0.8), v(-0.8, 0.1, 0.3), HAND.rest)

const JACKET = { cloth: '#17242b', fold: '#121d23', cuff: '#24363e', edge: '#3b4f57' } as const

/** R381: the hand lamp by its strap in his left hand, its glass ahead; and held up as he has just found it: where the middle of its strap is. It hangs as it is heavy, and the hand is where that has it. */
const LAMP_OUT = v(-0.205, -0.112, -0.485), LAMP_FOUND = v(-0.075, -0.03, -0.455)
/** His hand by the strap of a lamp that hangs there, turned so. */
const byStrap = (strap: Vector3, turn: Quaternion): Wrist => wristAt(hold('lamp'), new Matrix4().compose(strap.clone().sub(v(0, STRAP, 0).applyQuaternion(turn)), turn, ONE))
const ONE = v(1, 1, 1)

/** His hand round a feeding bottle (R433) that lies along `to`, its middle there, his wrist on the side of `from`. */
const roundBottle = (middle: Vector3, to: Vector3, from: Vector3): Wrist => {
  const h = hold('bottle'), turn = turnedSo(v(0, 1, 0), v(h.at.x, 0, h.at.z), to, from)
  return wristAt(h, new Matrix4().compose(middle.clone().sub(v(0, BOTTLE.grip, 0).applyQuaternion(turn)), turn, ONE))
}
/** As he carries it; and with its teat at a place and pointing a way (eye space), the hand under it. */
const BOTTLE_CARRIED = roundBottle(v(-0.15, -0.15, -0.47), v(0.08, 1, 0.06), v(-0.95, -0.1, 0.45))
function bottleOut(at: { readonly x: number; readonly y: number; readonly z: number }, way: { readonly x: number; readonly y: number; readonly z: number }): Wrist {
  const to = v(way.x, way.y, way.z).normalize()
  return roundBottle(v(at.x, at.y, at.z).addScaledVector(to, BOTTLE.grip - BOTTLE.high), to, v(-0.3, -1, 0.5))
}
/** What lies in his open hand, or in his fist: its own frame in the hand's. */
const IN_HAND = { lamp: inHand(hold('lamp')), bottle: inHand(hold('bottle')), carton: inHand(hold('carton')), roll: inHand(hold('roll')), treat: inHand(hold('treat')), wires: inHand(hold('bar13')) } as const
/** The dressing in his open hand is drawn so much larger than it is wound: it is to be known for what it is. */
const ROLL_SHOWN = 1.41
/** What he has taken, before his eyes, his palm up. */
const SHOWN = held(v(-0.085, -0.17, -0.33), v(0.55, 0.42, -0.72), v(0.05, 0.92, 0.42), HAND.cup)

/** How long a sleeve is cut, metres. */
const SLEEVE = 0.62

/** Your coat's arm, its wrist at the origin and the elbow along +Y. */
export function sleeve(press: Press): Mesh {
  const m = new Cut(press)
  m.surface = tile.enamel
  // Wrist at y 0, elbow at 0.36 and the arm on past it, out of the frame however far you lean: a turned-back cuff, wet folds.
  // Heavy wet cloth: it lies in folds across the arm, deep at the elbow, each a little askew; dark in the furrows, but not all the way round.
  const dice = random(23)
  const folds = [[0.052, 0.0325, 0.0285], [0.066, 0.0365, 0.0325], [0.082, 0.033, 0.0295], [0.1, 0.0378, 0.034], [0.114, 0.0345, 0.0315], [0.14, 0.0405, 0.0365], [0.158, 0.0375, 0.0345], [0.19, 0.0435, 0.04], [0.21, 0.0405, 0.038], [0.27, 0.0475, 0.0445], [0.36, 0.0525, 0.0495], [SLEEVE, 0.06, 0.057]] as const
  m.lathe((i, j) => (j === 1 ? JACKET.edge : j < 4 ? JACKET.cuff : j % 2 === 0 && dice() > 0.3 ? JACKET.fold : JACKET.cloth), [
    [-0.007, 0.0285, 0.0225], [-0.0055, 0.0335, 0.0275], [0.001, 0.0355, 0.0295], [0.03, 0.036, 0.031], [0.034, 0.0322, 0.028],
    ...folds.map(([y, x, z], k): [number, number, number, number, number] => [y, x, z, 0.0016 * Math.sin(k * 2.4), 0.0014 * Math.cos(k * 1.7)]),
  ], 11)
  const mesh = roundedOff(m.finish(false), 0.55)
  mesh.frustumCulled = false
  return mesh
}

/**
 * 537 (playtest far-11, 2026-12-27: "the bandage goes OVER the sleeve: that I did not believe quite"): his own forearm, in the sleeve's frame. In the sleeve while that is down, and bare below it as that is pushed up,
 * so far, `PUSHED`: where he was bitten, and under the cloth he winds.
 */
const PUSHED = 0.124
/** Light runs round it as it does round his hand: at every place one way for all the facets that meet there, `soft` of it. */
function roundedOff(mesh: Mesh, soft = 1): Mesh {
  const at = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal'), sums = new Map<string, Vector3>(), key = (i: number): string => `${at.getX(i).toFixed(5)},${at.getY(i).toFixed(5)},${at.getZ(i).toFixed(5)}`
  for (let i = 0; i < at.count; i++) { const k = key(i), sum = sums.get(k) ?? v(0, 0, 0); sums.set(k, sum.add(v(normal.getX(i), normal.getY(i), normal.getZ(i)))) }
  for (let i = 0; i < at.count; i++) { const n = v(normal.getX(i), normal.getY(i), normal.getZ(i)).lerp(sums.get(key(i))!.clone().normalize(), soft).normalize(); normal.setXYZ(i, n.x, n.y, n.z) }
  return mesh
}
function forearm(press: Press): Mesh {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.lathe(SKIN.skin, [[0.012, 0.0255, 0.0178], [0.03, 0.0262, 0.0195], [0.055, 0.0272, 0.0225], [0.09, 0.029, 0.026], [0.14, 0.0305, 0.0265], [0.16, 0.0285, 0.0245]], 12)
  // Teeth: two rows of them, across it, on the side he sees as he holds it before him.
  m.surface = tile.enamelRed
  for (const [y, a] of [[0.056, 5.19], [0.066, 5.59], [0.062, 5.99], [0.088, 5.29], [0.096, 5.74], [0.09, 6.19]] as const) m.at([Math.sin(a) * 0.0288, y, Math.cos(a) * 0.0256], a, () => m.tri('#7c100b', [-0.004, 0.006, 0.0008], [0.004, 0.007, 0.0008], [0.001, -0.011, 0.0008]))
  const mesh = m.finish(false)
  mesh.frustumCulled = false
  return roundedOff(mesh)
}

/** Blood on the back of a hand (`skin`, as it lies open) and on a cuff, once you are hurt. */
function smears(press: Press, skin: Mesh): { hand: Mesh; cuff: Mesh } {
  const at = skin.geometry.getAttribute('position')
  /** On the skin of its back over that place of it. */
  const on = (x: number, y: number): V => {
    let z = 0
    for (let i = 0; i < at.count; i += 3) {
      const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((k) => [at.getX(i + k), at.getY(i + k)]) as [number, number, number, number, number, number], whole = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / whole, w = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / whole
      if (u >= 0 && w >= 0 && u + w <= 1) z = Math.min(z, at.getZ(i) * u + at.getZ(i + 1) * w + at.getZ(i + 2) * (1 - u - w))
    }
    return [x, y, z - 0.0005]
  }
  const h = new Cut(press)
  h.surface = tile.enamelRed
  const splash = (m: Cut, points: readonly V[], colour: string) => { for (let i = 1; i < points.length - 1; i++) m.tri(colour, points[0]!, points[i]!, points[i + 1]!) }
  // Run down between the long bones from the knuckles, as it dried.
  for (const [x, y, w, long, ink] of [[0.019, 0.074, 0.007, 0.046, '#a01710'], [0.006, 0.066, 0.005, 0.03, '#8c130d'], [-0.013, 0.07, 0.0065, 0.05, '#7c100b']] as const) {
    const across = [-1, 0, 1].map((k) => k * w), down = [0, 0.3, 0.65, 1]
    for (let r = 1; r < down.length; r++) for (let c = 1; c < 3; c++) {
      const p = (i: number, j: number): V => on(x + across[j]! * (1 - 0.55 * down[i]!) + 0.003 * Math.sin(5 * down[i]! + x * 400), y - long * down[i]!)
      splash(h, [p(r - 1, c - 1), p(r - 1, c), p(r, c), p(r, c - 1)], ink)
    }
  }
  const c = new Cut(press)
  c.surface = tile.enamelRed
  for (const [y, a, w] of [[0.03, 2.6, 0.02], [0.05, 3.3, 0.026], [0.085, 2.9, 0.018]] as const) c.at([Math.sin(a) * 0.041, y, Math.cos(a) * 0.038], a, () => splash(c, [[-w / 2, -0.012, 0.001], [w / 2, -0.008, 0.001], [w / 3, 0.02, 0.001], [-w / 3, 0.013, 0.001]], '#8f140d'))
  return { hand: h.finish(false), cuff: c.finish(false) }
}

/**
 * R333: a dressing round the right forearm (537: on his skin, the sleeve pushed up), where the blood is (R372: it was the left), one long strip wound from the wrist toward the elbow, each turn half over the last. In the sleeve's own frame (elbow along +Y);
 * drawn as far as it has been wound (BINDING, src/core/data/ownHands.ts).
 */
const WRAP = { turns: 4, sides: 14, from: 0.052, to: 0.122, wide: 0.03 } as const
const wrapAt = (share: number, over = 0): V => {
  const a = 4.43 + tau * WRAP.turns * share, y = WRAP.from + (WRAP.to - WRAP.from) * share, on = Math.max(0, Math.min(1, (y - 0.03) / 0.08)), lies = 0.0014 + 0.0018 * share + over
  // As thick as his arm is there, wider than deep, and a little more with every turn.
  return [Math.sin(a) * (0.0262 + 0.0036 * on + lies), y + 0.0012 * Math.sin(a * 1.6 + 2), Math.cos(a) * (0.0195 + 0.0063 * on + lies)]
}
function dressing(press: Press): { strip: Mesh; roll: Mesh } {
  const m = new Cut(press)
  m.surface = tile.enamel
  const n = WRAP.turns * WRAP.sides, half = WRAP.wide / 2
  for (let i = 0; i < n; i++) {
    const [a, b] = [wrapAt(i / n), wrapAt((i + 1) / n)]
    const at = (p: V, up: number): V => [p[0], p[1] + up, p[2]]
    // Each turn's edge toward the wrist lies in shadow over the last; and what comes through the second and the third.
    const [turn, side] = [Math.floor(i / WRAP.sides), i % WRAP.sides]
    const soaked = turn === 1 && (side === 2 || side === 3) ? '#8f3a2e' : (turn === 1 && (side === 1 || side === 4)) || (turn === 2 && (side === 2 || side === 3)) ? '#b9806c' : null
    m.quad('#5f5b4e', at(a, -half), at(b, -half), at(b, -half * 0.74), at(a, -half * 0.74))
    m.quad(soaked ?? (i % 3 ? '#d6d0bb' : '#c8c1a9'), at(a, -half * 0.74), at(b, -half * 0.74), at(b, half), at(a, half))
  }
  const strip = roundedOff(m.finish(false))
  strip.frustumCulled = false
  const c = new Cut(press)
  c.surface = tile.enamel
  // White and with its red cross on it, on whichever side he holds it: by the night's light it had been a grey stone in his hand (2026-12-26).
  // 594 (day-6, 2026-12-27: "a red hole in my palm"): larger, its turns to be seen at its ends, its last length hanging loose, and the cross small on it.
  c.lathe((i, j) => (j === 1 ? (i % 2 ? '#fffdf2' : '#ece6d2') : '#d8d1ba'), [[-0.0241, 0.001, 0.001], [-0.024, 0.027, 0.027], [0.024, 0.027, 0.027], [0.0241, 0.001, 0.001]], 12, false)
  for (const end of [-1, 1]) for (const [r, ink] of [[0.021, '#a79f86'], [0.0165, '#efe9d6'], [0.011, '#a79f86'], [0.0065, '#efe9d6']] as const) c.at([0, end * (0.0243 + 0.0002 * (0.021 - r) * 100), 0], 0, () => c.disc(ink, 0, 0, 0, r, r, 9), 1, 0, end === 1 ? 0 : PI)
  c.box('#f7f1de', 0.03, 0, -0.0262, 0.066, 0.045, 0.0022)
  c.at([0.062, 0, -0.0262], 0, () => c.box('#e6dfc8', 0.012, 0, 0.007, 0.0022, 0.045, 0.016))
  for (let k = 0; k < 2; k++) c.at([0, 0, 0], k * PI, () => { c.box('#d5301f', 0, 0, 0.0262, 0.015, 0.005, 0.003); c.box('#d5301f', 0, 0, 0.0262, 0.005, 0.015, 0.003) })
  const roll = c.finish(false)
  roll.frustumCulled = false
  return { strip, roll }
}

/**
 * The shot's own light, seen from behind the gun: a ball of burning gas torn off the muzzle, white in the middle and gone to a dirty red at its
 * edge, no side of it like another. (It had rays, all round: a sun in a comic.)
 */
function burst(press: Press): Mesh {
  const m = new Cut(press)
  m.surface = tile.lens
  const dice = random(71)
  const lumps = Array.from({ length: 5 }, () => [dice() * tau, 0.35 + 0.65 * dice(), 2 + Math.floor(dice() * 3)] as const)
  const n = 22
  const rag = (a: number): number => 1 + 0.26 * lumps.reduce((sum, [at, much, k]) => sum + (much * Math.sin(k * a + at)) / 2, 0)
  // Each ring stands a little off the one outside it, up and to the right, where the gas goes.
  const ball = (r: number, colour: string, z: number, off: number): void => {
    const jag = Array.from({ length: n }, () => 0.86 + 0.28 * dice())
    const p = (k: number): V => {
      const a = (tau * k) / n
      const q = r * rag(a) * jag[k % n]!
      return [Math.sin(a) * q + off, Math.cos(a) * q * 0.9 + off * 1.4, z]
    }
    for (let i = 0; i < n; i++) m.tri(colour, [off, off * 1.4, z + 0.001], p(i + 1), p(i))
  }
  ball(0.088, '#351207', 0, 0.012)
  ball(0.075, '#7a2d0e', 0.002, 0.009)
  ball(0.058, '#c9661a', 0.004, 0.006)
  ball(0.042, '#ffbf5c', 0.006, 0.003)
  ball(0.027, '#fff7df', 0.008, 0)
  const mesh = m.finish(false)
  mesh.frustumCulled = false
  return mesh
}

/** Smoke: five torn scraps that drift up from the muzzle and the gap, thinning. */
function smoke(press: Press) {
  return createPieces(press, 6, (m) => {
    m.surface = tile.breath
    const n = 7
    for (let i = 0; i < n; i++) {
      const p = (k: number): V => { const a = (tau * k) / n; const r = 0.03 * (0.75 + 0.25 * Math.sin(k * 2.3)); return [Math.sin(a) * r, Math.cos(a) * r, 0] }
      m.tri('#8b928e', [0, 0, 0], p(i + 1), p(i))
    }
  })
}

/** R447: a fistful of wires: along x through the fist (hold.ts `bar13`), and out of it on both sides every way, their ends bright where they tore. */
function handful(press: Press): Mesh {
  const m = new Cut(press), rand = random(19), inks = ['#c33b2c', '#d9b13a', '#3f7fa8', '#d8d2bb', '#4f8a4e', '#20272b', '#c33b2c', '#8a8f86']
  for (let i = 0; i < 15; i++) {
    const s = i % 2 ? 1 : -1, turned = tau * rand(), off = 0.0085 * Math.sqrt(rand()), y = Math.sin(turned) * off, z = Math.cos(turned) * off, long = 0.07 + 0.11 * rand(), ink = inks[i % inks.length]!
    const a: V = [-0.044 * s, y, z], e: V = [s * 0.044, y * 0.8, z * 0.8], b: V = [s * (0.062 + 0.4 * long), 0.05 * (rand() - 0.4), 0.05 * (rand() - 0.5)], c: V = [s * (0.05 + long), b[1] + 0.09 * (rand() - 0.65), b[2] + 0.09 * (rand() - 0.3)]
    m.beam(ink, a, e, 0.0052)
    m.beam(ink, e, b, 0.0058)
    m.beam(ink, b, c, 0.0058)
    m.surface = tile.interlock
    m.beam('#f0a060', c, [c[0] + s * 0.013, c[1] - 0.006 + 0.012 * rand(), c[2] + 0.004], 0.0034)
    m.surface = tile.enamel
  }
  const mesh = m.finish(false)
  mesh.name = 'torn wires'
  mesh.frustumCulled = mesh.visible = false
  return mesh
}
/** When they have been looked at, when his fingers open, and when the hand has gone back down, seconds since they came out. */
const TORN = { up: 0.34, lets: 1.55, gone: 2.5, falls: 4.4 } as const

/** `make`: another drawing of a hand on the same bones, for whoever compares them. */
export function createHands(press: Press, make: (press: Press, side: 1 | -1) => HandMesh = drawnHand): OwnHandsRig {
  const root = new Group()
  root.name = 'own hands'
  // All that points where the gun points turns about the eye in this.
  const aimed = new Group()
  root.add(aimed)
  const revolver = createRevolver(press)
  const rifle = createRifle(press)
  aimed.add(revolver.gun, rifle.gun)
  root.add(rifle.magazine)
  const muzzle = new Group()
  muzzle.name = 'muzzle'
  root.add(muzzle)
  const flash = burst(press)
  const gap = burst(press)
  flash.name = 'flash'
  gap.name = 'gap flash'
  aimed.add(flash, gap)
  const haze = smoke(press)
  haze.mesh.name = 'smoke'
  root.add(haze.mesh)

  const right = make(press, 1), left = make(press, -1)
  right.mesh.name = 'right hand'
  left.mesh.name = 'left hand'
  // 537: his right arm is bare to the elbow while it is dressed, and stays so: the coat's sleeve is pushed up over it.
  const bare = forearm(press), coat = sleeve(press), arm_ = new Group()
  arm_.add(bare, coat)
  const cuffs = [arm_, sleeve(press)] as const
  coat.name = 'right sleeve'
  bare.name = 'right forearm'
  cuffs[1].name = 'left sleeve'
  right.write(HAND.flat)
  const blood = smears(press, right.mesh)
  right.mesh.add(blood.hand)
  coat.add(blood.cuff)
  const wrap = dressing(press)
  wrap.strip.name = 'dressing'
  const wrapped = wrap.strip.geometry.getAttribute('position').count
  cuffs[0].add(wrap.strip)
  root.add(right.mesh, left.mesh, ...cuffs, wrap.roll)
  const palmed = createPieces(press, 6, cutRound)
  const inFingers = createPieces(press, 1, cutRound)
  const fired = createPieces(press, 6, cutCase)
  const carton = createPieces(press, 1, cutCarton)
  const cake = createPieces(press, 1, cutTreat)
  const penned = createPieces(press, 1, cutPen), folded = createPieces(press, 1, cutFolded)
  for (const [piece, name] of [[palmed, 'rounds in his palm'], [inFingers, 'round in his fingers'], [fired, 'fired cases'], [carton, 'carton'], [cake, 'treat'], [penned, 'pen'], [folded, 'folded map']] as const) piece.mesh.name = name
  wrap.roll.name = 'roll'
  root.add(palmed.mesh, inFingers.mesh, fired.mesh, carton.mesh, cake.mesh, penned.mesh, folded.mesh)
  const wires = handful(press)
  root.add(wires)
  const lamps = [false, true].map((burns) => {
    const m = new Cut(press)
    cutLamp(m, burns)
    const mesh = m.finish(false)
    mesh.name = burns ? 'hand lamp, lit' : 'hand lamp'
    mesh.frustumCulled = mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const bottles = Array.from({ length: BOTTLE.parts + 1 }, (_, parts) => {
    const m = new Cut(press)
    cutBottle(m, parts)
    const mesh = m.finish(false)
    mesh.name = 'bottle'
    mesh.frustumCulled = mesh.visible = false
    root.add(mesh)
    return mesh
  })

  /** The gun's swing and what goes with it, from frame to frame. */
  let upWas = 0, nerves = 0, inWas = 0, downWas = 0, loaded = false
  /** Each hand as it goes from one thing it is at to the next: exactly where that has it, but for how far off it was as it began, which goes to nothing in a moment. So it is on what it holds, and never jumps. */
  const moves = { left: createGoing(), right: createGoing() }
  let lampWas = false, shutNow = 0, inHandWas = 0
  /** The rounds he had in his hand as he left the cylinder: they go to the coat with it. */
  let took_: { readonly n: number; readonly fingers: Matrix4 | null } = { n: 0, fingers: null }
  const lag = v(0, 0, 0)

  const place = (mesh: Object3D, w: Wrist): void => {
    mesh.position.copy(w.at)
    mesh.quaternion.copy(w.turn)
  }
  /** Bends a hand at its wrist to where its arm comes from, and lays the sleeve on that; `strains`: how the arm shakes. */
  const wear = (hand: HandMesh, coat: Object3D, w: Wrist, side: 1 | -1, from: Vector3 | null = null, strains = 0): void => {
    const s = seconds_, arm = armOf(w, side, from).add(v(Math.sin(s * 41) + Math.sin(s * 27 + 2), Math.sin(s * 47 + 1) + Math.sin(s * 23), 0).multiplyScalar(strains * 1.6)).normalize(), own = arm.clone().applyQuaternion(w.turn.clone().invert())
    hand.write(w.pose, own)
    place(hand.mesh, w)
    coat.position.copy(w.at)
    // As flat as the wrist is, and the same way.
    coat.quaternion.copy(w.turn).multiply(new Quaternion().setFromUnitVectors(v(0, -1, 0), own)).multiply(HALF_ROUND)
    coat.scale.y = Math.max(1, ((from ?? shoulderOf(side)).distanceTo(w.at) + 0.05) / SLEEVE)
  }
  let seconds_ = 0

  const starred = Array.from({ length: 6 }, () => new Matrix4())

  return {
    root,
    muzzle,
    free: [left.mesh, cuffs[1], wires],
    starred,
    leftHand: { hand: left, round: () => (inFingers.mesh.visible ? took_.fingers : null) },
    pose(h, seconds = 0) {
      const gunned = h.gun !== null && h.drawn > 0.001
      const pistol = h.gun === 'revolver'
      const up = smooth(h.raised)
      const open = smooth(pistol ? h.open : 0)
      const mag = pistol || h.magazine === null ? 0 : smooth(h.magazine.out)
      const s = h.seconds
      seconds_ = s

      // ---- the walk under it
      const { metres, pace } = h.walk
      const step = (tau * metres) / 1.6
      const how = pace === 'run' ? 1 : pace === 'walk' ? 0.42 : pace === 'crouch' ? 0.26 : 0
      const loose = (1 - 0.86 * up) * (1 - 0.8 * open)
      const sway = v(Math.sin(step) * 0.017 * how, -Math.abs(Math.cos(step)) * 0.02 * how - (pace === 'run' ? 0.05 : 0), 0).multiplyScalar(loose)
      const breath = Math.sin((s * tau) / 4.1) * 0.0022 * loose
      const shiver = ((h.hurt ? 0.0024 : 0.0006) * (Math.sin(s * 51) + Math.sin(s * 37 + 1)) / 2) * (1 - up * 0.7)

      // ---- where the gun hangs
      const hip = pistol ? HIP : HIP_RIFLE
      const line = pistol ? SIGHT_LINE : RIFLE.sightLine
      const eye: Hang = { at: v(0, -line, -(pistol ? EYE.pistol : EYE.rifle)), turn: turnOf(0, 0, 0) }
      let hang = mix(hip, eye, up)
      // A tired arm: on the way it dips and rolls a little under the weight, and comes up to the line from below.
      const way = Math.sin(PI * up)
      hang.at.y -= 0.022 * way
      hang.turn.multiply(turnOf(-0.1 * way, 0, 0.05 * way))
      if (pistol && open > 0) {
        // Whatever he leaves off, the muzzle comes down and is not down.
        upWas = seconds <= 0 || h.open < 0.02 ? muzzleUp(h) : upWas + clamp(muzzleUp(h) - upWas, -TIPS * seconds, TIPS * seconds)
        hang = mix(hang, hangOpen(h, upWas), between(h.open, 0, 0.85))
        hang.at.y += 0.012 * Math.sin(PI * open)
        // By a hair, no more (the coordinating session, 2026-12-27): under a pixel of the night's picture, the gun and what is at it together.
        nerves = seconds <= 0 ? (h.shakes === true ? 1 : 0) : clamp(nerves + (h.shakes === true ? seconds : -seconds) / 0.7)
        hang.at.add(shaking(s, 0).multiplyScalar(0.0006 * nerves * open))
      }
      if (mag > 0) hang = mix(hang, TIPPED, mag)
      const close = DRAWN_IN[pistol ? 'pistol' : 'rifle'], r = h.reach, goesTo = r === null ? 0 : r.at.x + (r.grip === 'wheel' ? 0.8 * (r.rim ?? 0.175) : 0), crosses = r === null || r.grip === 'arm' ? 0 : r.share * between(goesTo, ACROSS.from, ACROSS.to)
      const lowers = r === null || r.grip === 'arm' || r.grip === 'behind' ? 0 : r.share * between(goesTo, TO_RIGHT.from, TO_RIGHT.to) * (1 - open) * (1 - mag)
      const inFrom = close.from[0] + (close.from[1] - close.from[0]) * up, drawnIn = Math.max(h.ahead === undefined ? 0 : between(inFrom - h.ahead, 0, close.by), crosses) * (1 - open) * (1 - mag)
      // A hand's time to it and back, whatever it is that comes before him.
      inWas = seconds <= 0 ? drawnIn : inWas + clamp(drawnIn - inWas, -IN * seconds, IN * seconds)
      downWas = seconds <= 0 ? lowers : downWas + clamp(lowers - downWas, -IN * seconds, IN * seconds)
      // R271: taken up off the counter.
      if (h.lies) hang = mix({ at: v(h.lies.at.x, h.lies.at.y, h.lies.at.z), turn: turnOf(...h.lies.turn) }, hang, smooth(h.lies.share))
      // Down (2026-12-23: a player could not tell from the picture): drawn in to the chest, low, and laid over with its muzzle dipped, still or moving.
      // None of it at the eye: there the sights are the sight.
      const low = smooth(h.low) * (1 - up) * (1 - open) * (1 - mag)
      const { at: inBy, turn: over } = CROUCHED[pistol ? 'pistol' : 'rifle']
      hang.at.add(v(...inBy).multiplyScalar(low))
      hang.turn.multiply(turnOf(over[0] * low, over[1] * low, over[2] * low))
      if (inWas > 0) hang = mix(hang, close, smooth(inWas))
      if (downWas > 0) hang = mix(hang, LOWERED[pistol ? 'pistol' : 'rifle'], smooth(downWas))
      // It lags behind the walk's swing: it is heavy.
      const k = seconds <= 0 ? 1 : 1 - Math.exp(-seconds / 0.09)
      lag.lerp(sway, k)
      hang.at.add(lag)
      hang.at.y += breath
      hang.at.x += shiver
      hang.turn.multiply(turnOf(lag.y * 1.6 + shiver * 2, -lag.x * 2.2, -lag.x * 1.4))
      // ---- the shot: thrown back and up by the wrists, on top of what the rules throw the sights
      const since = h.shot
      const give = since === null ? 0 : since < 0.035 ? since / 0.035 : Math.exp(-(since - 0.035) / 0.13)
      if (give > 0.001) {
        const by = pistol ? 1 : 0.55
        hang.at.add(v(0.004, 0.012, 0.062).multiplyScalar(give * by))
        hang.turn.multiply(turnOf(0.3 * give * by, 0, 0.05 * give * by))
      }
      hang.at.y -= 0.34 * (1 - smooth(h.drawn))
      hang.at.x += 0.05 * (1 - smooth(h.drawn))

      // The whole turned about the eye by where the gun points: at the eye exactly, at the hip only felt.
      const felt = 0.35 + 0.65 * up
      // A round fired from the hip takes the barrel with it to where it goes.
      aimed.quaternion.copy(turnOf(h.aim.pitch * felt + (h.flew?.pitch ?? 0), h.aim.yaw * felt + (h.flew?.yaw ?? 0), 0))
      aimed.updateMatrix()
      revolver.gun.visible = gunned && pistol
      rifle.gun.visible = gunned && !pistol
      const gun = pistol ? revolver.gun : rifle.gun
      gun.position.copy(hang.at)
      gun.quaternion.copy(hang.turn)
      gun.updateMatrix()
      const gunTo = new Matrix4().multiplyMatrices(aimed.matrix, gun.matrix)
      const gunTurn = new Quaternion().multiplyQuaternions(aimed.quaternion, gun.quaternion)

      // ---- its moving parts
      const lift = Math.max(h.trigger, h.hammer)
      if (pistol) {
        // The hammer falls as the shot goes: with none under way it is down.
        revolver.hammer.rotation.x = HAMMER.falls * lift
        revolver.trigger.rotation.x = TRIGGER.draws * Math.max(h.trigger, h.hammer * COCKS)
        revolver.cylinder.rotation.z = (tau / 6) * h.turn
        revolver.crane.rotation.z = OPENS * between(h.open, LATCH, 0.62)
        revolver.rod.position.z = -CYLINDER.half
        revolver.show(h.chambers)
        revolver.rod.position.z += ROD.stroke * rodAt(h)
      } else rifle.show(h.magazine?.rounds ?? 12, h.magazine?.holds ?? 12)
      // The rifle's magazine: in its well, or out of it and up before the eye.
      const magazineTo = (out: number): Hang => {
        // Straight down out of the well first, as long as it is in it; then round to his eye.
        const [x, y, z] = RIFLE.well, well: Hang = { at: v(x, y - 0.095 * between(out, COMES_TO_IT, 0.6), z).applyMatrix4(gunTo), turn: gunTurn }
        const k2 = between(out, 0.46, 0.98)
        const to = mix(well, MAGAZINE, k2)
        to.at.y -= 0.03 * Math.sin(PI * k2)
        return to
      }
      rifle.magazine.visible = gunned && !pistol
      if (rifle.magazine.visible) {
        const m = magazineTo(mag)
        rifle.magazine.position.copy(m.at)
        rifle.magazine.quaternion.copy(m.turn)
      }

      // ---- the right hand, on the gun
      const G = hold(pistol ? 'revolver' : 'rifle'), squeeze = pistol ? Math.max(h.trigger, h.shot !== null && h.shot < 0.12 ? 1 : 0) : 0
      let grip: HandPose = G.pose
      if (pistol) {
        // His finger draws the trigger, and lies along the frame while the cylinder is out; his thumb goes up to the spur, draws it back and comes down again.
        const lets = between(h.open, 0, 0.3), finger = blend(through(Math.max(squeeze, h.hammer * COCKS), G.pose, hold('halfDrawn').pose, hold('drawn').pose), hold('laid').pose, lets).index, out = Math.sin(PI * lets)
        // On to the spur and off it from over it.
        const comes = between(h.hammer, 0, 0.12), leaves = between(h.hammer, 0.9, 1), on = h.trigger > 0 ? 0 : comes * (1 - leaves), over = h.trigger > 0 ? 0 : Math.sin(PI * comes) + Math.sin(PI * leaves)
        const [o, a, b, c, roll] = blend(blend(G.pose, hold('laid').pose, lets), through(h.hammer, hold('spur').pose, hold('halfCocked').pose, hold('cocked').pose), on).thumb
        // Out of the guard it goes by its side.
        grip = { ...G.pose, index: [finger[0], finger[1] - 0.3 * out, finger[2] - 0.4 * out, finger[3]], thumb: [o - 0.12 * over, a, b - 0.42 * over, c - 0.3 * over, roll] }
      }
      const rightHand: Wrist = { ...wristAt(G, gunTo), pose: grip }
      // R340: both of them on a jeep's wheel; the gun is in the coat.
      const W = h.wheel !== undefined && h.wheel.share > 0 ? h.wheel : null
      right.mesh.visible = cuffs[0].visible = gunned || W !== null
      if (W !== null) {
        const on = onWheel(W, 1, s, h.hurt), k = smooth(W.share)
        wear(right, cuffs[0], moves.right(W.key ? 'key' : 'wheel', { at: AWAY.at.clone().lerp(on.at, k), turn: AWAY.turn.clone().slerp(on.turn, k), pose: blend(HAND.rest, on.pose, k) }, seconds), 1)
      } else if (gunned) wear(right, cuffs[0], moves.right('gun', rightHand, 0), 1)
      // ---- a dressing (R372): the right forearm, which bleeds, held up across him, its hand shut on the pain; the left goes round it with the roll, and pulls its end tight
      let winds: { readonly roll: Wrist; /** The roll in his hand. */ readonly its: Matrix4; /** It has dropped behind his arm. */ readonly behind: boolean; readonly here: number } | null = null
      if (h.binding !== null && h.drawn < 0.05) {
        const t = h.binding, wound = Math.min(between(t, BINDING.from, BINDING.to), 0.999), comes = between(t, 0, 0.1) * (1 - between(t, 0.93, 1))
        const low = held(v(0.27, -0.42, -0.2), v(-0.25, 0.55, -0.8), v(-0.8, 0.1, 0.3), HAND.rest), across = held(v(-0.018, 0.004 + 0.006 * Math.sin(s * 9), -0.36), v(-0.66, 0.42, -0.3), v(0.25, -0.5, 0.8), blend(HAND.rest, HAND.fist, 0.82 + 0.18 * between(t, 0.74, 0.84))), elbow = v(0.31, -0.34, -0.12)
        const arm: Wrist = { at: low.at.lerp(across.at, comes), turn: low.turn.slerp(across.turn, comes), pose: blend(HAND.rest, across.pose, comes) }
        right.mesh.visible = cuffs[0].visible = true
        wear(right, cuffs[0], moves.right('dressed', arm, 0), 1, elbow)
        cuffs[0].updateMatrix()
        const roll = v(...wrapAt(wound, 0.0245)).applyMatrix4(cuffs[0].matrix), pulled = between(t, BINDING.to, BINDING.tightAt) * (1 - between(t, 0.88, 1)), here = between(t, 0.06, 0.2) * (1 - between(t, 0.9, 1))
        // The hand goes round his arm with the roll, always from outside; and at the last it has the end, and pulls.
        const [H, L] = wound < 0.5 ? [hold('winds'), hold('windsHalf')] : [hold('windsHalf'), hold('windsLast')], half = wound < 0.5 ? 2 * wound : 2 * wound - 1, found = { at: H.at.clone().lerp(L.at, half), turn: H.turn.clone().slerp(L.turn, half), pose: blend(H.pose, L.pose, half) }
        const middle = v(0, wrapAt(wound)[1], 0).applyMatrix4(cuffs[0].matrix), axis = v(0, 1, 0).applyQuaternion(cuffs[0].quaternion)
        // How far round from his own side of it the roll is, a turn from -PI to PI. Over the top he lets it drop behind, and takes it again from under his arm; meanwhile the hand goes back before it, open.
        const near = HIS_SIDE.clone().addScaledVector(axis, -HIS_SIDE.dot(axis)).normalize(), out = roll.clone().sub(middle).normalize(), round = Math.atan2(near.clone().cross(out).dot(axis), near.dot(out))
        const lets = clamp((Math.abs(round) - PASSES) / (PI - PASSES)), behind = Math.abs(round) <= PASSES ? 0 : round > 0 ? lets / 2 : 1 - lets / 2, opens = smooth(Math.min(behind, 1 - behind) / 0.1)
        const turned = behind === 0 ? round : PASSES * Math.cos(PI * behind), side = near.applyAxisAngle(axis, turned), its = middle.clone().addScaledVector(side, roll.distanceTo(middle) + 0.035 * opens)
        const w_ = wristAt(found, new Matrix4().compose(its, turnedSo(v(0, 1, 0), v(0, 0, 1), axis, side), ONE)), on = { ...w_, pose: blend(w_.pose, opened(w_.pose), opens) }
        // Its end in his fist, a hand's breadth off the arm to the left, where he sees it, and drawn away from it.
        const fist = middle.clone().add(v(-0.095 - 0.045 * pulled, 0.0, 0.045)), up_ = v(0.3, 0.72, -0.6).normalize(), pulls = held(fist.addScaledVector(up_, -0.085), up_, v(0.85, -0.3, 0.2), hold('bar13').pose), away = Math.sin(PI * pulled), grips: Wrist = { at: on.at.lerp(pulls.at, pulled).add(v(-0.07, -0.03, 0.05).multiplyScalar(away)), turn: on.turn.slerp(pulls.turn, pulled), pose: blend(blend(on.pose, pulls.pose, pulled), HAND.open, away) }
        winds = { its: inHand(found), here, roll: { at: DOWN.at.clone().lerp(grips.at, here), turn: DOWN.turn.clone().slerp(grips.turn, here), pose: grips.pose }, behind: behind > 0 }
      }
      blood.hand.visible = blood.cuff.visible = h.hurt

      // ---- the left hand: where it is wanted most
      const inGun = (p: Vector3): Vector3 => p.applyMatrix4(gunTo)
      const gunWay = (d: Vector3): Vector3 => d.applyQuaternion(gunTurn)
      let want: Wrist | null = null
      /** What it is at: with another it goes over, in so many seconds or as far as it is. */
      let is = 'nothing', quick = 0.24, strains = 0, by: Vector3 | undefined, inHand_: Pick<AtCylinder, 'shut' | 'fingers'> & { readonly n: number } | null = null
      let palmful = 0, rolled = false, lamped = false, writes: ReturnType<typeof atPaper> | null = null
      if (winds !== null) {
        want = winds.roll
        is = 'winds'
      } else if (h.torn !== undefined && h.torn.seconds < TORN.gone) {
        // R447: jerked out from behind the terminal with all of it in his fist, held before his eyes, and let fall.
        const t = h.torn.seconds, k = between(t, 0, TORN.up), show = tornShown(s), away = between(t, TORN.lets + 0.1, TORN.gone), from = v(h.torn.at.x, h.torn.at.y, h.torn.at.z)
        const at = from.lerp(show.at, k).add(v(0, 0.05 * Math.sin(PI * k), 0.03 * Math.sin(PI * k)))
        want = { at: at.lerp(DOWN.at, away), turn: show.turn.clone().slerp(DOWN.turn, away), pose: blend(hold('bar13').pose, HAND.open, between(t, TORN.lets - 0.06, TORN.lets + 0.12)) }
        is = 'torn'
        quick = 0.08
      } else if (h.bottle !== undefined) {
        // R433: carried upright before him on the left; held out, from under it, its teat where the mouth is.
        const swing = v(lag.x * 0.5, breath * 1.2 - 0.03 * low, 0), k = smooth(h.bottle.held?.share ?? 0), taken = between(h.bottle.took, 0, 0.45)
        const out = h.bottle.held === undefined ? BOTTLE_CARRIED : bottleOut(h.bottle.held.at, h.bottle.held.way)
        want = { at: DOWN.at.clone().lerp(BOTTLE_CARRIED.at, taken).add(swing).lerp(out.at, k), turn: BOTTLE_CARRIED.turn.clone().slerp(out.turn, k), pose: BOTTLE_CARRIED.pose }
        is = 'bottle'
      } else if (h.took !== null && h.took.what === 'lamp' && h.took.seconds < 1.05 * tookFor('lamp')) {
        // Held up by its strap, burning; then down to where he carries it.
        const t = h.took.seconds / tookFor('lamp'), away = between(t, 0.6, 1), to = gunned && pistol && h.lamp?.on === true ? LAMP_OUT : v(-0.24, -0.5, -0.25)
        // Just found, its glass is half toward him, and he turns it from him.
        want = byStrap(LAMP_FOUND.clone().lerp(to, away), turnOf(-0.05, 0.06 + 0.9 * (1 - between(t, 0.22, 0.52)), 0))
        is = 'lamp'
        lamped = true
      } else if (h.took?.what === 'pen' && h.took.seconds < PEN_OUT.seconds) {
        // R445: out of his coat with the pen, to and fro over the folded map, and away.
        writes = atPaper(h.took.seconds / PEN_OUT.seconds)
        const k = penShare(h.took.seconds / PEN_OUT.seconds), { wrist } = writes
        want = { at: DOWN.at.clone().lerp(wrist.at, k).add(v(-0.05, 0.09, 0.03).multiplyScalar(Math.sin(PI * k))), turn: DOWN.turn.clone().slerp(wrist.turn, Math.min(1, 2 * k)), pose: wrist.pose }
        is = 'pen'
      } else if (h.took?.own === true && h.took.seconds < tookFor(h.took.what, true)) {
        // 430: into his coat, and up out of it with the dressing he carries, looked at, and back.
        const t = h.took.seconds / tookFor(h.took.what, true), up = between(t, OWN_ROLL.in, OWN_ROLL.up) * (1 - between(t, OWN_ROLL.down, 1))
        rolled = h.took.what === 'roll' && t > OWN_ROLL.in && t < 0.97
        // Shut on it all the way out of his coat and back.
        want = { at: DOWN.at.clone().lerp(SHOWN.at, up), turn: DOWN.turn.clone().slerp(SHOWN.turn, up), pose: h.took.what === 'roll' ? hold('roll').pose : blend(HAND.fist, HAND.cup, up) }
        is = 'own'
      } else if (h.took !== null && h.took.own !== true && h.took.seconds < 1.05 * tookFor(h.took.what)) {
        // Brought up before the eye with what it took lying in it, looked at, and away into the coat: shut on it as it lies.
        const { what } = h.took, away = between(h.took.seconds / tookFor(what), 0.62, 1), lies = what === 'box' ? hold('carton').pose : what === 'roll' ? hold('roll').pose : what === 'treats' ? hold('treat').pose : HAND.cup
        want = { at: SHOWN.at.clone().lerp(DOWN.at, away), turn: SHOWN.turn.clone().slerp(DOWN.turn, away), pose: lies }
        palmful = what === 'box' ? -1 : Math.min(6, h.took.rounds)
        rolled = what === 'roll' && away < 0.95
        is = `took ${what}`
      } else if (pistol && open > 0.02) {
        const c = leftAtCylinder(h, gunTo, gunTurn, revolver.crane.rotation.z, loaded)
        loaded = h.loading?.of === 'round' || (loaded && h.turn !== 0)
        want = c.wrist
        is = `cylinder ${c.at}`
        // A round is between his fingers at a quarter of its time; and off the cylinder to the rod he goes from where he is.
        quick = h.shuts === true ? 0.13 : c.at === 'round' ? 0.1 : c.at === 'cases' ? 0.02 : 0.2
        by = gunWay(is === 'cylinder drum' ? v(-0.18, -0.06, 0) : v(-0.05, -0.01, 0.03))
        // Its own nerves as well, till the round is at its chamber.
        const { loading } = h, free = h.shuts === true || (loading === null && h.turn !== 0) ? 0 : loading?.of === 'round' ? 1 - between(loading.share, 0.2, ROUND.over) : 1
        want.at.add(shaking(s, 2.1).multiplyScalar(0.0009 * nerves * free))
        // What lies in his palm rolls to its place as his hand opens, and no quicker.
        shutNow = seconds <= 0 || inHandWas === 0 ? c.shut : shutNow + clamp(c.shut - shutNow, -6 * seconds, 16 * seconds)
        inHand_ = { n: c.palm, shut: shutNow, fingers: c.fingers }
      } else if (mag > 0.02) {
        // Off the fore-end, opened and under it, to the magazine while that is in its well; and from then on the two are one.
        // His fingers straighten first, then he goes, back along them and out to the left; and shuts them on the magazine when he is there.
        const { at, turn } = magazineTo(mag), M = hold('magazine'), on = wristAt(M, new Matrix4().compose(at, turn, ONE)), comes = between(mag, 0.02, COMES_TO_IT), goes_ = smooth((comes - 0.14) / 0.72), away = Math.sin(PI * goes_), cradles = wristAt(hold('fore'), gunTo), lies = cradles.turn.clone().slerp(on.turn, goes_)
        want = { at: cradles.at.clone().lerp(on.at, goes_).addScaledVector(v(0, -1, 0).applyQuaternion(lies), 0.05 * away).add(gunWay(v(-0.08, -0.03, 0).multiplyScalar(away))), turn: lies, pose: comes < 0.14 ? blend(cradles.pose, opened(cradles.pose), smooth(comes / 0.14)) : blend(blend(opened(cradles.pose), opened(M.pose), clamp(1.6 * goes_)), M.pose, smooth((comes - 0.84) / 0.16)) }
        is = 'rifle'
      } else if (W !== null) {
        const on = onWheel(W, -1, s, h.hurt), k = smooth(W.share)
        want = { at: DOWN.at.clone().lerp(on.at, k), turn: DOWN.turn.clone().slerp(on.turn, k), pose: blend(HAND.rest, on.pose, k) }
        is = 'wheel'
      } else if (h.reach !== null && h.reach.share > 0) {
        const r = h.reach
        if (r.grip === 'arm') want = onHisArm(r, gunned ? rightHand : null, s, smooth(h.low))
        else ({ wrist: want, strains } = reaching(r, s, h.hurt))
        is = `${r.grip}${r.done === null && r.tries === undefined ? '' : ', works'}`
        quick = 0.18
      }
      else if (gunned && pistol && up > 0.05) {
        // Over the right hand from the left, as the gun comes up: the way its fingers point, open, and shut on it when it is there.
        const O = hold('over'), over = wristAt(O, gunTo), shuts = between(h.raised, 0.76, 0.86), k2 = between(h.raised, 0.12, 0.77), off = Math.sin(PI * k2 ** 1.5)
        want = { at: DOWN.at.clone().lerp(over.at, k2).addScaledVector(v(0, -1, 0).applyQuaternion(over.turn), 0.11 * off), turn: DOWN.turn.clone().slerp(over.turn, k2), pose: blend(blend(HAND.rest, opened(O.pose), clamp(1.6 * k2)), O.pose, shuts) }
        is = 'over'
      } else if (h.lamp !== undefined && gunned && ((h.lamp.on && pistol) || h.lamp.seconds < LAMP.handSeconds)) {
        // R381: the revolver leaves his left hand free for it while it burns; with the long gun it hangs at his coat, and the hand is at it only as he switches it.
        const swing = pistol ? lag.x * 0.8 : 0
        want = byStrap(LAMP_OUT.clone().add(v(swing, breath * 1.4 - 0.05 * low, 0)), turnOf(-0.05 + lag.y * 2, 0.06, -lag.x * 3))
        is = 'lamp'
        lamped = true
      } else if (gunned && !pistol) {
        want = wristAt(hold('fore'), gunTo)
        is = 'rifle'
      }
      const now = moves.left(want === null ? 'nothing' : is, want ?? DOWN, seconds, quick, by, is === 'cylinder drum')
      const seen = want !== null || now.at.distanceTo(DOWN.at) > 0.05
      left.mesh.visible = cuffs[1].visible = seen
      // R447: in behind a terminal it goes from his shoulder, near his eye, straight on past the lamp of whatever stands there.
      if (seen) wear(left, cuffs[1], now, -1, h.reach?.grip === 'behind' && h.reach.done !== null ? v(-0.3, -0.46, 0.06) : null, strains)
      const hand = new Matrix4().compose(now.at, now.turn, ONE), puts = (mesh: Object3D, its: Matrix4): void => { hand.clone().multiply(its).decompose(mesh.position, mesh.quaternion, mesh.scale) }

      // ---- the lamp under his fist, hanging as it is heavy, whichever way the hand is turned
      lamps.forEach((mesh, i) => {
        mesh.visible = seen && (lamped || (h.lamp !== undefined && lampWas && now.at.distanceTo(DOWN.at) > 0.08 && want === null)) && (h.lamp?.on === true) === (i === 1)
        if (!mesh.visible) return
        puts(mesh, IN_HAND.lamp)
      })
      lampWas = lamped || (lampWas && want === null && seen)

      // ---- the bottle, whichever is as full
      bottles.forEach((mesh, i) => {
        mesh.visible = seen && h.bottle?.parts === i
        if (!mesh.visible) return
        puts(mesh, IN_HAND.bottle)
      })

      // ---- the dressing itself, as far as it is wound
      // 624: let go of before its last pull, it stays round his arm as far as it has come.
      const goes = h.binding ?? (h.bound ? 1 : h.nearly ? BINDING.tightAt - BINDING.own.pullSeconds / BINDING.own.seconds : 0)
      const wound = between(goes, BINDING.from, BINDING.to)
      wrap.strip.visible = right.mesh.visible && wound > 0
      const pushed = between(goes, 0, BINDING.from * 0.85)
      bare.visible = pushed > 0
      coat.position.y = PUSHED * pushed
      coat.scale.set(1 + 0.05 * pushed, 1, 1 + 0.05 * pushed)
      wrap.strip.geometry.setDrawRange(0, Math.ceil((wound * wrapped) / 12) * 12)
      // Behind his arm it is not seen.
      wrap.roll.visible = winds !== null && winds.here > 0 && wound < 1 && !winds.behind
      if (winds !== null) {
        puts(wrap.roll, winds.its)
        wrap.roll.scale.set(1.05 - 0.6 * wound, 1, 1.05 - 0.6 * wound)
      }

      // ---- the small things: in the palm, between the fingers, falling
      const drops = h.torn === undefined ? 0 : Math.max(0, h.torn.seconds - TORN.lets)
      wires.visible = h.torn !== undefined && winds === null && drops < 0.6
      if (wires.visible) {
        const holds = drops > 0 ? tornShown(s) : now
        new Matrix4().compose(holds.at, holds.turn, ONE).multiply(IN_HAND.wires).decompose(wires.position, wires.quaternion, wires.scale)
        wires.position.add(v(-0.05 * drops, -TORN.falls * drops * drops, 0))
        wires.quaternion.multiply(turnOf(1.7 * drops, 0, 2.3 * drops))
      }
      if (rolled && seen) {
        wrap.roll.visible = true
        puts(wrap.roll, IN_HAND.roll)
        wrap.roll.scale.setScalar(ROLL_SHOWN)
      }
      // The pen goes with the hand, wherever it has got to.
      penned.put(writes === null || !seen ? [] : [hand.clone().multiply(inHand(hold('pen')))])
      folded.put(writes === null || !seen ? [] : [writes.sheet])
      const big = new Matrix4().makeScale(ROUND_SIZE, ROUND_SIZE, ROUND_SIZE)
      if (inHand_ !== null) {
        const { fingers } = inHand_, at = fingers === null ? null : 'inHand' in fingers ? hand.clone().multiply(fingers.inHand) : gunTo.clone().multiply(fingers.inGun)
        palmed.put(seen ? palmedRounds(inHand_.n, inHand_.shut).map((m) => hand.clone().multiply(m)) : [])
        inFingers.put(at === null ? [] : [at.clone().multiply(big)])
        inHandWas = inHand_.n
        took_ = { n: inHand_.n, fingers: at === null ? null : hand.clone().invert().multiply(at) }
      } else {
        // Shut on what he has in his hand, he takes it to the coat.
        const keeps = want === null && seen ? took_ : (took_ = { n: 0, fingers: null })
        palmed.put(!seen ? [] : palmedRounds(keeps.n > 0 ? keeps.n : Math.max(0, palmful), keeps.n > 0 ? 1 : 0).map((m) => hand.clone().multiply(m)))
        inFingers.put(seen && keeps.fingers !== null ? [hand.clone().multiply(keeps.fingers).multiply(big)] : [])
      }
      cake.put(seen && ((h.reach?.grip === 'offer' && h.reach.share > 0.3) || (h.took?.what === 'treats' && h.took.seconds < 0.95 * tookFor('treats'))) ? [hand.clone().multiply(IN_HAND.treat)] : [])
      carton.put(seen && palmful < 0 ? [hand.clone().multiply(IN_HAND.carton)] : [])
      // Lifted by the star as the rod is struck; the live ones drop back into their chambers, the fired ones are let go of (the cases fall in the world: src/game/fp/ownHands.ts).
      const lifted = pistol ? rodAt(h) : 0
      for (let k = 0; k < 6; k++) starred[k]!.compose(inChamber(k, revolver.crane.rotation.z, h.turn, ROD.stroke * lifted), new Quaternion(), v(0.95, 0.95, 0.95)).premultiply(gunTo)
      fired.put(lifted > 0.02 ? starred.filter((_, k) => h.chambers[k] !== 'empty') : [])

      // ---- fire and smoke
      const lit = gunned && since !== null && since < 0.05
      const mouthLocal = pistol ? v(...MUZZLE) : v(...RIFLE.muzzle)
      flash.visible = lit
      gap.visible = lit && pistol
      if (lit) {
        flash.position.copy(mouthLocal).add(v(0, 0, -0.03)).applyMatrix4(gun.matrix)
        flash.quaternion.copy(gun.quaternion).multiply(turnOf(0, 0, h.turned * 1.7))
        flash.scale.setScalar(pistol ? 1.25 : 0.85)
        gap.position.copy(v(0, 0.062, -0.09)).applyMatrix4(gun.matrix)
        gap.quaternion.copy(gun.quaternion)
        gap.scale.set(0.62, 0.3, 0.5)
      }
      muzzle.position.copy(mouthLocal).applyMatrix4(gunTo)
      muzzle.quaternion.copy(gunTurn)
      if (gunned && since !== null && since > 0.03 && since < 0.85) {
        const t = (since - 0.03) / 0.82
        haze.put(Array.from({ length: 6 }, (_, i) => {
          const at = inGun(i < 4 ? mouthLocal.clone().add(v(0, 0, -0.02 - 0.05 * i * Math.min(1, t * 3))) : v(i === 4 ? -0.02 : 0.02, 0.07, -0.09))
          at.add(v(0.03 * Math.sin(i * 2.1) * t + 0.012 * Math.sin(t * 5 + i), (0.05 + 0.02 * (i % 3)) * t, 0))
          const size = (0.45 + 1.9 * t) * (1 - smooth(t)) * (i < 4 ? 1 : 0.6) + 1e-3
          return new Matrix4().compose(at, turnOf(0, 0, i + t * (i % 2 ? 1.4 : -1.1)), v(size, size, size))
        }))
      } else haze.put([])
    },
    dispose() {
      root.traverse((o) => (o as Mesh).geometry?.dispose())
    },
  }
}

/** R447: his fist with the wires in it before his eyes. */
const tornShown = (s: number): Wrist => held(v(-0.12 + 0.002 * Math.sin(s * 31), -0.165 + 0.002 * Math.sin(s * 37), -0.4), v(0.42, 0.62, -0.62), v(0.2, -0.62, -0.72), hold('bar13').pose)

/** A shoulder, eye space; and how long the bones of his arm are, metres. */
const shoulderOf = (side: 1 | -1): Vector3 => v(side * 0.19, -0.24, 0.05)
const BONES = { upper: 0.3, fore: 0.28 } as const
/** A sleeve is cut with its elbow up, and hangs on an arm that goes down from the hand. */
export const HALF_ROUND = new Quaternion(0, 0, 1, 0)
/** The most a wrist bends off the line of the hand, radians. */
const BENDS = 1.05
/** The way from a wrist to its elbow, a unit long: the elbow hangs down and out from the line to the shoulder, which comes forward for what is farther off than an arm. `elbow`: it is there. */
function armOf(w: Wrist, side: 1 | -1, elbow: Vector3 | null): Vector3 {
  const back = v(0, -1, 0).applyQuaternion(w.turn), arm = elbow === null ? v(0, 0, 0) : elbow.clone().sub(w.at)
  if (elbow === null) {
    const to = shoulderOf(side).sub(w.at), far = to.length(), d = Math.min(far, 0.985 * (BONES.upper + BONES.fore)), u = to.divideScalar(far), a = (BONES.fore ** 2 - BONES.upper ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, BONES.fore ** 2 - a * a))
    const pole = v(side * 0.55, -1, 0.1)
    arm.copy(u).multiplyScalar(a).addScaledVector(pole.addScaledVector(u, -pole.dot(u)).normalize(), h)
  }
  arm.normalize()
  const bent = arm.angleTo(back)
  return bent <= BENDS ? arm : back.applyAxisAngle(back.clone().cross(arm).normalize(), BENDS)
}

/** A hand that goes from one thing it is at to another: `is` names the thing, `to` where that has the hand now; `by`: round what is between them, so far aside at the middle of a way of 8 cm and more; `open`: his fingers shut on it when he is there. */
function createGoing(): (is: string, to: Wrist, seconds: number, quick?: number, by?: Vector3, open?: boolean) => Wrist {
  let was: Wrist | null = null, at = '', since = 0, takes = 0, offAt = v(0, 0, 0), offTurn = new Quaternion(), poseWas: HandPose = HAND.rest
  return (is, to, seconds, quick = 0.24, by, open = false) => {
    if (is !== at) {
      if (was !== null) { offAt = was.at.clone().sub(to.at); offTurn = was.turn.clone().multiply(to.turn.clone().invert()); poseWas = was.pose }
      // At its middle it goes half as fast again as on the whole.
      takes = was === null ? 0 : Math.max(quick, (1.5 * offAt.length()) / FREE_HAND)
      since = 0
      at = is
    }
    since += seconds
    const off = seconds <= 0 || takes === 0 ? 0 : 1 - smooth(since / takes)
    was = off <= 0 ? to : { at: to.at.clone().addScaledVector(offAt, off).addScaledVector(by ?? offAt, by === undefined ? 0 : Math.sin(PI * off) * Math.min(1, offAt.length() / 0.08)), turn: new Quaternion().slerp(offTurn, off).multiply(to.turn), pose: open ? blend(to.pose, opened(to.pose), smooth(off * 8)) : blend(to.pose, poseWas, off) }
    return was
  }
}
