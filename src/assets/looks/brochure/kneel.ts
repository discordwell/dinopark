import type { Group, Mesh } from 'three'
import { PI, tau } from './ink.ts'
import { ease, step } from './motion.ts'
import { riseSeconds, windUp } from './save.ts'
import { breath, hurtSpeed, stunBeats, type LargeAnimal } from './stun.ts'

type Grazer = Exclude<LargeAnimal, 'animal.apex'>
export function kneel(species: Grazer, clip: string, seconds: number, period: number) {
  const { meet, down, again } = stunBeats
  const moving = clip === 'hurtWalk' || clip === 'hurtRun'
  const run = clip === 'hurtRun'
  const t = clip === 'stunFall' ? Math.min(down, Math.max(0, seconds) - windUp) : down
  const r = moving ? riseSeconds : clip === 'stunRise' ? Math.max(0, seconds) : 0
  const inhale = clip === 'stunHold' ? breath(seconds) : 0
  const cycle = moving ? seconds / period : 0
  const wave = Math.sin(tau * cycle)
  // Flinch, plant, catch a second round, then drive through the last step.
  const startle = Math.sin(PI * ease(t / 0.52))
  const turn = ease((t - 0.18) / 0.83)
  const snap = ease(t / 0.17) - turn
  const second = Math.sin(PI * ease((t - again) / 0.3))
  const drive = ease((t - 1.03) / 0.33)
  const spent = ease((t - meet - 0.15) / 0.61)
  const thrust = drive - spent
  const rush = 1 - ease(t / 0.31)
  const jolt = Math.sin(PI * ease((t - meet) / 0.26))
  const drop = ease((t - meet - 0.2) / 0.97)
  const knock = Math.sin(PI * ease((t - 2.27) / 0.38))
  // Nose first on the way up. Forelegs take weight before the rear pair.
  const test = Math.sin(PI * ease(r / 1.21))
  const stand = ease((r - 0.54) / 3.06)
  const up = ease(r / riseSeconds)
  const folded = drop * (1 - stand)
  const limp = up * (0.5 - 0.5 * Math.cos(tau * (cycle - 0.18))) ** 3
  const heave = 0.106 * inhale + 0.044 * test
  const swaying = 0.15 * startle - 0.135 * second + 0.16 * Math.sin(PI * drop)
  const gait = (0.031 * wave - 0.075 * limp) * up
  const long = species === 'animal.diplodocus', plates = species === 'animal.stegosaurus'
  const bob = Math.sin((t + windUp) * 15) * rush
  const low = 0.085 * startle + 0.12 * second + 0.09 * thrust + 0.04 * knock
  const lift = long ? ease((t - 0.68) / 0.46) - ease((t - 1.23) / 0.31) : 0
  const pitch = (run ? 0.075 + 0.038 * wave : 0) + 0.095 * Math.sin(PI * drop) - 0.102 * Math.sin(PI * stand) +
    0.045 * thrust + 0.038 * limp - 0.058 * test - 0.032 * inhale - 0.14 * lift
  const downHeight = long ? 1.96 : plates ? 1.07 : 1.13

  function pose(h: number, trunk: Group, neck: Mesh, head: Mesh, tail: Mesh) {
    trunk.position.set(0.045 * bob + 0.16 * swaying + gait, h * (1 - low + 0.034 * bob
      - 0.083 * up - 0.074 * limp + 0.062 * lift) - (h - downHeight) * folded +
      heave + up * 0.032 * Math.sin(2 * tau * cycle), 0)
    trunk.rotation.set(pitch, 0.025 * wave, swaying - (long ? 0.075 : 0.14) * folded + gait)
    const raise = 0.075 * inhale + 0.23 * test + 0.19 * Math.sin(PI * stand)
    if (plates) {
      // The tail clears the back, then the pale outside spike comes across
      // the man's ribs. Keep the fans upright when the short forelegs fold.
      const wind = ease((t - 0.27) / 0.78) - drive
      const sweep = drive - ease((t - 1.49) / 0.84)
      neck.rotation.set(-0.12 - 0.22 * turn + 0.245 * folded + 0.41 * up - raise,
        -0.61 * snap - 0.8 * turn + 0.44 * spent + 0.25 * up, 0)
      head.rotation.set(0.15 - 0.11 * folded + 0.045 * wave, -0.36 * snap - 0.5 * turn + 0.47 * up, 0.12 * folded)
      tail.rotation.set(0.19 + 1.11 * wind - 0.396 * sweep - 0.14 * folded + 0.07 * inhale,
        0.36 * wind + 1.39 * sweep + 0.27 * spent + 0.12 * wave, -0.68 * wind - 0.06 * sweep)
    } else if (!long) {
      // Raise the broken horn on impact. When down, let the chin clear
      // the ground by a hand's width so a breath can lift the whole frill.
      neck.rotation.set(0.18 - 0.23 * startle + 0.06 * thrust - 0.2 * jolt
        - 0.125 * drop + 0.135 * up - raise + 0.027 * wave, -0.51 * snap - 0.13 * folded, 0)
      head.rotation.set(0.275 + 0.035 * bob - 0.2 * startle + 0.011 * thrust - 0.42 * jolt
        - 0.188 * drop - 0.048 * up + 0.046 * limp, -0.33 * snap - 0.13 * folded, -0.22 * folded + 0.05 * wave)
      tail.rotation.set(0.29 - 0.24 * drop + 0.09 * inhale, -0.68 * rush + 0.37 * turn - 0.23 * up + 0.12 * wave, 0)
    }
  }

  function foot(front: boolean, sign: number, height: number) {
    const offset = (sign > 0 ? 0.5 : 0) + (front ? (run ? 0.55 : 0.72) : 0)
    const contact = (run ? 0.46 : 0.65) + sign * 0.045
    const stride = (cycle + offset) % 1
    const walk = step(stride, contact)
    const travel = period * (run ? hurtSpeed[species].run : hurtSpeed[species].walk)
    const reach = travel * (contact / 2 - stride + ease(walk.swing))
    const bend = front ? 1 : -1
    const passing = step((t + windUp) / (long ? 1.15 : 0.77) + offset, 0.43)
    const pivot = Math.sin(PI * ease((turn - (front === (sign > 0) ? 0 : 0.38)) / 0.62))
    const brace = Math.sin(PI * ease((t - 1.01 - (sign > 0 ? 0.25 : 0)) / 0.55))
    const stomp = long && front && sign < 0
    return {
      reach: (1 - up) * (height * (0.27 * passing.forward * rush + 0.07 * sign +
        0.11 * pivot + bend * 0.105 * drop) + (stomp ? 1.63 * thrust : 0)) + up * reach,
      y: height * (0.18 * rush * passing.lift + 0.12 * pivot +
        (stomp ? 0 : 0.13 * brace) + up * walk.lift * (run ? 0.16 : 0.095)) + (stomp ? 1.42 * lift : 0),
      spread: folded * 0.67 + 0.22 * second + (stomp ? 0.59 * thrust : 0),
    }
  }
  return { pose, foot, folded, inhale, test, stand, up, wave, turn, snap, lift, startle, jolt, limp, pitch }
}
export type Kneel = ReturnType<typeof kneel>
