import { Euler, Group, type Mesh, Matrix4, type Object3D, Quaternion, type Vector3 } from 'three'
import type { OwnHands, Reach } from '../../../../contract/ownHands.ts'
import { BINDING, LAMP, OWN_ROLL, PEN_OUT, tookFor } from '../../../../core/data/ownHands.ts'
import { Cut, PI, random, tau, tile, type Press, type V } from '../ink.ts'
import { GRIP, ROUND_SIZE, type Grip } from './grip.ts'
import { blend, HAND, SKIN, type HandMesh, type HandPose } from './hand.ts'
import { between, clamp, DOWN, frameOf, hangOpen, held, inChamber, leftAtCylinder, muzzleUp, mixed, palmed as palmedRounds, rodAt, ROUND, smooth, turnOf, v, type AtCylinder, type Hang, type Wrist } from './loading.ts'
import { createRevolver, CYLINDER, HAMMER, MUZZLE, OPENS, ROD, SIGHT_LINE, TRIGGER } from './revolver.ts'
import { atPaper, cutFolded, cutPen, penShare } from './pen.ts'
import { createPieces, cutCarton, cutCase, cutRound, cutTreat } from './rounds.ts'
import { createRifle, RIFLE } from './rifle.ts'
import { COMES_TO_IT, FORE_HOLD, MAGAZINE_HOLD, wristOn } from './rifleHold.ts'
import { BOTTLE, cutBottle } from './bottle.ts'
import { cutLamp, LAMP_HELD } from './lamp.ts'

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

const mix = (a: Hang, b: Hang, k: number): Hang => ({ at: a.at.clone().lerp(b.at, k), turn: a.turn.clone().slerp(b.turn, k) })

/** The sights' line on the middle of the view, the rear sight this far from the eye. */
const EYE = { pistol: 0.4, rifle: 0.29 } as const
const HIP: Hang = { at: v(0.212, -0.192, -0.385), turn: turnOf(0.07, 0.37, 0.07) }
const HIP_RIFLE: Hang = { at: v(0.19, -0.215, -0.33), turn: turnOf(0.03, 0.42, -0.06) }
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
  rifle: { at: v(0.185, -0.2, -0.225), turn: turnOf(1.3, 0.2, 0.12), from: [1.36, 1.12], by: 0.62 },
}
/** Across him: from where his hand goes to, metres to his right, to where the gun is wholly out of its way. */
const ACROSS = { from: -0.12, to: 0.1 } as const
/** And with his hand gone out to what is on his right, a jeep's door or a rack, the gun goes down beside him, its muzzle to the ground: up by his shoulder it stood before the very hand that tells him of E (2026-12-27). */
const TO_RIGHT = { from: 0.05, to: 0.17 } as const
const LOWERED: Readonly<Record<'pistol' | 'rifle', Hang>> = { pistol: { at: v(0.3, -0.42, -0.3), turn: turnOf(-0.75, 0.3, 0.1) }, rifle: { at: v(0.33, -0.5, -0.32), turn: turnOf(-0.6, 0.35, 0.1) } }
const TIPPED: Hang = { at: v(0.27, -0.27, -0.36), turn: turnOf(0.1, 0.5, -0.5) }
const MAGAZINE = { at: v(-0.035, -0.022, -0.29), turn: turnOf(0.12, 0.16, -0.16) } as const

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

const JACKET = { cloth: '#17242b', fold: '#0d161b', cuff: '#24363e', edge: '#3b4f57' } as const

/** R381: the hand lamp by its strap in his left hand, its glass ahead; and held up as he has just found it. */
const LAMP_OUT = held(v(-0.215, -0.082, -0.41), v(0.3, 0.02, -0.95), v(0.2, -0.97, -0.05), HAND.fist)
const LAMP_FOUND = held(v(-0.075, 0, -0.38), v(0.34, 0.04, -0.94), v(0.2, -0.97, -0.05), HAND.fist)

/** R433: a feeding bottle in his left hand: as he carries it; where its middle lies in the hand, its neck past the thumb; and with its teat at a place and pointing a way (eye space), the hand under it. */
const BOTTLE_CARRIED = held(v(-0.255, -0.225, -0.43), v(0.42, 0.1, -0.9), v(0.9, 0, 0.42), HAND.bottle)
const IN_HAND = { at: v(0, 0.062, 0.078), turn: new Quaternion().setFromUnitVectors(v(0, 1, 0), v(-1, 0, 0)) } as const
function bottleOut(at: { readonly x: number; readonly y: number; readonly z: number }, way: { readonly x: number; readonly y: number; readonly z: number }): Wrist {
  const to = v(way.x, way.y, way.z).normalize(), palm = v(0, 1, 0).addScaledVector(to, -to.y).normalize()
  // The thumb lies along it: across the palm from the fingers.
  const along = to.clone().cross(palm), turn = frameOf(along, palm)
  const middle = v(at.x, at.y, at.z).addScaledVector(to, BOTTLE.grip - BOTTLE.high)
  return { at: middle.sub(IN_HAND.at.clone().applyQuaternion(turn)), turn, pose: HAND.bottle }
}

/** How long a sleeve is cut, metres. */
const SLEEVE = 0.62

/** Your coat's arm, its wrist at the origin and the elbow along +Y. */
export function sleeve(press: Press): Mesh {
  const m = new Cut(press)
  m.surface = tile.enamel
  // Wrist at y 0, elbow at 0.36 and the arm on past it, out of the frame however far you lean: a turned-back cuff, wet folds.
  m.lathe((i, j) => (j === 1 ? JACKET.edge : j === 2 ? JACKET.cuff : (i + j) % 3 === 0 ? JACKET.fold : JACKET.cloth), [
    [0.004, 0.026, 0.023], [0.006, 0.0325, 0.03], [0.014, 0.0345, 0.032], [0.044, 0.035, 0.0325], [0.048, 0.031, 0.029], [0.09, 0.036, 0.0325], [0.12, 0.0335, 0.0315], [0.18, 0.041, 0.037], [0.27, 0.046, 0.043], [0.36, 0.052, 0.049], [SLEEVE, 0.06, 0.057],
  ], 9)
  // The wrist in it, round: with the arm bent hard, as he looks into the cylinder, the hand's own end stood out beside the cuff like a sawn log (2026-12-31).
  m.lathe(SKIN.skin, [[-0.0205, 0.004, 0.004], [-0.0165, 0.0135, 0.0125], [-0.006, 0.0215, 0.02], [0.006, 0.0225, 0.021], [0.016, 0.021, 0.0195]], 9)
  const mesh = m.finish(false)
  mesh.frustumCulled = false
  return mesh
}

