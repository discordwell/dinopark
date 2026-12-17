import * as T from 'three'
import type { Ring } from '../kit/animal.ts'
import { muzzle } from '../kit/jaws.ts'
import type { HindLegProfile } from '../kit/limbs.ts'
import { specimen } from '../kit/specimen.ts'
import { countershade, ease, placeFoot, pulse, runnerLeg, scaleHide, spineWeights, stepTarget, tau } from '../kit/theropod.ts'

const mulberry = '#b67385', cornflower = '#93c9ff', buff = '#ffda9c'

export const compsognathus = specimen('animal.compsognathus', [.20, .49, 1.02],
  { idle: 1.74, run: .32, attack: .60, feed: .83, death: .79 }, rig => {
    const { joint, sweep, loft } = rig
    const hip = joint([0, .303, 0]), chest = joint([0, .307, .089], hip)
    const neck = joint([0, .328, .153], chest), head = joint([0, .421, .267], neck)
    const jaw = joint([0, .411, .307], head)
    const tail = joint([0, .302, -.104], hip), mid = joint([0, .288, -.263], tail)
    const tip = joint([0, .306, -.422], mid)
    const spine = spineWeights([[-.5, tip], [-.31, mid], [-.14, tail], [-.02, hip], [.102, chest], [.19, neck], [.28, head]])
    const ribs: Ring[] = [
      [-.578, .352, .002, .003], [-.448, .308, .013, .015], [-.288, .287, .022, .025],
      [-.145, .298, .034, .039], [-.044, .299, .058, .066], [.047, .291, .073, .080],
      [.108, .298, .060, .073], [.15, .32, .037, .057], [.18, .366, .027, .044],
      [.21, .405, .025, .038], [.256, .428, .032, .037], [.308, .425, .022, .023],
    ]
    loft(ribs, spine, countershade(ribs, buff, mulberry, cornflower), { sides: 12, steps: 1 })
    const nose: Ring[] = [
      [.25, .433, .015, .021], [.285, .44, .041, .044], [.313, .44, .043, .039],
      [.344, .431, .032, .027], [.397, .424, .020, .018], [.432, .417, .003, .008],
    ]
    const chin: Ring[] = [
      [.281, .413, .013, .014], [.313, .407, .034, .018], [.359, .406, .025, .013],
      [.399, .406, .019, .010], [.429, .409, .003, .004],
    ]
    const gum = (_z: number, upper: boolean) => upper ? .415 : .411
    const detail = { scale: .083, sections: 7, sides: 8, oralLayer: 0 }
    muzzle(rig, nose, true, head, gum, { hide: '#bb7f88', lip: '#d9a588', flesh: '#c46077' }, detail)
    muzzle(rig, chin, false, jaw, gum, { hide: buff, lip: '#edbd8e', flesh: '#de8598' }, { ...detail, sections: 5 })
    const arms: { s: number; arm: number }[] = []
    for (const s of [-1, 1]) {
      // The iris and socket follow the same convex surface at swarm scale.
      const x = s * .036
      const globe = new T.SphereGeometry(1, 8, 4).scale(.011, .015, .021).translate(x, .448, .317)
      rig.add(globe, p => {
        const relief = (p.x - x) * s / .011
        return new T.Color(relief > .53 ? '#ffce65' : '#634352')
      }, head)
      const pupil = new T.SphereGeometry(1, 5, 3).scale(.0025, .008, .005)
      rig.add(pupil.translate(s * .046, .449, .320), '#3f303d', head)
      sweep([[s * .020, .455, .264], [s * .034, .466, .291], [s * .039, .463, .316],
        [s * .032, .446, .347]], [.005, .010, .008, .002], '#bddeff', head, .8, 0, 5, 1)
      const nare = new T.SphereGeometry(1, 4, 3).scale(.002, .0035, .007)
      rig.add(nare.translate(s * .019, .428, .395), '#704f55', head)
      for (let i = 0; i < 4; i++) {
        const z = .344 + i * .021, width = .026 - .003 * i
        const fang = new T.ConeGeometry(.0036, .010 + .003 * (i % 2), 4, 1, true)
        fang.rotateX(Math.PI - .20).translate(s * width, .414, z)
        rig.add(fang, '#f5ddb6', head)
      }
      const arm = joint([s * .046, .308, .114], chest)
      arms.push({ s, arm })
      sweep([[s * .042, .314, .111], [s * .062, .267, .09], [s * .065, .248, .115], [s * .064, .233, .158]],
        [.022, .014, .012, .009], '#ca8c84', arm, .87, 0, 5, 1)
      for (const d of [-1, 1]) {
        sweep([[s * .064, .235, .153], [s * (.065 + .007 * d), .219, .18], [s * (.065 + .008 * d), .208, .186]],
          [.009, .0055, .0007], '#e0b68d', arm, .9, 0, 4, 1)
      }
    }
    const profile: HindLegProfile = {
      hipWidth: .046, joints: [[.303, -.006], [.171, .063], [.085, -.044], [.016, -.003]],
      rings: [[.352, -.018, .006, .012], [.318, -.014, .040, .060], [.266, .008, .037, .054],
        [.18, .059, .019, .026], [.151, .045, .019, .024], [.088, -.041, .012, .015],
        [.069, -.034, .009, .012], [.017, -.003, .013, .013]],
      flank: mulberry, footColor: '#d0a187', footScale: .075,
    }
    const legs = [-1, 1].map(s => runnerLeg(rig, hip, s, profile, 7, false, true))
    return { materials: [scaleHide(.0018)], pose(b, clip, u) {
      const p = tau * u, run = Number(clip === 'run'), idle = Number(clip === 'idle')
      const feed = Number(clip === 'feed'), dead = clip === 'death' ? ease((u - .025) / .43) : 0
      const hop = clip === 'attack' ? pulse(u, .14, .48, .83) : 0
      const recoil = clip === 'attack' ? pulse(u, 0, .13, .25) + pulse(u, .72, .86, 1) : 0
      const tug = feed * pulse(u, .53, .73, .96), peck = feed * Math.sin(p)
      const sway = Math.sin(p) * (idle + run)
      b[hip]!.position.set(.006 * Math.cos(p) * (idle + run) + .015 * dead,
        .303 + .004 * sway - (.044 + .013 * Math.cos(2 * p)) * run
        + .175 * hop - .066 * recoil - .067 * feed - .216 * dead, .128 * hop - .014 * tug)
      b[hip]!.rotation.set(.19 * run - .25 * hop + .18 * recoil + .41 * feed,
        -.085 * tug, .041 * sway + 1.51 * dead)
      b[chest]!.rotation.x = .022 * sway + .10 * feed - .05 * tug
      b[neck]!.rotation.set(.22 * run - .24 * hop + .515 * feed - .34 * tug + .027 * peck,
        .18 * Math.sin(2 * p) * idle + .30 * tug - .20 * dead, 0)
      b[head]!.rotation.set(-.09 * run - .17 * hop - .23 * feed + .15 * tug,
        .14 * Math.sin(p - .45) * idle + .17 * tug - .12 * dead,
        .13 * sway - .20 * tug)
      b[jaw]!.rotation.x = .018 + .20 * run + .79 * hop + (.095 - .04 * Math.cos(2 * p)) * feed - .065 * peck + .26 * dead
      for (const [i, id] of [tail, mid, tip].entries()) {
        b[id]!.rotation.set((i === 0 ? -b[hip]!.rotation.x * .37 : 0) + .10 * hop + .045 * sway + .063 * feed,
          .135 * Math.sin(p - i * .57) * (idle + run) + .075 * dead - .08 * tug, 0)
      }
      for (const { s, arm } of arms) {
        b[arm]!.rotation.set(.19 * run + s * .18 * sway - .74 * hop - .53 * feed,
          0, s * (.16 + .33 * hop + .23 * dead) + (s < 0 ? .78 * dead : 0))
      }
      for (const leg of legs) {
        const s = leg.s, step = stepTarget(u + (s < 0 ? .5 : 0) + .035, .40, .31, .113)
        placeFoot(b, hip, leg, s * (.052 + .018 * feed) * (1 - dead) + (.172 + s * .034) * dead,
          .014 + run * step.lift + (.235 + s * .025) * hop + (s > 0 ? .015 : 0) * dead,
          s * .029 * (1 - run) + run * step.z + (.078 + s * .075) * hop + s * .046 * feed + s * .085 * dead,
          .72 * run * step.lift + .48 * hop - .08 * dead,
          .85 * run * step.lift + .76 * hop - .69 * dead)
      }
    } }
  })
