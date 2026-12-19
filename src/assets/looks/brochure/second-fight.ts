import { LARGE } from '../../../core/data/animals.ts'
import { SAVE } from '../../../core/data/breach.ts'
import { SPECIES } from '../../../core/data/species.ts'
import { breakdown, limpFoot } from './answers.ts'
import { PI, tau, type V } from './ink.ts'
import { ease, step } from './motion.ts'
import type { Runner } from './runners.ts'

// The shot and call clocks run forward from zero, including on a seek.
export const fightFrames = { hit: 0, touches: [9, 18], cry: 25, plant: 13 } as const
export const fightLengths = { mourn: 64 / 30, struck: 14 / 30, rise: 24 / 30 }

interface Foot {
  reach: number
  lift: number
  pitch: number
  out?: number
}
export interface PackPose {
  pivot?: number
  roll?: number
  drag?: number
  centre: V
  chest: V
  skull: V
  level?: boolean
  tail: V
  gap: number
  spread: number
  beat: number
  show?: number
  open?: number
  foot: (side: number) => Foot
  // Weight of the actual landing pose, including per-animal warn offsets.
  settle?: number
}

const riseTravel = (frame: number) => .48 * ease((frame - 3) / 17)

/** Travel along +Z, metres from the standing mark. The caller owns the root. */
export function riseAdvance(name: 'animal.velociraptor' | 'animal.dilophosaurus', seconds: number) {
  return riseTravel(seconds * 30) * (name === 'animal.velociraptor' ? 1 : 2.017)
}

export function rise(d: Runner, frame: number, hurt: number): PackPose {
  const at = (a: number, b: number) => ease((frame - a) / (b - a))
  const gather = (at(0, 3) - at(3, 7)) * (hurt ? .32 : 1)
  const rear = at(3, 10)
  const spread = at(4, 9)
  const limp = hurt * (1 - rear)
  const pitch = -.17 + .26 * gather - .99 * rear + .68 * Math.abs(limp)
  const travel = riseTravel(frame)
  return {
    centre: [0, d.hip - .12 * gather + .122 * rear - .135 * Math.abs(limp), -.102],
    chest: [pitch, 0, 0],
    skull: [-pitch - .05 - .12 * rear, 0, -.56 * limp],
    tail: [-pitch + .13 * Math.sin(-.6) - .09 * rear - .79 * Math.abs(limp), .5 * Math.sin(-.4) + (d.sickle ? 1.53 : -1.1) * rear, 0],
    gap: .21 + .72 * spread + .14 * Math.abs(limp),
    spread: .18 + spread, beat: 0, open: spread, show: at(5, 9),
    settle: at(16, 24),
    foot(s) {
      const swing = s > 0 ? at(2, fightFrames.plant) : at(fightFrames.plant, 21)
      const lift = Math.sin(PI * swing)
      return { reach: s * .139 + .48 * swing - travel, lift: (s > 0 ? .28 : .15) * lift, pitch: .32 * lift }
    },
  }
}

export function mourn(d: Runner, frame: number, side: number): PackPose {
  const at = (a: number, b: number) => ease((frame - a) / (b - a))
  const [one, two] = fightFrames.touches
  const reach = at(0, one) - 1.26 * at(one, 13) + 1.26 * at(13, two)
  const draw = at(two, fightFrames.cry)
  const sing = at(23, fightFrames.cry)
  const throat = sing * Math.sin((frame - fightFrames.cry) * .54)
  const turn = at(49, 62)
  const dip = reach * (1 - draw)
  const pitch = -.19 + .63 * dip - .72 * draw
  const z = -.34 + .4 * at(0, 8) - .162 * draw - .09 * (at(one, 13) - at(13, two))
  return {
    pivot: side * (1.24 - 1.24 * turn),
    centre: [0, d.hip - .025 * dip + .114 * draw + .012 * throat, z],
    chest: [pitch, 0, 0],
    skull: [.12 - pitch - 1.32 * draw + .047 * throat, -side * .58 * (at(48, 56) - turn), -side * .11 * dip],
    tail: [-pitch - .27 - .22 * dip + .14 * draw, -.29 * side * draw, 0],
    gap: .035 + 1.21 * sing + .065 * throat,
    spread: .08 + .62 * draw, beat: -.12 * side * dip, show: at(21, fightFrames.cry),
    settle: at(54, 64),
    foot(s) {
      const step = s > 0 ? at(0, 6) : at(6, 10)
      const pivot = s === side ? at(48, 56) : at(56, 63)
      const lift = .13 * Math.sin(PI * step) + .17 * Math.sin(PI * pivot)
      return { reach: s * .139 - .34 + .238 * step - z, lift, pitch: lift }
    },
  }
}