/**
 * 537 (playtest far-11, 2026-12-27: "the bandage goes OVER the sleeve: that I did not believe quite"): his own forearm, in the sleeve's frame. In the sleeve while that is down, and bare below it as that is pushed up,
 * so far, `PUSHED`: where he was bitten, and under the cloth he winds.
 */
const PUSHED = 0.124
function forearm(press: Press): Mesh {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.lathe((i, j) => (i === 4 || i === 5 ? SKIN.light : j === 1 ? SKIN.joint : SKIN.skin), [[-0.004, 0.021, 0.018], [0.012, 0.0245, 0.0205], [0.045, 0.0265, 0.023], [0.09, 0.029, 0.026], [0.14, 0.0315, 0.0285], [0.2, 0.034, 0.031]], 9)
  // Teeth: two rows of them, across it.
  m.surface = tile.enamelRed
  for (const [y, a] of [[0.056, 2.5], [0.066, 2.9], [0.062, 3.3], [0.088, 2.6], [0.096, 3.05], [0.09, 3.5]] as const) m.at([Math.sin(a) * 0.0288, y, Math.cos(a) * 0.0256], a, () => m.tri('#7c100b', [-0.004, 0.006, 0.0008], [0.004, 0.007, 0.0008], [0.001, -0.011, 0.0008]))
  const mesh = m.finish(false)
  mesh.frustumCulled = false
  return mesh
}

/** Blood on a hand, a cuff and a grip, once you are hurt. */
function smears(press: Press): { hand: Mesh; cuff: Mesh } {
  const h = new Cut(press)
  h.surface = tile.enamelRed
  const splash = (m: Cut, points: readonly V[], colour: string) => { for (let i = 1; i < points.length - 1; i++) m.tri(colour, points[0]!, points[i]!, points[i + 1]!) }
  splash(h, [[0.01, 0.05, -0.0205], [0.026, 0.085, -0.0175], [0.004, 0.092, -0.0172], [-0.02, 0.07, -0.0195], [-0.012, 0.03, -0.0212]], '#a01710')
  splash(h, [[-0.024, 0.03, -0.0205], [-0.03, 0.06, -0.0185], [-0.038, 0.028, -0.0165]], '#7c100b')
  const c = new Cut(press)
  c.surface = tile.enamelRed
  for (const [y, a, w] of [[0.03, 2.6, 0.02], [0.05, 3.3, 0.026], [0.085, 2.9, 0.018]] as const) c.at([Math.sin(a) * 0.041, y, Math.cos(a) * 0.038], a, () => splash(c, [[-w / 2, -0.012, 0.001], [w / 2, -0.008, 0.001], [w / 3, 0.02, 0.001], [-w / 3, 0.013, 0.001]], '#8f140d'))
  return { hand: h.finish(false), cuff: c.finish(false) }
}

/**
 * R333: a dressing round the right forearm (537: on his skin, the sleeve pushed up), where the blood is (R372: it was the left), one long strip wound from the wrist toward the elbow, each turn half over the last. In the sleeve's own frame (elbow along +Y);
 * drawn as far as it has been wound (BINDING, src/core/data/ownHands.ts).
 */
const WRAP = { turns: 4, sides: 10, from: 0.036, to: 0.114, wide: 0.03 } as const
const wrapAt = (share: number, over = 0): V => {
  const a = 0.6 + tau * WRAP.turns * share, y = WRAP.from + (WRAP.to - WRAP.from) * share, r = 0.0305 + Math.max(0, y - 0.05) * 0.055 + 0.0016 * share + over
  return [Math.sin(a) * r, y, Math.cos(a) * r * 0.93]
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
    const soaked = turn === 1 && side === 2 ? '#8f3a2e' : (turn === 1 && (side === 1 || side === 3)) || (turn === 2 && side === 2) ? '#b9806c' : null
    m.quad('#5f5b4e', at(a, -half), at(b, -half), at(b, -half * 0.74), at(a, -half * 0.74))
    m.quad(soaked ?? (i % 3 ? '#d6d0bb' : '#c8c1a9'), at(a, -half * 0.74), at(b, -half * 0.74), at(b, half), at(a, half))
  }
  const strip = m.finish(false)
  strip.frustumCulled = false
  const c = new Cut(press)
  c.surface = tile.enamel
  // White and with its red cross on it, on whichever side he holds it: by the night's light it had been a grey stone in his hand (2026-12-26).
  // 594 (day-6, 2026-12-27: "a red hole in my palm"): larger, its turns to be seen at its ends, its last length hanging loose, and the cross small on it.
  c.lathe((i, j) => (j === 1 ? (i % 2 ? '#fffdf2' : '#ece6d2') : '#d8d1ba'), [[-0.0241, 0.001, 0.001], [-0.024, 0.027, 0.027], [0.024, 0.027, 0.027], [0.0241, 0.001, 0.001]], 9, false)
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

/** Where each of up to six rounds lies in the palm, in the hand's own frame: two rows across the fingers' roots. */
const PALMED = [[0.0215, 0.079], [0.0045, 0.083], [-0.0125, 0.079], [0.0215, 0.041], [0.0045, 0.043], [-0.0125, 0.04]] as const

