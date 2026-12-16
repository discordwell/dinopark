import * as T from 'three'
import type { AssetDef } from '../../../contract/assets.ts'
import { disposeTree } from '../../kit.ts'
import { batch, clay, joint, oval, part, rod, type Vec } from './forms.ts'
import { hide, keratin, loft, type Ring, scuteRelief } from './hide.ts'
import { gapeFold, palate, tooth } from './mouth.ts'
import { lens, profile, relief } from './skull.ts'

export const clips = ['idle', 'walk', 'run', 'attack', 'roar', 'death'] as const
const horn = '#ac8045', ivory = '#ffebbc', ink = '#193638'
const TAU = 2 * Math.PI
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => {
  const s = clamp(n)
  return s * s * (3 - 2 * s)
}
const pulse = (t: number, lo: number, peak: number, end: number) =>
  ease((t - lo) / (peak - lo)) * (1 - ease((t - peak) / (end - peak)))

export const apex: AssetDef = {
  name: 'animal.apex',
  size: [2.7, 5.6, 12.4],
  make() {
    const root = new T.Group(), carriage = joint(root, 0, 3.6, 0), body = joint(carriage, 0, -3.6, 0)
    const paint = clay(),
      skin = hide(),
      facial = hide('face'),
      haunch = hide('leg'),
      shank = hide('shank'),
      mandible = hide('jaw')
    const crest = keratin(), grain = scuteRelief()
    for (const mat of [skin, facial, haunch, shank, mandible]) {
      mat.bumpMap = grain
      mat.bumpScale = .021
      mat.roughness = .66
    }
    const rings: Ring[] = [
      [-7.15, 2.75, .009, .012],
      [-6.75, 2.72, .084, .105],
      [-6.2, 2.68, .14, .165],
      [-5.6, 2.66, .2, .22],
      [-4.8, 2.69, .29, .31],
      [-4, 2.83, .38, .41],
      [-3.3, 3, .47, .5],
      [-2.6, 3.19, .6, .65],
      [-1.95, 3.34, .77, .82],
      [-1.35, 3.41, .92, .99],
      [-.66, 3.37, 1.07, 1.19],
      [0, 3.32, 1.16, 1.28],
      [.66, 3.31, 1.14, 1.24],
      [1.19, 3.38, 1.01, 1.14],
      [1.66, 3.56, .82, .98],
      [2.02, 3.78, .67, .9],
      [2.4, 3.99, .64, .83],
      [2.82, 4.1, .64, .77],
      [3.14, 4.13, .54, .6],
      [3.42, 4.13, .14, .24],
    ]
    const hull = loft(rings, 36)
    const bones: T.Bone[] = []
    function bone(parent: T.Object3D, loc: Vec) {
      const b = new T.Bone()
      b.position.set(...loc)
      parent.add(b)
      bones.push(b)
      return b
    }
    const base = bone(body, [0, 0, 0]),
      tail = bone(base, [0, 3.35, -1.25]),
      mid = bone(tail, [0, -.45, -2.35]),
      tip = bone(mid, [0, -.23, -1.82])
    const neck = bone(base, [0, 3.43, 1.28]), skull = bone(neck, [0, .67, 1.49])
    const influences: number[] = [], weights: number[] = []
    const stops = [[-6.3, 3], [-4.55, 2], [-2.55, 1], [-.8, 0], [1.13, 0], [2.06, 4], [3.18, 5]]
    for (let i = 0; i < hull.getAttribute('position').count; i++) {
      const z = hull.getAttribute('position').getZ(i)
      let j = 1
      while (j < stops.length - 1 && z > stops[j]![0]!) j++
      const a = stops[j - 1]!, b = stops[j]!, w = ease((z - a[0]!) / (b[0]! - a[0]!))
      influences.push(a[1]!, b[1]!, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
    hull.setAttribute('skinIndex', new T.Uint16BufferAttribute(influences, 4))
    hull.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    hull.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(weights.length / 4 * 3).fill(1), 3))
    const mantle = new T.SkinnedMesh(hull, skin)
    mantle.castShadow = mantle.receiveShadow = true
    body.add(mantle)
    root.updateMatrixWorld(true)
    mantle.bind(new T.Skeleton(bones))
    mantle.frustumCulled = false

    const face = joint(skull), jaw = joint(skull, 0, -.27, .08)
    part(face, facial, loft(profile, 40, .72), '#ffffff')
    part(
      jaw,
      mandible,
      loft(
        [
          [-.32, .02, .04, .06],
          [-.12, -.04, .59, .32],
          [.28, -.19, .76, .39],
          [.69, -.27, .7, .31],
          [1.12, -.3, .54, .2],
          [1.68, -.26, .47, .17],
          [1.99, -.20, .42, .16],
          [2.13, -.17, .27, .11],
          [2.18, -.17, .003, .008],
        ],
        28,
        .8,
      ),
      '#ffffff',
    )
    oval(jaw, paint, '#803642', [0, -.085, 1.13], [.56, .105, 1.01], 20)

    palate(face, jaw, paint)
    for (const side of [-1, 1]) {
      const s = side
      // The high orbital shelf squeezes the eye between two coloured bony ridges.
      relief(face, paint, s, '#a95533', [[-.30, .19], [-.15, .30], [.12, .23], [.29, .04], [.19, -.22], [-.045, -.47], [
        -.22,
        -.36,
      ]], .065)
      relief(
        face,
        paint,
        s,
        ink,
        [[.32, .48], [.47, .55], [.65, .54], [.80, .45], [.76, .32], [.54, .27], [.39, .32]],
        .024,
      )
      lens(face, paint, s, '#dfa53a', .595, .415, .124, .085, .033, .036, -.17)
      lens(face, paint, s, '#231e22', .622, .413, .044, .072, .015, .07, -.12)
      lens(face, paint, s, '#fff5c9', .653, .447, .022, .019, .010, .084)
      relief(face, paint, s, '#248c80', [[.22, .37], [.39, .30], [.57, .28], [.76, .33], [.68, .26], [.41, .18], [
        .24,
        .20,
      ]], .067)
      // A swept supraorbital ridge has a high rear edge and tapers into the bridge.
      const brow = joint(face, s * .65, .54, .27)
      brow.rotation.z = -s * .29
      part(
        brow,
        crest,
        loft(
          [
            [-.61, .035, .015, .035],
            [-.45, .17, .15, .24],
            [-.27, .24, .20, .32],
            [-.04, .17, .245, .31],
            [.22, .075, .248, .25],
            [.47, -.04, .20, .155],
            [.68, -.104, .12, .10],
            [.78, -.12, .01, .02],
          ],
          20,
          .81,
        ),
        '#ffffff',
      )
      relief(face, paint, s, '#d6973a', [[.19, .59], [.32, .715], [.58, .69], [.84, .53], [.92, .425], [.71, .45], [
        .48,
        .51,
      ], [.31, .48]], .115)
      relief(
        face,
        paint,
        s,
        '#b65b39',
        [[1.54, .24], [1.72, .38], [2.04, .34], [2.15, .23], [1.98, .15], [1.69, .13]],
        .045,
      )
      lens(face, paint, s, '#442f29', 1.93, .259, .130, .065, .009, .049, .16)
      for (let j = 0; j < 7; j++) {
        const z = .94 + j * .167, y = .32 + .08 * Math.sin(j * .84)
        lens(face, paint, s, j % 3 ? '#bb6335' : '#cf823e', z, y, .052 - j * .002, .039, .016, .010, -.24)
      }
      for (let j = 0; j < 8; j++) {
        const z = 1.14 + j * .13, y = -.18 + .045 * (j % 3)
        lens(face, paint, s, '#a96742', z, y, .027, .019, .008, .003)
      }
      for (let i = 0; i < 11; i++) {
        const z = .55 + i * .145, width = .71 - .17 * clamp((z - .55) / .8) - .065 * clamp((z - 1.72) / .35)
        const lip = -.35 - .09 * Math.cos((z - .55) * 2)
        const len = (i % 4 === 1 ? .31 : .185) + .035 * Math.sin(i * 2.4)
        tooth(face, paint, s * width, lip + .043, z, len + .05, .081)
        if (i > 1) tooth(jaw, paint, s * (width - .075), -.15, z + .05, -(.165 + (i % 3) * .032), .064)
      }
    }
    for (const s of [-1, 0, 1]) rod(face, paint, ivory, [s * .25, -.24, 2.17], [s * .23, -.48, 2.12], .079, 0, 9)
    for (let i = 0; i < 9; i++) {
      const r = rings[8 + i]!
      const owner = r[0] < -1.25 ? tail : r[0] > 1.6 ? neck : base
      const pos = owner.worldToLocal(new T.Vector3(0, r[1] + r[3] - .05, r[0]))
      const scute = oval(owner, paint, '#643d33', pos.toArray() as Vec, [.12, .12 + .04 * Math.cos(i), .24], 12)
      scute.rotation.x = -.25
    }
    const legs = [-1, 1].map((s) => {
      const thigh = joint(body, s * .76, 3.58, 0), shin = joint(thigh, 0, -1.70, 0), ankle = joint(shin, 0, -1.45, 0)
      part(
        thigh,
        haunch,
        loft(
          [
            [-1.97, 0, .09, .12],
            [-1.86, .04, .35, .4],
            [-1.6, .05, .45, .48],
            [-1.22, -.04, .48, .60],
            [-.72, -.15, .54, .77],
            [-.14, -.24, .58, .88],
            [.36, -.27, .48, .74],
            [.69, -.24, .33, .51],
            [.81, -.21, .015, .04],
          ],
          28,
          1,
          true,
        ),
        '#ffffff',
      )
      part(
        shin,
        shank,
        loft(
          [
            [-1.63, 0, .09, .1],
            [-1.52, -.015, .22, .215],
            [-1.19, .03, .23, .23],
            [-.81, .03, .27, .32],
            [-.44, -.05, .34, .40],
            [-.15, -.07, .37, .4],
            [.16, 0, .27, .31],
            [.29, 0, .025, .04],
          ],
          22,
          1,
          true,
        ),
        '#ffffff',
      )
      part(
        ankle,
        paint,
        loft(
          [[-.74, .21, .18, .22], [-.64, .17, .22, .22], [-.38, .09, .19, .19], [-.09, -.01, .23, .20], [
            .13,
            -.06,
            .20,
            .22,
          ], [.20, -.05, .04, .04]],
          20,
          1,
          true,
        ),
        '#a7804f',
      )
      oval(ankle, paint, '#a98154', [0, -.68, .29], [.34, .17, .37], 16)
      for (const digit of [-1, 0, 1]) {
        const end: Vec = [digit * .48, -.77, .95 - Math.abs(digit) * .16]
        rod(ankle, paint, '#a68558', [digit * .11, -.69, .32], end, .17, .095, 12)
        for (let j = 1; j <= 3; j++) {
          oval(ankle, paint, '#c29c66', [digit * (.13 + .087 * j), -.696, .35 + (.15 - Math.abs(digit) * .032) * j], [
            .125,
            .065,
            .091,
          ], 12)
        }
        rod(ankle, paint, '#403d38', end, [end[0] + digit * .08, -.83, end[2] + .22], .098, .008, 10)
      }
      rod(ankle, paint, horn, [s * .125, -.28, -.05], [s * .24, -.41, -.24], .088, .012)
      batch(thigh)
      return { thigh, shin, ankle }
    })
    const arms = [-1, 1].map((s) => {
      const arm = joint(body, s * .77, 3.20, 1.55)
      const upper = part(
        arm,
        haunch,
        loft(
          [[-.64, .10, .05, .08], [-.55, .085, .133, .16], [-.31, .07, .192, .24], [-.03, 0, .245, .31], [
            .22,
            -.045,
            .21,
            .25,
          ], [.33, -.08, .02, .04]],
          18,
          1,
          true,
        ),
        '#f6c6a2',
      )
      upper.rotation.z = s * .22
      part(
        arm,
        shank,
        loft([[.08, -.51, .10, .13], [.24, -.50, .14, .13], [.42, -.47, .10, .10], [.58, -.49, .08, .084], [
          .65,
          -.53,
          .055,
          .061,
        ]], 14),
        '#f5d4ae',
        [s * .12, 0, 0],
      )
      for (const finger of [-1, 1]) {
        const x = s * .12 + finger * .050
        rod(arm, paint, '#9f784e', [x, -.5, .59], [x + finger * .028, -.58, .73], .065, .047, 10)
        rod(arm, paint, '#493e37', [x + finger * .028, -.58, .73], [x + finger * .04, -.70, .76], .052, .006, 10)
      }
      batch(arm)
      return arm
    })
    batch(base)
    const flexMouth = gapeFold(skull, jaw)
    function setPose(clip: string, t: number) {
      if (clip === 'death') t = Math.min(t, 1.24)
      const walk = clip === 'walk', run = clip === 'run', dead = clip === 'death'
      const gait = walk || run, phase = TAU * (t / (run ? .72 : 1.42) + .07), breath = Math.sin(t * 2.05)
      const strike = clip === 'attack' ? pulse(t % 1.9, .18, .64, 1.35) : 0
      const gape = clip === 'roar' ? pulse(t % 2.9, .13, .86, 2.27) : 0
      const fall = dead ? ease(t / 1.24) : 0
      carriage.position.set(
        0,
        3.6 - (run ? .13 : 0) + (gait ? -.09 * Math.cos(phase * 2) : .022 * breath) - .33 * strike - 2.55 * fall,
        1.02 * strike,
      )
      carriage.rotation.set(
        (run ? .112 : 0) + .087 * strike - .048 * gape,
        0,
        fall * 1.16 + (gait ? .042 * Math.sin(phase) : .019 * Math.sin(t * 1.32)),
      )
      body.scale.set(1 + .013 * breath, 1, 1)
      neck.rotation.set(
        (run ? .075 : 0) + .21 * strike + .26 * fall - .17 * gape + (gait ? .055 * Math.cos(phase * 2) : .035 * breath),
        .088 * Math.sin(t * 1.35),
        0,
      )
      skull.rotation.set(
        -.12 * strike - .12 * gape + .025 * breath,
        .065 * Math.sin(t * 1.35 + .6),
        .048 * Math.sin(t * 1.02) - .36 * fall,
      )
      jaw.rotation.x = (run ? .016 : -.055) + .016 * (breath + 1) + .85 * gape +
        .92 * pulse(clip === 'attack' ? t % 1.9 : 0, .09, .44, .77) + .22 * fall
      flexMouth()
      for (const [i, b] of [tail, mid, tip].entries()) {
        b.rotation.set(
          -.035 + .042 * Math.sin(t * 1.7 - i * .55) - .08 * strike,
          .15 * Math.sin((gait ? phase : t * 1.5) - i * .63) + .07,
          0,
        )
      }
      legs.forEach(({ thigh, shin, ankle }, i) => {
        const p = phase + i * Math.PI, lift = gait ? Math.pow(Math.max(0, Math.cos(p)), 1.7) * (run ? .72 : .34) : 0
        const dz = gait ? Math.sin(p) * (run ? 1.20 : .80) : (i - .5) * .80 + .12 * strike
        const dy = carriage.position.y - .85 - lift + .1 * strike + 2.55 * fall
        const d = Math.min(3.143, Math.hypot(dy, dz)), a = 1.7, b = 1.45
        const bend = Math.acos(T.MathUtils.clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1))
        thigh.rotation.x = -Math.atan2(dz, dy) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend)) - .64 * fall -
          (run ? .112 : 0)
        shin.rotation.x = bend + .77 * fall
        ankle.rotation.x = -thigh.rotation.x - shin.rotation.x + .22 * lift
        arms[i]!.rotation.x = .10 * breath + (gait ? .17 * Math.sin(p) : 0) - .38 * strike
      })
    }
    setPose('idle', 0)
    return {
      root,
      clips,
      setPose,
      dispose: () => {
        disposeTree(root)
        grain.dispose()
      },
    }
  },
}
