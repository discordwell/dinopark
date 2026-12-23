import { keeperLengths } from '../keeper-poses.ts'
import { calling, callLengths } from '../night-reads.ts'
import { LARGE } from '../../../../core/data/animals.ts'
import { breakdown, limpFoot, recoil, recoilSeconds } from '../answers.ts'
import {
  Cut,
  brick,
  cream,
  gold,
  ink,
  animalRig,
  ease,
  shadowStep,
  breath, stunLengths, hurtSpeed,
  resistance, saveBeats, saveLengths, windUp, riseSeconds, restOnFloor,
  lemon,
  orange,
  paper,
  PI,
  red,
  tau,
  tile,
  type Press,
  plain,
  allOver,
  taller,
  define,
  hide,
  loft,
  step,
  knee,
  twins,
  warningDisplay,
} from '../kit.ts'
import * as T from 'three'
import { bearing } from '../bodies/bearing.ts'
import { fillLimb, fillTrunk, girthOf } from '../bodies/build.ts'
import { grown } from '../bodies/crowns/index.ts'
import { dress } from '../bodies/markings.ts'

const flankOf = (night: boolean) => night ? '#f27526' : '#ff7014'
const umber = '#98353b',
  throat = '#ffe399',
  mask = '#3f293d'
function tooth(m: Cut, x: number, y: number, z: number, h: number, r: number, col = paper) {
  m.surface = col === ink ? tile.hide : tile.tooth
  m.lathe(
    col,
    [
      [y, r, r, x, z],
      [y + h, 0.008, 0.009, x, z - 0.048],
    ],
    4,
    false,
  )
  m.surface = tile.hide
}
function skull(m: Cut) {
  const flank = flankOf(m.night)
  loft(
    m,
    [
      [-0.45, 0.03, 0.48, 0.43],
      [0.02, 0.11, 0.79, 0.76],
      [0.52, 0.06, 0.84, 0.79],
      [1, 0.03, 0.73, 0.62],
      [1.47, 0.07, 0.66, 0.54],
      [2, 0.09, 0.65, 0.55],
      [2.29, 0.01, 0.5, 0.41],
      [2.4, 0.03, 0.31, 0.25],
    ],
    (j, i) =>
      i === 5 || i === 6
        ? mask
        : i === 4 || i === 7
          ? throat
          : i === 0 || i === 11
            ? gold
            : j === 1 || (j === 2 && (i === 2 || i === 9))
              ? mask
              : flank,
    12,
  )
  m.surface = tile.hide
  m.endShadow()
  for (const s of [-1, 1]) {
    // Eye socket, glint and heavy lachrymal ridge
    m.at([s * 0.765, 0.25, 0.59], (s * PI) / 2, () => {
      m.lathe(
        mask,
        [
          [-0.25, 0.19, 0.09],
          [0, 0.38, 0.15],
          [0.31, 0.31, 0.057],
        ],
        7,
      )
      m.at(
        [-0.076, 0.04, 0.158],
        0,
        () => {
          m.surface = m.night ? tile.pin : tile.hide
          m.post(m.night ? paper : lemon, 0, 0, 0, m.night ? 0.047 : 0.175, 0.06, m.night ? 0.044 : 0.16, 10)
          m.surface = tile.hide
          if (!m.night) m.post(ink, 0, 0.036, 0, 0.109, 0.053, 0.11, 7)
        },
        1,
        0,
        PI / 2,
      )
      m.beam(m.night ? umber : gold, [-0.41, 0.11, 0.19], [0.33, 0.48, 0.15], 0.175)
    })
    m.beam(mask, [s * 0.616, 0.21, 1.88], [s * 0.646, 0.28, 1.71], 0.115)
    const great = 1 + 0.42 * taller(m.press.traits, 'horns')
    for (let i = 0; i < 2; i++) {
      const z = 0.54 - i * 0.59
      m.lathe(
        i ? umber : red,
        [
          [0.52 - i * 0.069, 0.23, 0.31, s * 0.42, z],
          [0.52 + (0.56 - i * 0.083) * great, 0.15 * great, 0.23 * great, s * (0.42 + 0.11 * great), z - 0.23 * great],
          [0.52 + (0.67 - i * 0.18) * great + 0.3 * (great - 1), 0.033, 0.024, s * (0.42 + 0.2 * great), z - 0.58 * great],
        ],
        6,
      )
    }
    for (let i = 0; i < 9; i++) {
      const z = 0.69 + i * 0.179,
        w = i < 3 ? 0.622 : i < 8 ? 0.55 : 0.39
      const chipped = m.night && s < 0 && i === 6
      tooth(
        m,
        s * w,
        -0.31 - 0.14 * Math.max(0, 1 - i / 4),
        z,
        chipped ? -0.115 : -(i % 3 ? 0.32 : 0.42),
        0.103,
        m.night && s < 0 && i >= 5 && i <= 7 ? '#703834' : paper,
      )
    }
  }
  for (let i = -2; i <= 2; i++) tooth(m, i * 0.151, -0.24, 2.29 - 0.03 * Math.abs(i), i % 2 ? -0.41 : -0.36, 0.086)
}
function mandible(m: Cut) {
  loft(
    m,
    [
      [-0.15, 0, 0.52, 0.26],
      [0.31, -0.09, 0.68, 0.32],
      [1.12, -0.16, 0.6, 0.22],
      [1.79, -0.12, 0.49, 0.19],
      [2.04, -0.03, 0.3, 0.12],
    ],
    (_, i) => (i < 2 || i > 9 ? mask : throat),
    12,
  )
  if (m.night) m.surface = tile.display
  loft(
    m,
    [
      [0.02, 0.07, 0.32, 0.11],
      [0.74, -0.06, 0.39, 0.21],
      [1.41, 0, 0.31, 0.137],
      [1.75, 0.03, 0.15, 0.058],
    ],
    (j, i) => j === 0 ? mask : i === 5 || i === 0 ? brick : umber,
    6,
  )
  m.endShadow()
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      tooth(m, s * (0.55 - i * 0.024), -0.057, 0.48 + i * 0.207, i % 3 ? 0.216 : 0.28, 0.082, cream)
}

