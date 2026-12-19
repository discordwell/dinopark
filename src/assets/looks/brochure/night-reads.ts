import { PI, tau } from './ink.ts'
import { clamp, ease, step } from './motion.ts'
import { leave } from './night-turns.ts'
import type { Runner } from './runners.ts'
import type { PackPose } from './second-fight.ts'

export const callLengths = { turnCall: 2, wait: 2.4, circleCall: 1.2 }

// The external heading is already aimed at the player. Carry the old
// bearing into the first frame and let the nose arrive before the feet.
export function calling(seconds: number, yaw: number) {
  const f = 60 * clamp(seconds / 2)
  const delta = Number.isFinite(yaw) ? Math.max(-PI, Math.min(PI, yaw)) : 0
  const turn = ease(f / 12)
  const lift = ease((f - 3) / 8)
  const voice = ease((f - 6) / 5)
  const breath = voice * Math.sin((f - 11) * tau / 15)
  return { f, delta, pivot: -delta * (1 - turn), lead: delta * (ease(f / 8) - turn), lift, voice, breath }
}

export function callPose(d: Runner, c: ReturnType<typeof calling>): PackPose {
  const { lift, voice, breath, lead, pivot } = c
  const pitch = -.17 - (d.sickle ? .69 : .48) * lift - .063 * breath
  return {
    pivot,
    centre: [0, d.hip + .095 * lift + .019 * breath, -.102],
    chest: [pitch, .4 * lead, .06 * breath],
    level: true, skull: [-.05 - .16 * voice + .048 * breath, lead, -.07 * breath],
    gap: .21 + 1.01 * voice + .105 * breath,
    tail: [-pitch + .1 * lift, -.2 - .93 * lift + .17 * breath, 0],
    spread: .18 + .91 * lift, beat: 0, open: lift, show: voice,
    foot: s => ({ reach: s * .139, lift: 0, pitch: 0 }),
  }
}

export function waitPose(d: Runner, seconds: number, hurt: number): PackPose {
  const wave = Math.sin(tau * seconds / callLengths.wait)
  const pitch = -.59 + .038 * wave + .7 * Math.abs(hurt)
  return {
    centre: [0, d.hip - .14 + .023 * wave, -.315],
    chest: [pitch, 0, .025 * wave],
    level: true, skull: [.12, 0, -.36 * hurt],
    tail: [-pitch - .28, .96 + .08 * wave, 0],
    gap: .038, spread: .07, beat: 0,
    foot: s => ({ reach: .213 + s * .139, lift: 0, pitch: 0 }),
  }
}

export function circlePose(d: Runner, seconds: number, side: number): PackPose {
  const u = seconds / callLengths.circleCall
  const wave = Math.sin(tau * u)
  const lift = .5 + .5 * Math.cos(tau * u)
  const pitch = -.18 - .22 * lift
  return {
    centre: [.083 * wave, d.hip + .052 * Math.cos(2 * tau * u), -.102],
    chest: [pitch, 0, -.18 * side],
    skull: [-pitch - .18, 0, 0],
    tail: [-pitch + .17, -.36 * side + .25 * wave, 0],
    gap: .39 + .76 * lift, spread: .63, beat: .32 * wave, show: .26 + .56 * lift,
    foot(s) {
      const foot = step(u + (s > 0 ? .5 : 0), .55)
      return { reach: foot.forward * .66 / d.scale[2], lift: .21 * foot.lift, pitch: .24 * foot.lift }
    },
  }
}

// Back along the captured sightline, then continue on that same line
// once the feet have turned. Positive metres along the initial -Z.
const backStep = (f: number) => .46 * ease(f / 10)
export function backAwayMetres(name: 'animal.velociraptor' | 'animal.dilophosaurus', seconds: number) {
  const f = 54 * clamp(seconds / 1.8)
  return backStep(f) * (name === 'animal.velociraptor' ? 1 : 2.017) + Math.max(0, f - 34) / 20
}

export function retreat(d: Runner, f: number, side: number, hurt: number): PackPose {
  const p = leave(d, Math.max(0, f - 10), side, hurt)
  const drop = ease((f - 2) / 8)
  const pitch = hurt ? 0 : .52 * drop
  p.chest[0] += pitch
  p.skull[0] += .15 * drop - pitch
  p.tail[0] -= pitch
  p.gap *= 1 - .88 * drop
  if (f < 10) {
    p.foot = s => {
      const step = ease((f - (s < 0 ? 0 : 5)) / 5)
      const lift = Math.sin(PI * step)
      return { reach: s * .139 + backStep(f) - .46 * step, lift: .16 * lift, pitch: -.1 * lift }
    }
  }
  return p
}
