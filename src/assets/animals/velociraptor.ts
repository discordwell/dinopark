import { trunk } from '../kit/trunk.ts'
import { coatPattern } from '../kit/hide.ts'
import type { Ring } from '../kit/animal.ts'
import { muzzle, tooth } from '../kit/jaws.ts'
import { specimen, vertebrae } from '../kit/specimen.ts'
import { countershade, drapeSpine, ease, hideFinishes, placeFoot, plume, pulse, runnerLeg, tau } from '../kit/theropod.ts'
import { runnerStep, type HindLegProfile } from '../kit/limbs.ts'

const lagoon = '#247f88', mantle = '#347e83', oyster = '#a0dece'
const darkFan: [string, string, string] = ['#275c6d', '#44969a', '#b8dccc']
const fork: [string, string, string] = ['#829f96', '#fff1cc', '#fff5dc']

export const velociraptor = specimen('animal.velociraptor', [.78, 1.52, 3.05],
  { idle: 2.8, walk: 1.04, run: .53, leap: 1.12, attack: .75, eat: 2.1, roar: 1.8, stunned: 1.1, death: 1.34 }, rig => {
    const { joint, oval, sweep } = rig
    const hip = joint([0, 1.08, 0]), chest = joint([0, 1.08, .33], hip)
    const neck = joint([0, 1.16, .56], chest), head = joint([0, 1.33, .83], neck)
    const jaw = joint([0, 1.315, .92], head)
    const tail = joint([0, 1.12, -.38], hip), whip = joint([0, 1.14, -.97], tail)
    const spine = vertebrae([[-1.20, whip], [-.49, tail], [-.05, hip], [.35, chest], [.63, neck], [.88, head]])
    const ribs: Ring[] = [
      [-1.61, 1.19, .006, .008], [-1.38, 1.15, .036, .048], [-1.02, 1.13, .056, .073],
      [-.67, 1.12, .088, .102], [-.41, 1.11, .145, .15], [-.18, 1.09, .209, .22],
      [.05, 1.065, .229, .253], [.28, .987, .252, .327], [.46, 1.015, .212, .282],
      [.58, 1.16, .124, .171], [.69, 1.276, .101, .148], [.82, 1.345, .108, .132],
      [.93, 1.35, .091, .101], [.99, 1.35, .012, .035],
    ]
    const hide = countershade(ribs, oyster, lagoon, mantle)
    const body = trunk(rig, ribs, spine, hide, 18, 2)
    const nose: Ring[] = [
      [.80, 1.375, .045, .065], [.89, 1.38, .113, .126], [.99, 1.39, .131, .11],
      [1.09, 1.373, .096, .075], [1.22, 1.356, .072, .051], [1.32, 1.35, .062, .048], [1.36, 1.333, .004, .013],
    ]
    const chin: Ring[] = [
      [.87, 1.31, .037, .032], [.97, 1.29, .108, .063], [1.07, 1.292, .092, .05],
      [1.23, 1.298, .065, .037], [1.32, 1.306, .051, .028], [1.351, 1.312, .004, .009],
    ]
    const gum = (_z: number, upper: boolean) => upper ? 1.326 : 1.315
    const mesh = { scale: .24, sections: 12, sides: 12 }
    muzzle(rig, nose, true, head, gum, { hide: '#378a89', lip: '#828d77', flesh: '#b65263' }, mesh)
    muzzle(rig, chin, false, jaw, gum, { hide: oyster, lip: '#ccad88', flesh: '#d87077' }, { ...mesh, sections: 10 })
    const arms: { s: number; arm: number; wrist: number }[] = []
    for (const s of [-1, 1]) {
      oval([s * .113, 1.409, 1.013], [.028, .046, .067], '#244957', head, [-.14, 0, 0], 0, 8)
      oval([s * .133, 1.413, 1.024], [.018, .023, .031], '#e6b247', head, [0, 0, 0], 1, 8)
      oval([s * .147, 1.414, 1.028], [.006, .019, .010], '#352e39', head, [0, 0, 0], 1, 6)
      sweep([[s * .064, 1.448, .889], [s * .116, 1.454, .982], [s * .122, 1.442, 1.035],
        [s * .088, 1.41, 1.099]], [.018, .036, .025, .005], '#5eaa9f', head)
      oval([s * .06, 1.367, 1.29], [.006, .011, .024], '#31535a', head, [0, 0, 0], 0, 6)
      for (let i = 0; i < 7; i++) {
        const z = 1.04 + i * .043, x = s * (.083 - .0048 * i)
        tooth(rig, [[x, 1.336, z], [x, 1.317, z], [x * .96, 1.294 + .004 * (i % 2), z - .009]],
          [.012, .008, .0006], head, .78)
      }
      // Overlapping pennants follow the tail shaft. The two long pale vanes split in plan.
      for (let i = 0; i < 4; i++) {
        plume(rig, [s * .021, 1.153, -.94 - i * .103], [s * (.118 + .029 * i), 1.125 + .025 * i, -1.28 - i * .132],
          .061, .026, whip, i > 1 ? fork : darkFan, .034)
      }
      for (let i = 0; i < 3; i++) {
        const z = .83 - i * .061
        plume(rig, [s * .064, 1.402 - i * .028, z], [s * .116, 1.395 - i * .038, z - .157],
          .035, .022, i ? neck : head, darkFan)
      }
      const arm = joint([s * .143, 1.10, .428], chest), wrist = joint([s * .231, .84, .507], arm)
      arms.push({ s, arm, wrist })
      body.arm(s, [.29,.54], chest, arm, [
        [.90,.355,.222,.063,.081], [.862,.412,.236,.044,.058], [.840,.508,.232,.033,.050],
      ], hide)
      for (let i = 0; i < 5; i++) {
        plume(rig, [s * .232, .922 - i * .018, .335 + i * .042],
          [s * (.306 + .007 * i), .861 - .019 * i, .047 + i*i * .011],
          .064, .017, arm, [darkFan[0],darkFan[1],fork[1]], .018)
      }
      for (let i = 0; i < 3; i++) {
        const x = .226 + i * .015, reach = .611 + i % 2 * .046
        sweep([[s * .23, .845, .496], [s * x, .802, .546], [s * x, .79 - i * .012, reach],
          [s * (x - .006), .75 - i * .012, reach + .014]], [.024, .02, .014, .001], '#aaac8c', wrist, .8, 0, 5)
      }
    }
    const profile: HindLegProfile = {
      hipWidth: .15, joints: [[1.08, 0], [.60, .197], [.335, -.149], [.054, -.018]],
      rings: [[1.265, -.046, .015, .03], [1.185, -.046, .107, .177], [1.03, -.024, .141, .194],
        [.85, .04, .125, .165], [.67, .155, .078, .104], [.60, .193, .065, .072],
        [.536, .127, .069, .088], [.453, .016, .058, .079], [.34, -.141, .041, .05],
        [.291, -.142, .032, .038], [.16, -.081, .028, .034], [.053, -.017, .043, .041]],
      socket: { trunk: body, span: [-.255,.177] }, flank: hide, footColor: '#3c928e', footScale: .237,
    }
    const legs = [-1, 1].map(s => runnerLeg(rig, hip, s, profile, true))
    const materials = hideFinishes(.007)
    body.build()
    coatPattern(materials[0]!, 1.08, 'runner', '#266277', '#74bdaf')
    const tailBones = [tail, whip]
    const stunnedPose = drapeSpine({ hip, chest, neck, head, jaw, tail:tailBones },
      { height:.53, roll:.98, pitch:1.57, turn:-.38, chin:.31, curl:-1.12, slope:-.63 })
    return { materials, pose(b, clip, u) {
      const p = tau * u, breath = Math.sin(p), wave = Math.cos(p)
      const run = clip === 'run', gait = run || clip === 'walk', airborne = clip === 'leap'
      const bite = clip === 'attack' ? pulse(u, .14, .49, .82) : 0
      const feed = Number(clip === 'eat')
      const jump = airborne ? pulse(u, .19, .48, .83) : 0
      const crouch = airborne ? pulse(u, 0, .16, .29) + pulse(u, .71, .86, 1) : 0
      const call = clip === 'roar' ? Math.sin(Math.PI * u) ** 2 : 0
      const dead = clip === 'death' ? ease((u - .04) / .40) : 0
      const stunned = clip === 'stunned' ? 1 : 0
      const roll = dead + stunned, twitch = stunned * Math.sin(3 * p) ** 5
      const rest = clip === 'idle' || gait ? 1 : 0
      const pelvis = b[hip]!
      pelvis.position.set((run ? -.123 : gait ? .123 : .034) * wave * rest + .075 * roll,
        1.08 - .27 * feed - .12 * bite + .012 * breath * rest - (gait ? .066 + .04 * Math.cos(2 * p) : 0) - (run ? .10 : 0)
        + .47 * jump - .20 * crouch - .75 * dead - .48 * stunned, .43 * bite + .39 * jump + .037 * crouch)
      pelvis.rotation.set(.44 * feed + .36 * bite + .24 * Number(run) - .21 * jump + .13 * crouch - .14 * call, .04 * breath * rest,
        .035 * wave * rest + 1.52 * dead + .16 * stunned + .07 * twitch)
      b[chest]!.rotation.x = -.10 * call + .14 * jump + .02 * breath * rest
      b[neck]!.rotation.set(.77 * feed + .13 * bite - .55 * call + .11 * jump + .15 * Number(run) + -.53 * stunned + .15 * twitch, .11 * breath * rest - .38 * roll, 0)
      b[head]!.rotation.set(-.29 * call + .08 * wave * rest + .10 * twitch, -.05 * wave * rest + .12 * twitch, -.09 * dead - .62 * stunned)
      b[jaw]!.rotation.x = .035 + (.12 + .10 * wave) * feed + .47 * bite + .68 * jump + .83 * call + .17 * Number(run) + .22 * roll + .1 * twitch
      b[tail]!.rotation.set(-pelvis.rotation.x * .8 - .07 * call, .12 * breath * rest + .05 * dead + .102 * stunned, 0)
      b[whip]!.rotation.set((run ? -.123 : gait ? .123 : .034) * wave * rest + .16 * jump, .16 * Math.sin(p - .6) * rest + .072 * dead + .106 * stunned + .035 * twitch, 0)
      for (const { s, arm, wrist } of arms) {
        b[arm]!.rotation.set(-.20 + .68 * stunned - .91 * jump + .32 * Number(run) + .18 * s * breath * Number(gait),
          s * .21 * jump, s * (.12 + .76 * jump + .22 * call + .32 * roll) + (s < 0 ? 1.12 * dead + .34 * stunned : 0))
        b[wrist]!.rotation.x = .16 - .40 * jump + .22 * roll
      }
      if (clip === 'stunned') stunnedPose(b, u)
      for (const leg of legs) {
        const s = leg.s, step = runnerStep(u,s,Boolean(run), run ? .42 : .62,
          run ? 1.02 : .86, run ? .69 : .34)
        const lift = gait ? step.lift : 0
        placeFoot(b, hip, leg, s * (.174 + .11 * jump) * (1 - roll) + (.48 + s * .16) * dead + s * .205 * stunned,
          .045 + lift + (.91 + s * .08) * jump + .002 * dead + .034 * Math.max(0, twitch * s),
          (gait ? step.z : s * .088) + (1.08 + s * .12) * jump + s * .47 * dead + (.09 - .07*s) * stunned,
          .45 * lift - .69 * jump, .96 * lift - 1.15 * jump - .66 * dead - .20 * stunned, s<0?2.56*stunned:0)
      }
    } }
  })