export function struck(d: Runner, frame: number, side: number): PackPose {
  const at = (a: number, b: number) => ease((frame - a) / (b - a))
  // No anticipation. The breast goes first, the tail is still travelling
  // when the knee folds. Only then does the animal look back at the blow.
  const kick = at(0, 2) - at(3, 7)
  const whip = at(1, 5) - at(7, 12)
  const give = at(3, 7) - .73 * at(9, 13)
  const snap = at(4, 8)
  const pitch = -.17 - .45 * kick + .427 * give - .32 * at(9, 12)
  const z = -.102 - .33 * kick
  return {
    centre: [-side * .19 * kick, d.hip - .037 * kick - .245 * give, z],
    chest: [pitch, -side * .57 * kick, side * (.67 * kick - .47 * give)],
    skull: [-pitch - .05 - .32 * kick + .35 * snap, side * (1.54 * snap - .45 * kick), -side * .3 * give],
    tail: [-pitch - .073 + .55 * whip, -.195 + side * 1.09 * whip, 0],
    gap: .21 + .79 * kick + .31 * give,
    spread: .18 + .8 * kick + .35 * give, beat: side * (.55 * give - .52 * kick),
    settle: at(10, 14),
    foot(s) {
      const fold = s === side ? give : 0
      return { reach: s * .139 - .102 - z + .07 * fold, lift: .135 * fold, pitch: .35 * fold }
    },
  }
}

export function pace(d: Runner, seconds: number, period: number, side: number, hurt: number): PackPose {
  const u = seconds / period, a = u * tau
  const shift = Math.sin(a)
  const pitch = -.16 + .032 * Math.cos(2 * a) + .62 * Math.abs(hurt)
  const cant = side * (.41 + .044 * shift)
  return {
    centre: [side * .054 + .052 * shift, d.hip - .042 - .08 * Math.abs(hurt) + .033 * Math.sin(2 * a), -.102],
    chest: [pitch, cant, -.075 * shift],
    skull: [-.05, side * 1.61, -.56 * hurt - .035 * shift], level: true,
    tail: [-pitch - .24 - .57 * Math.abs(hurt), -cant - side * .33 + .18 * shift, 0],
    gap: .08, spread: .43, beat: .42 * shift,
    foot(s) {
      const { forward, lift, swing } = step(u + (s > 0 ? .5 : 0), .6)
      return { reach: forward * .3 * period / d.scale[2], lift: .2 * lift, pitch: lift * (.34 - .52 * swing) }
    },
  }
}

export function limp(d: Runner, u: number, fast: boolean, duration: number, side: number): PackPose {
  const { buckle, hitch, sway } = breakdown(u)
  const species = d.sickle ? SPECIES.velociraptor : SPECIES.dilophosaurus
  const speed = fast ? species.breach.speedWorld * SAVE.damagedPace : LARGE.wanderSpeed
  const stride = speed * duration / d.scale[2]
  const y = d.hip - .127 - .117 * buckle + .068 * hitch
  const pitch = .51 + .082 * buckle - .11 * hitch + (fast ? .025 : 0)
  return {
    centre: [side * (.185 * buckle - .246 * hitch), y, -.102],
    chest: [pitch, side * .157 * sway, side * (.31 * hitch - .39 * buckle)],
    skull: [-pitch - .09 + .065 * buckle, -side * .095 * sway, -side * (.39 + .23 * hitch)],
    gap: .31 + .09 * hitch,
    drag: -side * (.72 + .53 * hitch),
    tail: [-pitch - .86 + .09 * buckle, -side * (.51 + .51 * hitch), side * .14 * sway],
    spread: .31 + .53 * buckle, beat: side * (.62 * hitch + .24 * buckle),
    foot(s) {
      const { weak, reach, lift } = limpFoot(u, -side * s, stride, fast)
      return { reach, lift: (weak ? .301 : .17) * lift, pitch: (weak ? .57 : .18) * lift, out: weak ? .085 * lift : 0 }
    },
  }
}