/** R447: a fistful of wires, lying across the palm and out of it on both sides, their ends bright where they tore. */
function handful(press: Press): Mesh {
  const m = new Cut(press), rand = random(19), inks = ['#c33b2c', '#d9b13a', '#3f7fa8', '#d8d2bb', '#4f8a4e', '#20272b', '#c33b2c', '#8a8f86']
  for (let i = 0; i < 15; i++) {
    const s = i % 2 ? 1 : -1, y = 0.058 + 0.026 * (rand() - 0.5), z = 0.03 + 0.024 * (rand() - 0.5), long = 0.07 + 0.11 * rand(), ink = inks[i % inks.length]!
    const a: V = [-0.03 * s, y, z], b: V = [s * (0.05 + 0.4 * long), y + 0.05 * (rand() - 0.4), z + 0.05 * (rand() - 0.5)], c: V = [s * (0.05 + long), b[1] + 0.09 * (rand() - 0.65), b[2] + 0.09 * (rand() - 0.3)]
    m.beam(ink, a, b, 0.0062)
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

export function createHands(press: Press, loads: Grip = GRIP): OwnHandsRig {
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

  const right = loads.createHand(press, 1), left = loads.createHand(press, -1)
  right.mesh.name = 'right hand'
  left.mesh.name = 'left hand'
  // 537: his right arm is bare to the elbow while it is dressed, and stays so: the coat's sleeve is pushed up over it.
  const bare = forearm(press), coat = sleeve(press), arm_ = new Group()
  arm_.add(bare, coat)
  const cuffs = [arm_, sleeve(press)] as const
  coat.name = 'right sleeve'
  bare.name = 'right forearm'
  cuffs[1].name = 'left sleeve'
  const blood = smears(press)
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

  /** The left hand as it was, and the gun's swing, from frame to frame. */
  let leftWas: Wrist | null = null, rightWas: Wrist | null = null, lampWas = false
  /** At the open cylinder: what he was at, and how far the hand was from where that has it as it began, which goes to nothing in a moment. So it is exactly where it has to be, and never jumps. */
  let atWas: AtCylinder['at'] | null = null, offAt = v(0, 0, 0), offTurn = new Quaternion(), poseWas: HandPose = HAND.rest, since_ = 0, loaded = false, upWas = 0, nerves = 0, inWas = 0, downWas = 0
  /** The rounds he had in his hand as he left the cylinder: they go to the coat with it. */
  let took_: { readonly n: number; readonly fingers: Matrix4 | null } = { n: 0, fingers: null }
  const lag = v(0, 0, 0)

  const place = (mesh: Object3D, w: Wrist): void => {
    mesh.position.copy(w.at)
    mesh.quaternion.copy(w.turn)
  }
  /** A sleeve from its wrist toward the elbow, out of the frame below on its side. */
  const dress = (mesh: Object3D, w: Wrist, side: 1 | -1, bent = 0, out = 0, from: Vector3 | null = null): void => {
    const back = v(0, -1, 0).applyQuaternion(w.turn)
    // Gone out to something (`out`), the arm comes up from lower and farther to its side, so that it leaves the frame by its foot soon and does not lie
    // across the picture like a pipe (two-3, 1028, 1144, 1380).
    const shoulder = (from ?? v(side * (0.3 + 0.12 * out), -0.5 - 0.42 * out, 0.12 - 0.12 * out)).clone().sub(w.at)
    const metres = shoulder.length()
    const elbow = shoulder.normalize()
    // Mostly on in the line of the hand, for a wrist only bends so far (`bent`: as far as it goes). Reached out past a bent arm's length
    // (a hatch's wheel, the all-clear's), the arm is straight and goes to the shoulder, all the way: its cut end is never in the frame.
    const straight = smooth((metres - 0.52) / 0.2)
    const dir = back.multiplyScalar((0.62 - 0.42 * bent) * (1 - straight)).add(elbow.multiplyScalar(0.75 + 0.2 * bent)).normalize()
    mesh.position.copy(w.at).addScaledVector(dir, -0.006)
    mesh.quaternion.setFromUnitVectors(v(0, 1, 0), dir)
    mesh.scale.y = Math.max(1, (metres + 0.05) / SLEEVE)
  }

  /** The right hand round the revolver's grip, or the rifle's, in the gun's frame. */
  const RIGHT = {
    pistol: { at: v(0.0245, -0.0405, 0.0925), along: v(-0.06, -0.12, -1), palm: v(-1, 0.02, 0.1) },
    rifle: { at: v(0.0265, -0.055, 0.115), along: v(-0.05, 0.1, -1), palm: v(-1, 0.05, 0.05) },
  } as const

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
        revolver.trigger.rotation.x = TRIGGER.draws * Math.max(h.trigger, h.hammer * 0.45)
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
      const R = pistol ? RIGHT.pistol : RIGHT.rifle
      const finger = HAND.grip.index
      const squeeze = pistol ? Math.max(h.trigger, h.shot !== null && h.shot < 0.12 ? 1 : 0) : h.shot !== null && h.shot < 0.12 ? 1 : 0
      const [thumbOut, thumbOver, ...thumbRest] = HAND.grip.thumb
      // The thumb goes up to the spur and draws it back.
      const thumbing = pistol ? Math.sin(PI * clamp(h.hammer)) * (h.trigger > 0 ? 0 : 1) : 0
      const grip: HandPose = {
        ...HAND.grip,
        index: [finger[0], finger[1] - 0.12 * open, finger[2] + 0.26 * squeeze - 0.5 * open, finger[3] + 0.1 * squeeze],
        thumb: [thumbOut - 0.16 * thumbing, thumbOver - 0.42 * thumbing, ...thumbRest] as unknown as HandPose['thumb'],
      }
      const wrist = R.at.clone().applyMatrix4(gunTo)
      const rightHand: Wrist = { at: wrist, turn: frameOf(R.along, R.palm).premultiply(gunTurn), pose: grip }
      // R340: both of them on a jeep's wheel; the gun is in the coat.
      const W = h.wheel !== undefined && h.wheel.share > 0 ? h.wheel : null
      right.mesh.visible = cuffs[0].visible = gunned || W !== null
      if (W !== null) {
        const on = onWheel(W.right, 1, W.key, s, h.hurt), k = clamp(W.share), f = seconds <= 0 || rightWas === null ? 1 : 1 - Math.exp(-seconds / 0.09)
        const to: Wrist = { at: AWAY.at.clone().lerp(on.at, k), turn: AWAY.turn.clone().slerp(on.turn, k), pose: blend(HAND.rest, on.pose, k) }
        const from = rightWas ?? to, hold: Wrist = { at: from.at.clone().lerp(to.at, f), turn: from.turn.clone().slerp(to.turn, f), pose: blend(from.pose, to.pose, f) }
        rightWas = hold
        right.write(hold.pose)
        place(right.mesh, hold)
        dress(cuffs[0], hold, 1, 0, k)
      } else rightWas = null
      if (gunned && W === null) {
        right.write(rightHand.pose)
        place(right.mesh, rightHand)
        dress(cuffs[0], rightHand, 1, open)
      }
      // ---- a dressing (R372): the right forearm, which bleeds, held up across him, its hand shut on the pain; the left goes round it with the roll, and pulls its end tight
      let winds: { readonly roll: Wrist; readonly at: Vector3; readonly here: number } | null = null
      if (h.binding !== null && h.drawn < 0.05) {
        const t = h.binding, wound = Math.min(between(t, BINDING.from, BINDING.to), 0.999), comes = between(t, 0, 0.1) * (1 - between(t, 0.93, 1))
        const low = held(v(0.27, -0.42, -0.2), v(-0.25, 0.55, -0.8), v(-0.8, 0.1, 0.3), HAND.rest), across = held(v(-0.018, 0.004 + 0.006 * Math.sin(s * 9), -0.36), v(-0.66, 0.42, -0.3), v(0.25, -0.5, 0.8), blend(HAND.rest, HAND.fist, 0.55 + 0.45 * between(t, 0.74, 0.84)))
        const arm: Wrist = { at: low.at.lerp(across.at, comes), turn: low.turn.slerp(across.turn, comes), pose: blend(HAND.rest, across.pose, comes) }
        rightWas = arm
        right.mesh.visible = cuffs[0].visible = true
        right.write(arm.pose)
        place(right.mesh, arm)
        dress(cuffs[0], arm, 1)
        cuffs[0].updateMatrix()
        const roll = v(...wrapAt(wound, 0.02)).applyMatrix4(cuffs[0].matrix), pulled = between(t, BINDING.to, BINDING.tightAt) * (1 - between(t, 0.88, 1)), here = between(t, 0.06, 0.2) * (1 - between(t, 0.9, 1))
        const grips = held(roll.clone().add(v(-0.078 - 0.06 * pulled, -0.034 + 0.05 * pulled, 0.045)), v(0.72, 0.5, -0.42), v(0.35, -0.75, -0.3), pulled > 0 ? blend(HAND.pinch, HAND.fist, pulled) : HAND.pinch)
        winds = { at: roll, here, roll: { at: DOWN.at.clone().lerp(grips.at, here), turn: DOWN.turn.clone().slerp(grips.turn, here), pose: blend(HAND.rest, grips.pose, here) } }
      }
      blood.hand.visible = blood.cuff.visible = h.hurt

      // ---- the left hand: where it is wanted most
      const inGun = (p: Vector3): Vector3 => p.applyMatrix4(gunTo)
      const gunWay = (d: Vector3): Vector3 => d.applyQuaternion(gunTurn)
      const underFore = (): Wrist => ({ at: inGun(FORE_HOLD.at.clone()), turn: gunTurn.clone().multiply(FORE_HOLD.turn), pose: FORE_HOLD.pose })
      let want: Wrist | null = null
      let near = 0.075, inHand: Pick<AtCylinder, 'shut' | 'fingers'> & { readonly n: number } | null = null
      let palmful = 0, rolled = false, lamped = false, writes: ReturnType<typeof atPaper> | null = null
      if (winds !== null) {
        want = winds.roll
        near = 0.03
      } else if (h.torn !== undefined && h.torn.seconds < TORN.gone) {
        // R447: jerked out from behind the terminal with all of it in his fist, held before his eyes, and let fall.
        const t = h.torn.seconds, k = between(t, 0, TORN.up), show = tornShown(s), away = between(t, TORN.lets + 0.1, TORN.gone), from = v(h.torn.at.x, h.torn.at.y, h.torn.at.z)
        const at = from.lerp(show.at, k).add(v(0, 0.05 * Math.sin(PI * k), 0.03 * Math.sin(PI * k)))
        want = { at: at.lerp(DOWN.at, away), turn: show.turn.clone().slerp(DOWN.turn, away), pose: blend(HAND.fist, HAND.open, between(t, TORN.lets - 0.06, TORN.lets + 0.12)) }
        near = 0.02
      } else if (h.bottle !== undefined) {
        // R433: carried upright before him on the left; held out, from under it, its teat where the mouth is.
        const swing = v(lag.x * 0.5, breath * 1.2 - 0.03 * low, 0), k = smooth(h.bottle.held?.share ?? 0), taken = between(h.bottle.took, 0, 0.45)
        const out = h.bottle.held === undefined ? BOTTLE_CARRIED : bottleOut(h.bottle.held.at, h.bottle.held.way)
        want = { at: DOWN.at.clone().lerp(BOTTLE_CARRIED.at, taken).add(swing).lerp(out.at, k), turn: BOTTLE_CARRIED.turn.clone().slerp(out.turn, k), pose: HAND.bottle }
        near = k > 0.95 ? 0.02 : 0.06
      } else if (h.took !== null && h.took.what === 'lamp' && h.took.seconds < 1.05 * tookFor('lamp')) {
        // Held up by its strap, burning; then down to where he carries it.
        const away = between(h.took.seconds / tookFor('lamp'), 0.6, 1), to = gunned && pistol && h.lamp?.on === true ? LAMP_OUT : DOWN
        want = { at: LAMP_FOUND.at.clone().lerp(to.at, away), turn: LAMP_FOUND.turn.clone().slerp(to.turn, away), pose: HAND.fist }
        lamped = true
        near = 0.06
      } else if (h.took?.what === 'pen' && h.took.seconds < PEN_OUT.seconds) {
        // R445: out of his coat with the pen, to and fro over the folded map, and away.
        writes = atPaper(h.took.seconds / PEN_OUT.seconds)
        const k = penShare(h.took.seconds / PEN_OUT.seconds), { wrist } = writes
        want = { at: DOWN.at.clone().lerp(wrist.at, k), turn: DOWN.turn.clone().slerp(wrist.turn, Math.min(1, 2 * k)), pose: wrist.pose }
        near = 0.02
      } else if (h.took?.own === true && h.took.seconds < tookFor(h.took.what, true)) {
        // 430: into his coat, and up out of it with the dressing he carries, looked at, and back.
        const t = h.took.seconds / tookFor(h.took.what, true), show = held(v(-0.085, -0.17, -0.33), v(0.55, 0.42, -0.72), v(0.05, 0.92, 0.42), HAND.cup)
        const up = between(t, OWN_ROLL.in, OWN_ROLL.up) * (1 - between(t, OWN_ROLL.down, 1))
        want = { at: DOWN.at.clone().lerp(show.at, up), turn: DOWN.turn.clone().slerp(show.turn, up), pose: blend(HAND.fist, HAND.cup, up) }
        rolled = h.took.what === 'roll' && t > OWN_ROLL.in && t < 0.97
        near = 0.05
      } else if (h.took !== null && h.took.own !== true && h.took.seconds < 1.05 * tookFor(h.took.what)) {
        // Brought up before the eye with what it took lying in it, looked at, and away into the coat.
        const t = h.took.seconds / tookFor(h.took.what)
        const show = held(v(-0.085, -0.17, -0.33), v(0.55, 0.42, -0.72), v(0.05, 0.92, 0.42), HAND.cup)
        const away = between(t, 0.62, 1.0)
        want = { at: show.at.clone().lerp(DOWN.at, away), turn: show.turn.clone().slerp(DOWN.turn, away), pose: blend(HAND.cup, HAND.fist, away) }
        palmful = h.took.what === 'box' ? -1 : Math.min(6, h.took.rounds)
        rolled = h.took.what === 'roll' && away < 0.95
        near = 0.06
      } else if (pistol && open > 0.02) {
        const c = leftAtCylinder(h, gunTo, gunTurn, revolver.crane.rotation.z, loaded, loads)
        loaded = h.loading?.of === 'round' || (loaded && h.turn !== 0)
        if (c.at !== atWas) {
          const was = leftWas ?? DOWN
          offAt = was.at.clone().sub(c.wrist.at)
          offTurn = was.turn.clone().multiply(c.wrist.turn.clone().invert())
          poseWas = was.pose
          since_ = 0
          atWas = c.at
        }
        since_ += seconds
        const off = seconds <= 0 ? 0 : 1 - smooth(since_ / (h.shuts === true ? 0.13 : 0.2))
        want = { at: c.wrist.at.clone().addScaledVector(offAt, off), turn: new Quaternion().slerp(offTurn, off).multiply(c.wrist.turn), pose: blend(c.wrist.pose, poseWas, off) }
        // Its own as well, till the round is at its chamber.
        const { loading } = h, free = h.shuts === true || (loading === null && h.turn !== 0) ? 0 : loading?.of === 'round' ? 1 - between(loading.share, 0.2, ROUND.over) : 1
        want.at.add(shaking(s, 2.1).multiplyScalar(0.0009 * nerves * free))
        near = 0
        inHand = { n: c.palm, shut: c.shut, fingers: c.fingers }
      } else if (mag > 0.02) {
        // Off the fore-end, opened and under it, to the magazine while that is in its well; and from then on the two are one.
        const { at, turn } = magazineTo(mag), on = wristOn(at, turn), comes = between(mag, 0.02, COMES_TO_IT), away = Math.sin(PI * comes), cradles = underFore()
        want = { at: cradles.at.clone().lerp(on.at, comes).add(gunWay(v(-0.035 * away, -0.05 * away, 0))), turn: cradles.turn.clone().slerp(on.turn, comes), pose: blend(blend(cradles.pose, MAGAZINE_HOLD.pose, comes), HAND.open, 0.8 * away) }
        near = 0
      } else if (W !== null) {
        const on = onWheel(W.left, -1, false, s, h.hurt), k = clamp(W.share)
        want = { at: DOWN.at.clone().lerp(on.at, k), turn: DOWN.turn.clone().slerp(on.turn, k), pose: blend(HAND.rest, on.pose, k) }
        near = 0.09
      } else if (h.reach !== null && h.reach.share > 0) want = h.reach.grip === 'arm' ? onHisArm(h.reach, gunned ? rightHand : null, s, smooth(h.low)) : reaching(h.reach, s, h.hurt)
      else if (gunned && pistol && up > 0.05) {
        // Over the right hand from the left, as the gun comes up.
        const over = held(inGun(v(-0.032, -0.0665, 0.076)), gunWay(v(0.32, -0.02, -1)), gunWay(v(1, 0.1, 0.22)), HAND.over)
        const k2 = between(h.raised, 0.15, 0.85)
        want = { at: DOWN.at.clone().lerp(over.at, k2), turn: DOWN.turn.clone().slerp(over.turn, k2), pose: blend(HAND.rest, HAND.over, k2) }
        near = up > 0.9 ? 0.02 : 0.05
      } else if (h.lamp !== undefined && gunned && ((h.lamp.on && pistol) || h.lamp.seconds < LAMP.handSeconds)) {
        // R381: the revolver leaves his left hand free for it while it burns; with the long gun it hangs at his coat, and the hand is at it only as he switches it.
        const swing = pistol ? lag.x * 0.8 : 0
        want = { at: LAMP_OUT.at.clone().add(v(swing, breath * 1.4 - 0.05 * low, 0)), turn: LAMP_OUT.turn.clone().multiply(turnOf(0, 0, swing * 2)), pose: HAND.fist }
        lamped = true
        near = 0.07
      } else if (gunned && !pistol) {
        want = underFore()
        near = 0.02
      }
      // R447: behind a terminal it stays where it is, however fast he turns his head.
      if (h.torn === undefined && h.reach?.grip === 'behind' && h.reach.done !== null && h.reach.share > 0.98) near = 0
      const to = want ?? DOWN
      const from: Wrist = leftWas ?? to
      const f = seconds <= 0 || near === 0 ? 1 : Math.min(1 - Math.exp(-seconds / near), (FREE_HAND * seconds) / Math.max(1e-6, from.at.distanceTo(to.at)))
      const now: Wrist = { at: from.at.clone().lerp(to.at, f), turn: from.turn.clone().slerp(to.turn, f), pose: blend(from.pose, to.pose, f) }
      leftWas = now
      if (inHand === null) atWas = null
      const seen = want !== null || now.at.distanceTo(DOWN.at) > 0.05
      left.mesh.visible = cuffs[1].visible = seen
      if (seen) {
        left.write(now.pose)
        place(left.mesh, now)
        // R447: in behind a terminal it goes from his shoulder, near his eye, straight on past the lamp of whatever stands there.
        dress(cuffs[1], now, -1, 0, h.reach === null ? 0 : clamp(h.reach.share), h.reach?.grip === 'behind' && h.reach.done !== null ? v(-0.3, -0.46, 0.06) : null)
      }

      // ---- the lamp under his fist, hanging as it is heavy, whichever way the hand is turned
      lamps.forEach((mesh, i) => {
        mesh.visible = seen && (lamped || (h.lamp !== undefined && lampWas && now.at.distanceTo(DOWN.at) > 0.08 && want === null)) && (h.lamp?.on === true) === (i === 1)
        if (!mesh.visible) return
        mesh.position.set(...LAMP_HELD.strap).applyQuaternion(now.turn).add(now.at)
        // Just found, its glass is toward him, and he turns it from him.
        const faces = h.took?.what === 'lamp' ? 2.5 * (1 - between(h.took.seconds / tookFor('lamp'), 0.22, 0.52)) : 0
        mesh.quaternion.copy(turnOf(-0.05 + lag.y * 2, 0.06 + faces, -lag.x * 3))
        mesh.position.add(v(0, -LAMP_HELD.under, 0).applyQuaternion(mesh.quaternion))
      })
      lampWas = lamped || (lampWas && want === null && seen)

      // ---- the bottle, whichever is as full
      bottles.forEach((mesh, i) => {
        mesh.visible = seen && h.bottle?.parts === i
        if (!mesh.visible) return
        mesh.quaternion.copy(now.turn).multiply(IN_HAND.turn)
        mesh.position.copy(IN_HAND.at).applyQuaternion(now.turn).add(now.at).add(v(0, -BOTTLE.grip, 0).applyQuaternion(mesh.quaternion))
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
      wrap.roll.visible = winds !== null && winds.here > 0.5 && wound < 1
      if (winds !== null) {
        wrap.roll.position.copy(winds.at)
        wrap.roll.quaternion.copy(cuffs[0].quaternion)
        wrap.roll.scale.set(1.05 - 0.6 * wound, 1, 1.05 - 0.6 * wound)
      }

      // ---- the small things: in the palm, between the fingers, falling
      const hand = new Matrix4().compose(now.at, now.turn, v(1, 1, 1))
      const drops = h.torn === undefined ? 0 : Math.max(0, h.torn.seconds - TORN.lets)
      wires.visible = h.torn !== undefined && winds === null && drops < 0.6
      if (wires.visible) {
        const holds = drops > 0 ? tornShown(s) : now
        wires.position.copy(holds.at).add(v(-0.05 * drops, -TORN.falls * drops * drops, 0))
        wires.quaternion.copy(holds.turn).multiply(turnOf(1.7 * drops, 0, 2.3 * drops))
      }
      if (rolled && seen) {
        wrap.roll.visible = true
        hand.clone().multiply(new Matrix4().compose(v(0, 0.062, 0.045), new Quaternion().setFromEuler(new Euler(0, 0.15, 0.2)), v(1.5, 1.35, 1.35))).decompose(wrap.roll.position, wrap.roll.quaternion, wrap.roll.scale)
      }
      // The pen goes with the hand, wherever it has got to.
      penned.put(writes === null || !seen ? [] : [hand.clone().multiply(new Matrix4().compose(writes.wrist.at, writes.wrist.turn, v(1, 1, 1)).invert()).multiply(writes.pen)])
      folded.put(writes === null || !seen ? [] : [writes.sheet])
      const inPalm = (i: number): Matrix4 => {
        const [x, y] = PALMED[i]!
        // Lying across the palm, their points toward the fingers, each a little askew.
        return hand.clone().multiply(new Matrix4().compose(v(-x, y, 0.0265), new Quaternion().setFromEuler(new Euler(PI / 2 + 0.12, 0, 0.12 * Math.sin(i * 2.6))), v(1.12, 1.12, 1.12)))
      }
      const big = new Matrix4().makeScale(ROUND_SIZE, ROUND_SIZE, ROUND_SIZE)
      if (inHand !== null) {
        const { fingers } = inHand, at = fingers === null ? null : 'inHand' in fingers ? hand.clone().multiply(fingers.inHand) : gunTo.clone().multiply(fingers.inGun)
        palmed.put(seen ? palmedRounds(inHand.n, inHand.shut, loads).map((m) => hand.clone().multiply(m)) : [])
        inFingers.put(at === null ? [] : [at.clone().multiply(big)])
        took_ = { n: inHand.n, fingers: at === null ? null : hand.clone().invert().multiply(at) }
      } else {
        // Shut on what he has in his hand, he takes it to the coat.
        const keeps = want === null && seen ? took_ : (took_ = { n: 0, fingers: null })
        palmed.put(!seen ? [] : keeps.n > 0 ? palmedRounds(keeps.n, 1, loads).map((m) => hand.clone().multiply(m)) : Array.from({ length: Math.max(0, palmful) }, (_, i) => inPalm(i)))
        inFingers.put(seen && keeps.fingers !== null ? [hand.clone().multiply(keeps.fingers).multiply(big)] : [])
      }
      cake.put(seen && ((h.reach?.grip === 'offer' && h.reach.share > 0.3) || (h.took?.what === 'treats' && h.took.seconds < 0.95 * tookFor('treats'))) ? [hand.clone().multiply(new Matrix4().compose(v(0, 0.066, 0.036), new Quaternion().setFromEuler(new Euler(0, 0.4, 0.2)), v(1, 1, 1)))] : [])
      carton.put(seen && palmful < 0 ? [hand.clone().multiply(new Matrix4().compose(v(0, 0.062, 0.04), new Quaternion().setFromEuler(new Euler(0, 0, 0.2)), v(1, 1, 1)))] : [])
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

/** R340: a hand on a jeep's wheel at the rim's point `at`, `side` -1 the left; or the right one at the key, between finger and thumb. */
function onWheel(at: { readonly x: number; readonly y: number; readonly z: number }, side: 1 | -1, key: boolean, s: number, hurt: boolean): Wrist {
  const shake = hurt ? 0.0022 : 0.0009, p = v(at.x + shake * Math.sin(s * 31 + side), at.y + shake * Math.sin(s * 37 + 2 * side), at.z)
  if (key) return held(p.add(v(0.03, -0.045, 0.155)), v(-0.2, 0.18, -1), v(-0.75, -0.5, -0.2), HAND.pinch)
  return held(p.add(v(side * 0.03, -0.062, 0.078)), v(side * -0.3, 0.66, -0.72), v(side * -0.22, -0.55, -0.8), HAND.fist)
}

/** R372: the free hand on his other forearm, where it bleeds: laid there while it only waits, shut on it as it presses. */
function onHisArm(r: Reach, right: Wrist | null, s: number, low: number): Wrist {
  const presses = r.done !== null
  // Across before him to the right arm's wrist, over the top of it, all of the hand in the frame: it is the sign that E does something. The arm itself hangs below the frame.
  // Beside the gun, which that arm holds: laid farther over, his fingers were in its cylinder (2026-12-27); and `low`, with the gun laid over to the left, farther from it.
  const at = v(-0.045, -0.1 - (presses ? 0.012 : 0) + 0.002 * Math.sin(s * 5), -0.36).add(right === null ? v(0, 0, 0) : v(0, Math.min(0, right.at.y + 0.2) * 0.3, 0)).add(v(-0.085, -0.02, 0.035).multiplyScalar(right === null ? 0 : low)), out = held(at, v(0.9, -0.3, -0.3), v(-0.2, -0.86, -0.46), presses ? HAND.hook : HAND.open), k = clamp(r.share)
  return { at: DOWN.at.clone().lerp(out.at, k), turn: DOWN.turn.clone().slerp(out.turn, k), pose: blend(HAND.rest, out.pose, k) }
}

/** How far under the look a waiting hand's wrist may lie, for each metre before the eye: its fingers are in the frame. */
const SEEN_DOWN = 0.38
/** The same for the hand he leans on: its back is seen, and his weight on it. */
const LEAN_DOWN = 0.4
/** R447: his fist with the wires in it before his eyes. */
const tornShown = (s: number): Wrist => held(v(-0.12 + 0.002 * Math.sin(s * 31), -0.165 + 0.002 * Math.sin(s * 37), -0.4), v(0.42, 0.62, -0.62), v(0.2, -0.62, -0.72), HAND.fist)
/** The free hand gone out to a thing it can use (OwnHands.reach): open and a little unsure while it waits; closed on it and straining while it works it. */
function reaching(r: Reach, s: number, hurt: boolean): Wrist {
  const at = v(r.at.x, r.at.y, r.at.z)
  // Behind the eye or under the feet it is reached for only so far down. (R447: but an arm that is in behind something stays there, whichever way he looks.)
  const stays = r.behind !== undefined && r.done !== null
  if (at.z > -0.18 && !stays) at.z = -0.18
  // 592: tapped at and not held, it has hold of it as when it works it, and slides off.
  const working = r.done !== null || (r.tries !== undefined && r.grip !== 'wheel')
  const shake = (hurt ? 1.6 : 1) * (r.tries !== undefined ? 0.002 + 0.0062 * r.strain : working ? 0.0016 + 0.0052 * r.strain : 0.0011)
  const tremble = v(Math.sin(s * 41) + Math.sin(s * 27 + 2), Math.sin(s * 47 + 1) + Math.sin(s * 23), 0).multiplyScalar(shake)
  const far = at.length()
  const dir = at.clone().normalize()
  let wrist: Vector3, along: Vector3, palm: Vector3, pose: HandPose
  switch (r.grip) {
    case 'lever':
      // Over the bar from above, the fingers down its far side; leaning on it, the wrist high.
      // While it only waits, the palm is held up and out to it, so that it is seen to be a hand.
      along = working ? v(dir.x * 0.3 + 0.14, 0.16, -1) : v(dir.x * 0.4 + 0.2, 0.75, -0.8)
      palm = working ? v(0.05, -1, -0.16) : v(0.1, -0.75, -0.75)
      wrist = at.clone().add(working ? v(-0.02, 0.018, 0.085) : v(-0.035, -0.09, 0.13))
      pose = working ? HAND.hook : HAND.open
      break
    case 'offer':
      // R389: the open palm, up, held out low before him as far as his arm goes, and still.
      along = v(dir.x * 0.5 + 0.12, 0.02, -1)
      palm = v(0.06, 1, 0.1)
      wrist = v(Math.max(-0.24, Math.min(0.02, at.x * 0.3 - 0.06)), working ? -0.2 : -0.27, working ? -0.5 : -0.36)
      pose = HAND.cup
      break
    case 'lean': {
      // 555: flat on the edge, its fingers over it, his weight behind it. Up against a thing its edge lies under the frame: the hand is then in the frame's foot, over where it lies.
      along = v(dir.x * 0.3 + 0.2, 0.05, -1)
      palm = v(0.05, -1, 0.05)
      wrist = at.clone().add(v(-0.01, 0.03, 0.13))
      wrist.z = Math.min(wrist.z, -0.4)
      wrist.y = Math.max(wrist.y, LEAN_DOWN * wrist.z)
      pose = HAND.hook
      break
    }
    case 'wheel': {
      // Its rim taken at two o'clock and brought round, a new hold every sixth of a turn.
      // By himself (445) he has it, draws it round as far as it comes, and slides off it down and toward him, his fingers opening.
      const turns = (r.done ?? 0) * 6, T = r.tries
      const a = 0.9 - (turns % 1) * (tau / 6) * (working ? 1 : 0) - 0.5 * (T?.pull ?? 0)
      const out = r.rim ?? 0.175, rim = at.clone().add(v(r.across?.x ?? 1, r.across?.y ?? 0, r.across?.z ?? 0).multiplyScalar(Math.sin(a) * out)).add(v(0, Math.cos(a) * out, 0))
      along = v(dir.x * 0.3 + 0.32, 0.72, -0.7)
      palm = v(0.25, -0.6, -0.75)
      wrist = rim.add(v(-0.045, -0.075, 0.07))
      if (T !== undefined) wrist.add(v(-0.03 * T.slip, -0.115 * T.slip + 0.012 * T.grip, 0.075 * T.slip - 0.02 * T.grip))
      pose = T !== undefined ? blend(HAND.open, HAND.fist, T.grip) : working ? blend(HAND.fist, HAND.open, Math.max(0, Math.sin(((turns % 1) - 0.82) * PI * 5)) * ((turns % 1) > 0.82 ? 1 : 0)) : HAND.open
      break
    }
    case 'crank':
      if (r.across !== undefined) {
        // A handle that lies along a line: the fist closed round that from over it, his forearm from below and the left, and round with it.
        const line = v(r.across.x, r.across.y, r.across.z).normalize(), stands = Math.abs(line.y) > 0.8, from = stands ? v(0.3, 0, -0.95) : v(0.62, 0.4, -0.55)
        along = from.addScaledVector(line, -from.dot(line)).normalize()
        palm = v(0, 0, 0).crossVectors(along, line)
        // Round a rail that stands up, his palm is on its left and his fingers come round it to him.
        if (stands ? palm.x < 0 : palm.y > 0) palm.negate()
        wrist = at.clone().addScaledVector(along, working ? -0.088 : -0.1).addScaledVector(palm, working ? -0.03 : -0.075)
        pose = working ? HAND.fist : HAND.open
        break
      }
      // Closed over the knob from above, and round with it.
      along = v(dir.x * 0.3 + 0.24, 0.42, -0.95)
      palm = v(0.12, -0.92, -0.36)
      wrist = at.clone().add(v(-0.03, working ? 0.02 : 0.05, working ? 0.075 : 0.13))
      pose = working ? HAND.fist : HAND.open
      break
    case 'push':
      // R447: the flat of it on the plate, the fingers up, his arm behind it.
      along = v(dir.x * 0.25 + 0.16, 1, -0.22)
      palm = v(0.02, 0.18, -1)
      wrist = at.clone().add(v(-0.015, -0.1, working ? 0.03 : 0.12))
      pose = HAND.open
      break
    case 'behind': {
      // R447: in along the casing's side, and round behind it, the fingers after whatever is there.
      const B = r.behind ?? { in: 0, into: { x: 0, y: 0, z: -1 } }, into = v(B.into.x, B.into.y, B.into.z), across = v(r.across?.x ?? 1, r.across?.y ?? 0, r.across?.z ?? 0)
      along = into.clone().multiplyScalar(1 - 0.8 * B.in).add(across.clone().multiplyScalar(0.18 + 0.85 * B.in)).add(v(0, working ? 0.05 : 0.2, 0))
      palm = across.clone().multiplyScalar(0.95 - 0.7 * B.in).add(into.clone().multiplyScalar(-0.85 * B.in)).add(v(0, -0.25, 0))
      wrist = at.clone()
      pose = working ? blend(HAND.open, HAND.fist, clamp((r.strain - 0.15) / 0.5)) : HAND.open
      break
    }
    case 'press':
      along = dir.clone().add(v(0.2, 0.42, 0))
      palm = v(0.35, -0.8, -0.35)
      wrist = at.clone().addScaledVector(dir, working ? -0.178 : -0.225)
      pose = HAND.point
      break
    default:
      // Down and out to something small, the palm under, the fingers about to close.
      along = dir.clone().add(v(0.18, 0.5, -0.1))
      palm = v(0.35, -0.8, -0.4)
      wrist = at.clone().addScaledVector(dir, -0.17).add(v(-0.03, 0.02, 0))
      pose = working ? HAND.pinch : HAND.open
  }
  if (r.tries !== undefined && r.grip !== 'wheel') {
    wrist.add(v(-0.03 * r.tries.slip, -0.115 * r.tries.slip, 0.09 * r.tries.slip))
    pose = blend(HAND.open, pose, r.tries.grip)
  }
  const reach = wrist.length()
  const most = working ? ARM + 0.16 : ARM + 0.16 * (r.tries?.grip ?? 0)
  if (reach > most && !stays) wrist.multiplyScalar(most / reach)
  // R369: the hand gone out is how he knows that E does something (far-5, 769 and 788), so it is seen to be out: to what lies at his feet it points down from the
  // frame's lower edge, and is not itself below it.
  if (!working && r.grip !== 'lean' && wrist.y < SEEN_DOWN * wrist.z) { wrist.z = Math.min(wrist.z, -0.42); wrist.y = SEEN_DOWN * wrist.z }
  // Too near the eye it would fill the picture: a hand is never held against the face.
  if (far < 0.35 && !stays) wrist.z = Math.min(wrist.z, -0.24)
  wrist.add(tremble)
  const out = held(wrist, along, palm, pose)
  const k = clamp(r.share)
  return { at: DOWN.at.clone().lerp(out.at, k), turn: DOWN.turn.clone().slerp(out.turn, k), pose: blend(HAND.rest, out.pose, k) }
}