function tyrant(press: Press) {
  const flank = flankOf(press.night)
  const root = new T.Group(),
    m = hide(press)
  if (press.night) m.surface = tile.flank
  loft(
    m,
    [
      [-2.31, 3.19, 0.49, 0.54],
      [-1.7, 3.32, 0.78, 0.86],
      [-1.48, 3.32, 0.85, 0.94],
      [-0.82, 3.31, 1.01, 1.22],
      [-0.56, 3.3, 1.08, 1.3],
      [0.16, 3.27, 1.17, 1.4],
      [0.42, 3.27, 1.18, 1.39],
      [1.13, 3.32, 1.12, 1.28],
      [1.39, 3.38, 1, 1.16],
      [1.85, 3.64, 0.82, 1.02],
      [2.18, 3.99, 0.71, 0.92],
      [2.48, 4.24, 0.75, 0.91],
      [2.81, 4.44, 0.61, 0.75],
      [3.16, 4.5, 0.45, 0.44],
    ],
    (j, i) =>
      i >= 4 && i <= 7
        ? throat
        : j % 2 === 1 && (i < 3 || i > 8)
          ? plain(press, 'tail', mask, allOver(press.traits) ? flank : '#c9461c')
          : i === 0 || i === 11
            ? gold
            : i === 3 || i === 8
              ? '#cc5323'
              : flank,
    12,
  )
  m.endShadow()
  for (let i = 0; i < 4; i++) {
    const z = 2.49 - i * 0.74,
      y = 4.64 - Math.abs(0.6 - z) * 0.3 + Math.max(0, z - 1) * 0.72
    m.lathe(
      red,
      [
        [y - 0.32, 0.13, 0.26, 0, z],
        [y + 0.16, 0.085, 0.08, 0, z - 0.34],
      ],
      5,
    )
  }
  for (const s of [-1, 1]) {
    m.beam(flank, [s * 0.84, 3.28, 1.36], [s * 1.08, 2.67, 1.5], 0.26)
    m.beam(gold, [s * 1.08, 2.67, 1.5], [s * 0.96, 2.77, 2.08], 0.17)
    for (const dx of [-0.11, 0.11]) tooth(m, s * 0.96 + dx, 2.78, 2.11, -0.3, 0.081, ink)
  }
  const tailCut = hide(press)
  loft(
    tailCut,
    [
      [-5.08, 0.71, 0.044, 0.061, 0.85],
      [-4.4, 0.37, 0.14, 0.17, 0.6],
      [-3.8, 0.03, 0.22, 0.24, 0.3],
      [-3.45, -0.11, 0.24, 0.28, 0.11],
      [-2.75, -0.29, 0.31, 0.34, -0.14],
      [-2.4, -0.29, 0.36, 0.4, -0.16],
      [-1.7, -0.24, 0.42, 0.47, -0.18],
      [-1.35, -0.16, 0.49, 0.56, -0.12],
      [-0.63, -0.07, 0.61, 0.71, -0.06],
      [0.22, 0, 0.74, 0.79],
    ],
    (j, i) => (i === 4 || i === 5 ? throat : j % 2 === 0 && j < 8 ? plain(press, 'tail', mask, flank) : flank),
    10,
  )
  const a = hide(press),
    b = hide(press)
  skull(a)
  mandible(b)
  grown(press, 'tyrannosaurus', { head: a, neck: m, trunk: m, tail: tailCut })
  const girth = girthOf(press.traits)
  fillTrunk(m, girth, 3.3, 1.2, 2.7)
  fillLimb(tailCut, girth, -4)
  const trunk = m.finish()
  root.add(trunk)
  const tail = tailCut.finish()
  tail.position.set(0, 3.26, -1.97)
  trunk.add(tail)
  const head = a.finish(),
    jaw = b.finish()
  const display = press.night ? warningDisplay([jaw]) : null
  trunk.add(head)
  head.add(jaw)
  head.name = 'skull'
  head.position.set(0, 4.53, 2.78)
  head.scale.setScalar(1.066)
  jaw.position.set(0, -0.43, 0.24)
  // Both sides have the same geometry. Three two-copy meshes share the leg draw.
  function legParts() {
    const thigh = hide(press),
      calf = hide(press),
      foot = hide(press)
    if (press.night) thigh.surface = calf.surface = tile.joint
    thigh.lathe(
      (i, j) => (j === 3 && i > 2 && i < 7 ? umber : flank),
      [
        [-1.68, 0.3, 0.35, 0, 0.79],
        [-1.35, 0.49, 0.52, 0, 0.72],
        [-0.74, 0.63, 0.79, 0, 0.38],
        [-0.05, 0.66, 0.87],
        [0.58, 0.53, 0.67, 0, -0.11],
        [0.89, 0.19, 0.3, 0, -0.15],
      ],
      10,
    )
    calf.lathe(
      (_, j) => (j ? orange : umber),
      [
        [-1.21, 0.21, 0.25, 0, -0.81],
        [-0.93, 0.27, 0.29, 0, -0.76],
        [-0.37, 0.36, 0.44, 0, -0.34],
        [0.07, 0.29, 0.32],
      ],
      8,
    )
    foot.lathe(
      flank,
      [
        [-0.59, 0.29, 0.41, 0, 0.31],
        [-0.31, 0.23, 0.25, 0, 0.14],
        [0.11, 0.18, 0.21],
      ],
      7,
    )
    for (let i = -1; i <= 1; i++) {
      const x = 0.23 * i,
        z = 0.98 - Math.abs(i) * 0.18
      loft(
        foot,
        [
          [0.1, -0.58, 0.13, 0.11, 0],
          [0.46, -0.57, 0.148, 0.176, x],
          [z, -0.61, 0.135, 0.118, x * 1.46],
          [z + 0.23, -0.703, 0.027, 0.023, x * 1.62],
        ],
        (j) => (j === 2 ? ink : gold),
        6,
      )
    }
    foot.shadowShape((c) => c.box(ink, 0, -0.52, 0.49, 0.74, 0.42, 1.24))
    return [thigh, calf, foot]
  }
  const poseLegs = twins(press, root, legParts())
  if (press.traits) {
    const legs = root.children.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh)
    dress(press.traits, { unit: trunk.geometry.userData.half as number, rump: -1.97, withers: 1.6, eyes: 2.78 + .63 }, [
      { mesh: trunk, where: 'trunk', from: 0 }, { mesh: tail, where: 'tail', from: -1.97 }, { mesh: head, where: 'head', from: 2.78 },
      ...legs.map((mesh, i) => ({ mesh, where: i === 2 ? 'foot' as const : 'leg' as const, from: 0, cut: 'limb' as const })),
    ])
  }
  function legs(solve: Parameters<typeof poseLegs>[0]) {
    poseLegs((s, chain) => {
      chain[0]!.rotation.set(0, 0, 0, 'XYZ')
      chain[2]!.rotation.set(0, 0, 0, 'XYZ')
      solve(s, chain)
    })
  }
  const lengths: Record<string, number> = {
    idle: 4,
    walk: 1.72,
    run: 1.07,
    attack: 1.42,
    roar: 3,
    death: 2,
    eat: 2.7,
    warn: 2.8,
    seize: 3.1,
    stunned: 2.4,
    saveApex: saveLengths.saveApex,
    struggleApex: saveLengths.struggleApex,
    rise: riseSeconds,
    ...stunLengths(1.72, 1.07),
    flinch: recoilSeconds,
    limp: 1.32,
    ...callLengths, ...keeperLengths, stumble: 1.98,
  }
  // Keep the hip travel inside the listed breadth, independent of world scale.
  const rig = new T.Group()
  rig.scale.x = 0.93
  rig.add(...root.children)
  root.add(rig)
  // Stay on the feet through the turn. A second shot breaks the stride.
  // Close the jaw over the guard before the weight goes onto the breast.
  // Both clocks share the same prone pose, down to the last toe.
  function buckle(t: number, rising: number, hurt = false, inhale = 0, stride = 0, run = false, phase?: number) {
    const { meet, down } = saveBeats.saveApex
    const { sink, push, lash, lock } = resistance(phase, t - meet)
    const dip = .19 * sink - .066 * push
    const rush = ease((t + windUp) / windUp)
    const snap = ease(t / 0.19), stagger = ease((t - 0.05) / 0.53)
    const turn = ease((t - 0.22) / 0.64)
    const flinch = Math.sin(PI * ease((t - 0.8) / 0.28))
    const strike = ease((t - 1.07) / 0.29)
    const bite = ease((t - meet + 0.035) / 0.14)
    const release = ease((t - meet - 0.21) / 0.41)
    const fall = ease((t - meet - 0.35) / (down - meet - 0.35))
    const nod = Math.sin(PI * ease((t - down + 0.32) / 0.32))
    const feet = ease((rising - 0.55) / 2.82)
    const lift = ease(rising / riseSeconds)
    const sag = 1 - lift
    const walk = hurt ? lift : 0
    const limp = walk * (0.5 - 0.5 * Math.cos(tau * (stride - 0.25))) ** 3
    const catchBreath = hurt ? fall * (1 - lift) * (0.032 + 0.076 * inhale) : 0
    const height = 3.26 - .62 * dip + 0.115 * inhale - 0.14 * walk - 0.21 * limp - (0.48 * stagger + 0.16 * flinch + 0.09 * strike - 0.16 * bite + 1.22 * fall) * (1 - feet)
    const lean = .13 * dip + (0.69 + 0.14 * rush - 0.32 * stagger - 0.12 * flinch + 0.18 * strike - 0.12 * fall + 0.045 * nod) * sag - catchBreath + 0.31 * walk + 0.052 * limp
    const roll = (0.17 * Math.sin(PI * turn) - 0.14 * flinch + 0.34 * fall) * sag - 0.123 * limp
    rig.position.y = rig.rotation.z = 0
    trunk.rotation.set(lean, 0, roll)
    trunk.position.set(0, 3.26, 0).applyQuaternion(trunk.quaternion).negate()
    trunk.position.y += height
    tail.rotation.set((-lean + 0.13 - 0.92 * fall) * sag + 0.081 * lift - 0.32 * walk + 0.055 * inhale,
      .08 * lash + 0.48 * (stagger - release) + 0.19 * Math.sin(0.37 + tau * stride) * lift, 0)
    head.position.z = 2.78
    head.rotation.set(
      (-0.13 + 0.43 * stagger - 0.13 * strike - 0.105 * fall - 0.21 * Math.sin(PI * lift)) * sag - 0.105 * inhale
        - lean + .1 * dip - .134 * lock + (press.night ? 0.455 : 0.07) * lift,
      -.059 * lock - 0.89 * (snap - turn) - 0.43 * release * sag + (press.night ? -0.355 : 0.12) * lift,
      .105 * lash - roll - 0.3 * fall * sag + 0.083 * limp, 'XYZ',
    )
    jaw.rotation.x = -.33 * lock + .07 * push + (0.55 + 0.32 * rush - 0.51 * stagger + 0.45 * strike - 0.75 * bite + 0.11 * release) * sag
      + (press.night ? 0.21 : 0.072) * lift + 0.27 * Math.sin(PI * lift) + 0.124 * inhale
    display?.(false)
    legs((s, chain) => {
      const [hip, joint, ankle] = chain as [T.Group, T.Group, T.Group]
      const stepBack = Math.sin(PI * ease((turn - (s > 0 ? 0.38 : 0)) / 0.62))
      const reach = s * 0.44 + stepBack * 0.51 - 0.96 * fall * (1 - feet)
      hip.position.set(s * 0.87, height, 0)
      const contact = (run ? 0.42 : 0.6) + 0.05 * s
      const u = (stride + (s > 0 ? 0.5 : 0)) % 1
      const foot = step(u, contact)
      const distance = run ? lengths.hurtRun! * hurtSpeed['animal.apex'].run : lengths.hurtWalk! * hurtSpeed['animal.apex'].walk
      const target = distance * (contact / 2 - u + ease(foot.swing))
      knee(hip, joint, ankle, 1.48, 1.05, reach + walk * (target - reach),
        height - 0.75 - 0.31 * stepBack - 0.31 * walk * foot.lift, 0, 0.72, -0.78)
    })
    restOnFloor(rig)
  }
  function limp(cycle: number, stumble=false) {
    const { hitch, buckle, sway } = breakdown(cycle)
    const height = 3.09 - .38 * buckle + .112 * hitch
    const pitch = .46 + .085 * buckle - .11 * hitch
    rig.position.y = rig.rotation.z = 0
    trunk.rotation.set(pitch, .072 * sway, .155 * buckle - .117 * hitch)
    trunk.position.set(0, 3.26, 0).applyQuaternion(trunk.quaternion).negate()
    trunk.position.y += height
    trunk.position.x += .32 * hitch - .18 * buckle
    tail.rotation.set(-pitch - .56 + .26 * buckle, .06 + .63 * hitch, 0)
    head.position.z = 2.78
    head.rotation.set(-pitch + .33 + .108 * buckle, -.14 * sway, -.14 * hitch, 'XYZ')
    jaw.rotation.x = .21 + .17 * buckle
    display?.(false)
    legs((s, chain) => {
      const [hip, joint, ankle] = chain as [T.Group, T.Group, T.Group]
      const { weak, reach, lift } = limpFoot(cycle, s, (stumble?lengths.stumble!:lengths.limp!) * LARGE.wanderSpeed)
      hip.position.set(s * .87 - (weak ? .23 * lift : 0), height + s * .87 * trunk.rotation.z, 0)
      knee(hip, joint, ankle, 1.48, 1.05, reach, hip.position.y - .75 - (weak ? .86 : .37) * lift,
        (weak ? .43 : .17) * lift, .72, -.78)
    })
  }

  // Rotate around the hip sockets. Let the long jaw come around before
  // the feet and keep the huge tail on the outside of a circling stride.
  function challenge(clip: keyof typeof callLengths, seconds: number) {
    const turn = clip === 'turnCall'
    const circle = clip === 'circleCall'
    const side = root.userData.packSide === -1 ? -1 : 1
    const c = calling(seconds, root.userData.callYaw)
    const u = seconds / callLengths[clip]
    const wave = Math.sin(tau * u)
    const note = turn ? c.voice : circle ? .5 + .5 * Math.cos(tau * u) : 0
    const lift = turn ? c.lift : 0
    const height = turn ? 3.19 + .13 * lift : circle ? 3.21 + .07 * Math.cos(2 * tau * u) : 2.93 + .052 * wave
    const pitch = turn ? .25 - .28 * lift - .078 * c.breath : circle ? .22 : -.08
    const twist = turn ? .34 * c.lead : circle ? .47 * side : 0
    rig.position.y = 0
    rig.rotation.set(0, turn ? c.pivot : 0, 0)
    trunk.rotation.set(pitch, twist, 0, 'YXZ')
    trunk.position.set(0, 3.26, 0).applyQuaternion(trunk.quaternion).negate()
    trunk.position.y += height
    tail.rotation.set(-pitch - .17, turn ? -1.08 * lift : circle ? -.7 * side + .15 * wave : 1.14 + .1 * wave, 0)
    head.position.z = 2.78
    head.rotation.set(.32 - pitch - .24 * note, turn ? .66 * c.lead : circle ? 1.1 * side : 0, 0, 'YXZ')
    jaw.rotation.x = turn ? .24 + .88 * note + .08 * c.breath : circle ? .32 + .65 * note : .05
    display?.(note > .3)
    legs((s, chain) => {
      const [hip, joint, ankle] = chain as [T.Group, T.Group, T.Group]
      const foot = step(u + (s > 0 ? .5 : 0), .55)
      // Four short plants, with the supporting foot left on its old
      // bearing until the other foot is down. Undo the rig's X scale.
      const first = ease((c.f - (s > 0 ? 3 : 0)) / 3)
      const second = ease((c.f - (s > 0 ? 9 : 6)) / 3)
      const mid = s > 0 ? .65 : .35
      const offset = turn ? c.delta * (mid * first + (1 - mid) * second - 1) - c.pivot : 0
      const up = turn ? (Math.sin(PI * first) + Math.sin(PI * second)) * Math.abs(c.delta / PI) : circle ? foot.lift : 0
      const reach = circle ? .66 * foot.forward : s * .44
      hip.position.set(s * .87, height, 0)
      const x = hip.position.x * rig.scale.x
      const dx = (x * Math.cos(offset) + reach * Math.sin(offset) - x) / rig.scale.x
      const dz = reach * Math.cos(offset) - x * Math.sin(offset)
      const drop = height - .75 - .37 * up
      knee(hip, joint, ankle, 1.48, 1.05, dz, Math.hypot(drop, dx), .14 * up, .72, -.78)
      if (turn) {
        hip.rotation.set(hip.rotation.x, 0, Math.atan2(dx, drop), 'ZXY')
        ankle.quaternion.multiplyQuaternions(hip.quaternion, joint.quaternion).invert()
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(.14 * up, offset, 0, 'YXZ')))
      }
    })
  }

  const model = animalRig(root, lengths, (clip, t, shadow) => {
    rig.rotation.y = 0
    trunk.rotation.order = 'XYZ'
    head.rotation.order = 'XYZ'
    if (clip === 'turnCall' || clip === 'wait' || clip === 'circleCall') return challenge(clip, t)
    if (clip === 'stumble') {
      const wave=Math.sin(tau*t/lengths.stumble!)
      limp(t / lengths.stumble!,true)
      head.rotation.z+=.33*wave
      head.rotation.y+=.42*wave
      return restOnFloor(rig)
    }
    if (clip === 'listen' || clip === 'sniff' || clip === 'guardHatch') {
      const wave=Math.sin(tau*t/keeperLengths[clip])
      if (clip === 'guardHatch') {
        buckle(saveBeats.saveApex.down,0,true,breath(t))
        head.rotation.set(.28,.07*wave,-.09)
      } else {
        challenge('wait',t*callLengths.wait/keeperLengths[clip])
        const sniff=clip==='sniff'
        const pitch=sniff?.94+.05*wave:-.32*ease(t/.37)
        trunk.rotation.x=pitch
        trunk.position.set(0,3.26,0).applyQuaternion(trunk.quaternion).negate()
        trunk.position.y+=2.93+.052*wave
        head.rotation.set(sniff?-.51:.22,sniff?.67*wave:.24,-.23)
        tail.rotation.set(-pitch, sniff?-.55*wave:.14,0)
      }
      return restOnFloor(rig)
    }
    if (clip === 'limp') return limp(t / lengths.limp!)
    if (clip === 'stunFall') return buckle(Math.min(saveBeats.saveApex.down, Math.max(0, t) - windUp), 0, true)
    if (clip === 'stunHold') return buckle(saveBeats.saveApex.down, 0, true, breath(t))
    if (clip === 'stunRise') return buckle(saveBeats.saveApex.down, Math.max(0, Math.min(t, riseSeconds)), true)
    if (clip === 'hurtWalk' || clip === 'hurtRun')
      return buckle(saveBeats.saveApex.down, riseSeconds, true, 0, t / lengths[clip]!, clip === 'hurtRun')
    if (clip === 'struggleApex') return buckle(saveBeats.saveApex.meet, 0, false, 0, 0, false, t)
    if (clip === 'saveApex') return buckle(Math.max(0, t) - windUp, 0, false, 0, 0, false, root.userData.struggleSeconds)
    if (clip === 'rise') return buckle(saveBeats.saveApex.down, Math.min(riseSeconds, Math.max(0, t)))
    trunk.position.x = trunk.rotation.z = 0
    const fall = clip === 'death' ? Math.min(1, Math.max(0, t / 2)) : 0
    rig.rotation.z = fall * PI * 0.5
    rig.position.y = fall * 1.46
    const phase = clip === 'flinch' ? 0 : clip === 'death' ? fall * tau : (t * tau) / (lengths[clip] ?? 4),
      walk = clip === 'walk' || clip === 'run',
      strike = clip === 'attack' ? Math.sin(0.5 * phase) ** 6 : 0,
      roar = clip === 'roar' ? Math.sin(0.5 * phase) ** 4 : strike
    const warn = clip === 'warn'
    display?.(warn)
    trunk.rotation.x = 0
    trunk.position.z = 0
    const heave = walk ? 0.083 * Math.cos(phase * 2) : 0.045 * Math.sin(phase)
    trunk.position.y = heave
    trunk.rotation.y = 0.029 * Math.sin(phase)
    tail.rotation.y = 0.19 * Math.sin(phase + 0.37)
    tail.rotation.x = 0.081 * Math.cos(phase)
    head.rotation.order = 'XYZ'
    head.rotation.z = 0
    head.rotation.y = (press.night ? -0.355 : 0.12) + 0.17 * Math.sin(phase)
    head.rotation.x = (press.night ? 0.4 : 0.015) + 0.055 * Math.cos(phase) - roar * 0.18 + strike * 0.55
    jaw.rotation.x = (press.night ? 0.21 : 0.072) + 0.06 * Math.sin(phase) + roar * 0.53
    head.position.z = 2.78 + strike * 0.48
    const temper = press.traits?.temper ?? 0
    if (temper && (clip === 'idle' || clip === 'walk')) {
      // Its trunk turns about the ground: brought back over the hips.
      bearing(temper, 'tyrannosaurus', { trunk, head, tail }, Math.sin(phase))
      trunk.position.y += 3.26 * (1 - Math.cos(trunk.rotation.x))
      trunk.position.z = -3.26 * Math.sin(trunk.rotation.x)
    }
    const jolt = clip === 'flinch' ? recoil(t) : null
    if (jolt) {
      // This mesh pivots at grade. Re-centre on the hip, feet braced.
      const { kick, lash } = jolt
      trunk.rotation.x = -.23 * kick
      trunk.position.y = 3.26 * (1 - Math.cos(trunk.rotation.x))
      trunk.position.z = -3.26 * Math.sin(trunk.rotation.x) - .28 * kick
      tail.rotation.x += .44 * lash
      head.rotation.x -= .45 * kick
      jaw.rotation.x += .67 * lash
    } else if (clip === 'seize') {
      // The subject stays broadside. Hoist by the saddle, let go and
      // swivel just the head toward the witness before feeding.
      const catchPrey = ease(t / 0.58)
      const lift = ease((t - 0.59) / 0.36)
      const release = ease((t - 0.98) / 0.21)
      const stare = ease((t - 1.02) / 0.37) * (1 - ease((t - 2.49) / 0.42))
      const feed = ease((t - 2.58) / 0.52)
      const lean = 0.23 + 0.38 * (1 - ease(t / 0.27)) + 0.34 * catchPrey - 0.42 * lift + 0.75 * feed
      trunk.rotation.set(lean, 0.25 * stare, 0)
      trunk.position.y += 3.26 * (1 - Math.cos(lean))
      trunk.position.z = -3.26 * Math.sin(lean)
      tail.rotation.x = -lean - 0.14
      head.rotation.set(0.27 - lean - 0.13 * lift + 0.25 * stare + 0.14 * feed, 1.27 * stare, 0, 'YXZ')
      jaw.rotation.x = 0.79 - 0.55 * ease((t - 0.46) / 0.18) + 0.31 * release - 0.38 * ease((t - 1.22) / 0.17)
    } else if (clip === 'eat') {
      // The trunk's origin is on the floor. Pitch it about the hips and
      // counterbalance with the tail, keeping the knees under the sockets.
      const dip = 0.902 + 0.038 * Math.cos(phase)
      trunk.rotation.x = dip
      trunk.position.y += 3.26 * (1 - Math.cos(dip))
      trunk.position.z = -3.26 * Math.sin(dip)
      tail.rotation.x = -dip - 0.12
      head.rotation.set(-0.621, 0.15 * Math.sin(phase), 0)
      jaw.rotation.x = 0.17 - 0.09 * Math.cos(phase)
    } else if (clip === 'stunned') {
      // Knees give and the muzzle nods. Stay upright for the ride home.
      trunk.position.y = -0.93 + 0.08 * Math.cos(phase)
      trunk.rotation.x = 0.38
      trunk.position.z = -0.89
      tail.rotation.x = -0.42
      head.rotation.set(0.13, 0.14 * Math.sin(phase), 0.07)
      jaw.rotation.x = 0.17
    } else if (!press.night && clip === 'run') {
      const lean = 0.24 + 0.04 * Math.sin(phase * 2)
      trunk.rotation.x = lean
      trunk.position.y += 3.26 * (1 - Math.cos(lean))
      trunk.position.z = -3.26 * Math.sin(lean)
      tail.rotation.x = -lean
      jaw.rotation.x = 0.56 + 0.14 * Math.cos(phase)
    } else if (press.night && clip === 'run') {
      // Counterbalance a forward rush over the hip sockets. The skull
      // stays aimed at a person on foot, rather than sailing over them.
      const lean = 0.61 + 0.035 * Math.sin(phase * 2)
      trunk.rotation.y = 0
      trunk.rotation.x = lean
      trunk.position.y += 3.26 * (1 - Math.cos(lean))
      trunk.position.z = -3.26 * Math.sin(lean)
      tail.rotation.x = -lean + 0.12
      head.rotation.set(-lean + 0.138, 0, 0)
      jaw.rotation.x = 0.79 + 0.08 * Math.cos(phase * 2)
    } else if (warn) {
      trunk.rotation.y = 0
      head.rotation.set(0.345 + 0.035 * Math.cos(phase), 0, 0)
      jaw.rotation.x = 0.52 + 0.052 * Math.sin(phase)
      if (press.night) {
        jaw.rotation.x += 0.18 * Math.sin(phase * 2)
        tail.rotation.y = 0.78 + 0.21 * Math.sin(phase)
        tail.rotation.x = 0.2
      }
    }
    const hipY = 3.26 + (clip === 'stunned' ? trunk.position.y : heave)
    legs((s, chain) => {
      const [hip, joint, ankle] = chain as [T.Group, T.Group, T.Group]
      const { forward, lift } = step(phase / tau + (s > 0 ? 0.34 : 0.84), 0.5)
      const foot = shadow && shadowStep(shadow, 2.58, s > 0 ? 0.5 : 0)
      const reach = foot?.reach ?? (walk ? (clip === 'run' ? 1.14 : 0.84) * forward : s * 0.44)
      const raise = foot?.lift ?? (walk ? lift : 0)
      const brace = jolt ? .28 * jolt.kick : 0
      hip.position.set(s * 0.87, hipY, -brace)
      knee(hip, joint, ankle, 1.48, 1.05, reach + brace, hip.position.y - 0.75 - 0.37 * raise, 0.14 * raise, 0.72, -0.78)
    })
  })
  model.setPose('idle', 0)
  return model
}

export default define('animal.apex', tyrant)
