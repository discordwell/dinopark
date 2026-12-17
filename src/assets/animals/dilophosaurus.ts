import { trunk } from '../kit/trunk.ts'
import { coatPattern } from '../kit/hide.ts'
import * as T from 'three'
import type { Ring } from '../kit/animal.ts'
import { runnerStep, type HindLegProfile } from '../kit/limbs.ts'
import { muzzle, tooth } from '../kit/jaws.ts'
import { specimen, vertebrae } from '../kit/specimen.ts'
import { countershade, drapeSpine, ease, hideFinishes, placeFoot, pulse, runnerLeg, tau } from '../kit/theropod.ts'

const rose = '#b85e72', throat = '#f8abb5', wine = '#7d394f'
const duration = { idle: 3.5, walk: 1.37, run: .72, attack: 1.02, leap: 1.34, eat: 2.1, roar: 2.6, stunned: 1.42, death: 1.72 }

export const dilophosaurus = specimen('animal.dilophosaurus', [1.22, 2.92, 6.04], duration, rig => {
  const { joint, loft, sweep, oval } = rig
  const hip = joint([0, 1.81, 0]), chest = joint([0, 1.79, .61], hip)
  const neck = joint([0, 1.88, 1.05], chest), head = joint([0, 2.33, 1.61], neck)
  const jaw = joint([0, 2.27, 1.79], head)
  const tail = joint([0, 1.88, -.67], hip), mid = joint([0, 1.79, -1.48], tail)
  const tip = joint([0, 1.74, -2.35], mid)
  const spine = vertebrae([[-2.65, tip], [-1.63, mid], [-.84, tail], [-.12, hip], [.63, chest], [1.26, neck], [1.72, head]])
  const ribs: Ring[] = [
    [-3.22, 1.88, .006, .008], [-2.90, 1.81, .053, .055], [-2.36, 1.73, .10, .103],
    [-1.73, 1.75, .157, .154], [-1.19, 1.83, .229, .217], [-.73, 1.85, .32, .30],
    [-.31, 1.80, .396, .417], [.09, 1.74, .435, .478], [.54, 1.59, .51, .652],
    [.84, 1.62, .428, .556], [1.05, 1.855, .236, .337], [1.18, 2.025, .181, .266],
    [1.31, 2.218, .169, .242], [1.54, 2.33, .188, .218], [1.77, 2.34, .172, .193], [1.93, 2.32, .031, .068],
  ]
  const hide = countershade(ribs, throat, rose, wine)
  const body = trunk(rig, ribs, spine, hide, 20, 2)
  const cranium: Ring[] = [
    [1.57, 2.386, .035, .07], [1.69, 2.397, .179, .177], [1.88, 2.402, .239, .202],
    [2.06, 2.403, .207, .178], [2.25, 2.384, .158, .138], [2.47, 2.353, .133, .104],
    [2.58, 2.339, .147, .097], [2.72, 2.313, .138, .095], [2.794, 2.299, .086, .068], [2.822, 2.285, .009, .012],
  ]
  const dentary: Ring[] = [
    [1.65, 2.252, .032, .03], [1.81, 2.221, .176, .099], [2.02, 2.202, .206, .101],
    [2.24, 2.203, .153, .085], [2.48, 2.211, .12, .058], [2.69, 2.198, .124, .061],
    [2.775, 2.216, .071, .049], [2.802, 2.233, .008, .010],
  ]
  // A broad notch behind the enlarged premaxilla continues through the lip and tooth row.
  const gum = (z: number, upper: boolean) => upper
    ? 2.274 + .056 * Math.exp(-((z - 2.48) ** 2) / .0048) - .033 * ease((z - 2.58) * 5)
    : 2.249 - .012 * ease((z - 2.35) * 3)
  const mesh = { scale: .45, sections: 20, sides: 16 }
  muzzle(rig, cranium, true, head, gum, { hide: '#a14d63', lip: '#bb926a', flesh: '#d56e78' }, mesh)
  muzzle(rig, dentary, false, jaw, gum, { hide: throat, lip: '#caa47c', flesh: '#d66876' }, mesh)
  oval([0, 2.247, 2.26], [.13, .048, .418], '#c25468', jaw, [0, 0, 0], 1, 12)
  loft([[1.72, 2.28, .02, .03], [1.83, 2.27, .147, .108], [1.99, 2.267, .158, .076], [2.12, 2.257, .019, .035]],
    p => [jaw, head, ease((p.y - 2.18) / .17)], '#935364', { sides: 12, steps: 1 })

  const arms: { s: number; arm: number; forearm: number }[] = []
  for (const s of [-1, 1]) {
    // Each nasal ridge grows out from the brow, flares outwards and curls down into the snout.
    const comb: Ring[] = [
      [1.656, 2.48, .012, .024], [1.72, 2.537, .053, .108], [1.79, 2.646, .074, .207],
      [1.90, 2.687, .079, .24], [2.02, 2.667, .071, .217], [2.15, 2.627, .066, .206],
      [2.30, 2.577, .057, .169], [2.46, 2.502, .053, .125], [2.59, 2.433, .042, .067], [2.67, 2.402, .013, .021],
    ]
    const paint = countershade(comb, '#a75360', '#e2587f', '#ffd197')
    const coral = new T.Color('#ffad8c')
    loft(comb, head, p => {
      const rays = Math.cos((p.z - 2.17) * 37 - (p.y - 2.55) * 14)
      return paint(p).lerp(coral, .70 * ease((rays - .1) * 1.4) * ease((p.y - 2.48) * 8))
    }, {
      steps: 2, sides: 12, offsetX(z, y) {
        return s * (.119 - .047 * ease((z - 2.12) * 2) + .335 * (y - 2.45)
          + .012 * Math.cos(z * 43 - y * 16) * ease((y - 2.44) * 8))
      },
    })
    oval([s * .207, 2.434, 1.996], [.039, .073, .106], '#505340', head, [-.15, 0, 0], 0, 10)
    oval([s * .238, 2.444, 2.008], [.020, .040, .051], '#d8ce78', head, [0, 0, 0], 1, 8)
    oval([s * .254, 2.445, 2.019], [.008, .026, .018], '#35363a', head, [0, 0, 0], 1, 7)
    sweep([[s * .166, 2.477, 1.764], [s * .225, 2.504, 1.926], [s * .218, 2.504, 2.014],
      [s * .155, 2.46, 2.125]], [.019, .049, .039, .012], '#cf7080', head, .78)
    oval([s * .133, 2.345, 2.676], [.013, .025, .057], '#534f42', head, [-.2, 0, 0], 0, 7)
    for (let i = 0; i < 11; i++) {
      const z = 2.055 + i * .065, x = s * (.176 - .084 * ease((z - 2.02) / .72) + .016 * ease((z - 2.54) / .16))
      const y = gum(z, true) + .016, length = .077 + .044 * (i % 3 === 1 ? 1 : 0)
      tooth(rig, [[x, y, z], [x * 1.02, y - length * .52, z - .003], [x * .97, y - length, z - .023]],
        [.026, .015, .001], head, .77)
      if (i % 2 === 0) {
        const bottom = gum(z, false) - .01
        tooth(rig, [[x * .86, bottom, z + .028], [x * .84, bottom + .035, z + .020],
          [x * .81, bottom + .067, z + .007]], [.018, .013, .001], jaw, .8)
      }
    }
    const arm = joint([s * .264, 1.79, .76], chest), forearm = joint([s * .374, 1.39, .565], arm)
    arms.push({ s, arm, forearm })
    body.arm(s, [.49,1.0], chest, arm, [
      [1.49,.60,.416,.132,.174], [1.414,.55,.396,.091,.103], [1.383,.566,.375,.078,.078],
    ], hide)
    sweep([[s * .375, 1.409, .54], [s * .403, 1.31, .616], [s * .387, 1.17, .803],
      [s * .386, 1.165, .898]], [.076, .084, .047, .052], '#bd6978', forearm)
    for (const d of [-1, 0, 1]) {
      const x = .386 + d * .039, z = 1.034 + .046 * (1 - Math.abs(d))
      sweep([[s * .386, 1.167, .857], [s * x, 1.129, .957], [s * x, 1.122, z]],
        [.035, .028, .023], '#df8894', forearm, 1, 0, 5)
      sweep([[s * x, 1.124, z - .023], [s * x, 1.115, z + .024], [s * (x - .01), 1.052, z + .052]],
        [.025, .021, .001], '#725b56', forearm, .84, 0, 5)
    }
  }
  const profile: HindLegProfile = {
    hipWidth: .303, joints: [[1.81, -.055], [1.01, .373], [.455, -.241], [.093, -.036]],
    rings: [[2.103, -.145, .023, .057], [2.021, -.129, .158, .291], [1.85, -.112, .229, .371],
      [1.65, -.056, .244, .377], [1.42, .093, .208, .299], [1.18, .269, .138, .179],
      [1.014, .367, .109, .129], [.916, .29, .115, .137], [.77, .112, .119, .154],
      [.625, -.078, .094, .134], [.462, -.236, .064, .082], [.392, -.218, .053, .059],
      [.232, -.129, .044, .06], [.097, -.04, .069, .083], [.077, -.005, .054, .072]],
    socket: { trunk: body, span: [-.58,.33] }, flank: hide, footColor: '#ab6073', footScale: .427,
  }
  const legs = [-1, 1].map(s => runnerLeg(rig, hip, s, profile))
  const materials = hideFinishes(.013)
  body.build()
  coatPattern(materials[0]!, 1.81, 'crests', '#de3979', '#ffb4bd')
  const tailBones = [tail, mid, tip]
  const stunnedPose = drapeSpine({ hip, chest, neck, head, jaw, tail:tailBones },
    { height:.94, roll:.76, pitch:1.58, turn:.96, chin:.024, curl:1.16, slope:-.44 })
  return { materials, pose(b, clip, u) {
    const p = tau * u, run = clip === 'run', gait = run || clip === 'walk', attack = clip === 'attack'
    const active = gait || clip === 'idle' ? 1 : 0, sway = Math.sin(p) * active
    const leap = clip === 'leap' ? pulse(u, .12, .50, .86) : 0
    const feed = Number(clip === 'eat')
    const strike = attack ? pulse(u, .13, .51, .93) : 0, wind = attack ? pulse(u, 0, .17, .34) : 0
    const gape = attack ? ease((u - .14) / .25) * (1 - ease((u - .53) / .103)) : 0
    const display = clip === 'roar' ? Math.sin(Math.PI*u)**2 : 0
    const fallen = clip === 'death' ? ease((u - .035) / .44) : 0, dizzy = Number(clip === 'stunned')
    const drop = fallen + dizzy, kick = dizzy * Math.sin(3 * p) ** 7
    const settle = clip === 'death' ? pulse(u, .41, .51, .80) : 0
    b[hip]!.position.set((run ? -.235 : gait ? .235 : .067) * Math.cos(p) * active + .14 * drop,
      1.81 + .88 * leap - .29 * feed + .021 * sway - (gait ? .085 + .061 * Math.cos(2 * p) : 0)
      - .17 * Number(run) - .22 * strike - .11 * wind - 1.09 * fallen - .75 * dizzy,
       .57 * leap + .62 * strike - .13 * wind)
    b[hip]!.rotation.set(.38 * feed - .15 * leap + .25 * Number(run) + .30 * strike - .095 * wind, -.085 * strike,
      .037 * Math.cos(p) * active + 1.51 * fallen + .18 * dizzy + .04 * kick)
    b[chest]!.rotation.x = .019 * sway + .103 * strike - .125 * wind - .13 * dizzy - .15 * display
    b[neck]!.rotation.set(.46 * feed + .17 * strike - .16 * wind + .12 * Number(run) - .43 * dizzy + .12 * kick - .42 * display, .10 * sway - .22 * drop, 0)
    b[head]!.rotation.set(-.18 * strike - .047 * sway + .22 * fallen - .14 * display, .094 * sway - .13 * dizzy - .064 * fallen, -.41 * dizzy + .08 * kick)
    b[jaw]!.rotation.x = .017 + .5 * leap + (.14 + .09 * Math.cos(p)) * feed + .47 * gape + .67 * display + .24 * Number(run) + .27 * drop + .07 * kick + .08 * settle
    for (const [i, id] of tailBones.entries()) {
      b[id]!.rotation.set((i === 0 ? -b[hip]!.rotation.x * .80 : 0) + .04 * sway - .083 * strike + .061 * settle,
        .123 * Math.sin(p - i * .52) * active + (.079 + i * .021) * drop + .027 * kick + .016 * fallen, 0)
    }
    for (const { s, arm, forearm } of arms) {
      b[arm]!.rotation.set(-.14 - .92 * leap - .68 * strike + .22 * Number(run) + s * .17 * sway * Number(gait),
        0, s * (.09 + .22 * strike + .42 * drop) + (s < 0 ? 1.18 * fallen - .49 * dizzy : 0))
      b[forearm]!.rotation.x = -.12 - .16 * wind + .24 * strike + .35 * fallen
    }
    if (clip === 'stunned') stunnedPose(b, u)
    for (const leg of legs) {
      const s = leg.s, step = runnerStep(u,s,Boolean(run), run ? .44 : .61,
        run ? 1.83 : 1.49, run ? 1.1 : .53)
      const lift = gait ? step.lift : 0
      placeFoot(b, hip, leg, s * .32 * (1 - drop) + (.9 + s * .27) * fallen + s*.41*dizzy,
        .079 + (1.34 + s * .15) * leap + lift + .001 * fallen + .067 * Math.max(0, kick * s),
        (1.34 + s * .28) * leap + (gait ? step.z : s * .21) + (.39 + s * .55) * strike + s*.83*fallen + (.14 - s*.10)*dizzy,
        .38 * lift, .76 * lift - .76 * fallen - .19 * dizzy + .20 * strike, s<0?1.05*dizzy:0)
    }
  } }
})
