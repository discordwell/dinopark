import { tau, type V } from '../ink.ts'
import type { FolkHand, FolkPose } from './seam.ts'
import { small, minder } from './a-clothes.ts'
import { gaze, peer } from './a-gazer.ts'

// A held part of a beat, with time on either side to arrive and to let go.
function hold(a: number, start: number, inAt: number, outAt: number, end: number) {
  a %= tau
  const t = Math.max(0, Math.min(1, (a - start) / (inAt - start), (end - a) / (end - outAt)))
  return t * t * (3 - 2 * t)
}

function conduct(a: number): FolkPose {
  // Down, in, out, up. Weight the first stroke and catch the fourth before the repeat.
  const down = hold(a, .03, .91, 1.03, 1.94)
  const stroke = .067 * Math.sin(4 * a - 1.48)
  const cue = hold(a, 2.41, 3.56, 4.31, 5.86)
  return {
    body: [.026 + .178 * down + stroke, -.264 * Math.sin(a) + .094 * Math.sin(2 * a), .133 * Math.cos(a) - .09 * down],
    head: [-.055 - .091 * down, -.352 * cue + .141 * Math.cos(a), -.091 * Math.cos(a)],
    right: [.357, .419, .354], left: [-.245 - .247 * cue, .235 + .393 * cue + stroke, .374 - .099 * cue],
  }
}

function phone(a: number): FolkPose {
  const say = hold(a, .28, 1.12, 2.18, 3.19), listen = hold(a, 3.33, 4.04, 4.98, 6.14)
  return {
    body: [.029 - .043 * say, .103 * say, .022 * Math.sin(a)],
    head: [.141 * listen - .08 * say, .248 * say, .15 + .09 * listen],
    left: [-.213, .535, .108],
    right: [.245 + .136 * say, .062 + say * (.42 + .117 * Math.sin(5 * a)), .209 + .208 * say],
  }
}

function write(a: number): FolkPose {
  const up = hold(a, 2.94, 3.93, 5.08, 6.27)
  return {
    body: [.109 - .145 * up, .084 - .26 * up, -.032],
    head: [.228 - .381 * up, -.211 + .547 * up, -.084 * up],
    right: [-.042 + .043 * Math.sin(7 * a) + .193 * up, .273 + .186 * up, .34 + .046 * Math.cos(2 * a)],
    left: [-.2, .204, .336],
  }
}

function water(a: number): FolkPose {
  const pour = hold(a, .04, 1.49, 3.72, 5.8), sweep = Math.sin(a - 1.17)
  return {
    body: [.049 + .523 * pour, .476 * sweep, -.137 * sweep],
    head: [.417 - .32 * pour, .105 * Math.sin(a), .074 * sweep],
    right: [.094, .269, .446], left: [-.127, .174, .453],
  }
}

function strike(a: number): FolkPose {
  const scrape = hold(a, 1.017, 1.354, 1.48, 2.37), guard = hold(a, 1.57, 2.43, 4.37, 6.09)
  return {
    legs: 'kneels', body: [.317 + .334 * guard, -.15 + .16 * scrape, .083 * guard],
    head: [.548 - .184 * guard, -.073 + .166 * scrape, -.139 * guard],
    right: [-.009 + .3 * scrape + .061 * guard, .149 + .116 * scrape - .071 * guard, .324 + .163 * guard],
    left: [-.095 + .047 * guard, .145 + .044 * guard, .324 + .171 * guard],
  }
}

// Work back from two shared grips. Chest pitch changes both reach and height.
// Opposite one another, .664 m apart at life size. The feet stay with the rig.
function pair(a: number, child: boolean): FolkPose {
  const sway = Math.sin(a), out = sway * sway, turn = .104 * sway
  const pitch = child ? -.187 - .102 * out : .188 + .06 * Math.cos(2 * a)
  const y = .954 + .023 * out, z = .523 - .018 * out
  const [sx, sy, sz] = (child ? small : minder).size
  const wrist = (s: number): V => {
    const x = (s * .105 + (child ? -1 : 1) * .082 * sway) / sx
    const lift = y / sy - .885 - .009 * sway
    const reach = (child ? .664 - z : z) / sz
    const h = lift * Math.cos(pitch) + reach * Math.sin(pitch)
    const d = reach * Math.cos(pitch) - lift * Math.sin(pitch)
    return [x * Math.cos(turn) - d * Math.sin(turn), h, d * Math.cos(turn) + x * Math.sin(turn)]
  }
  return {
    body: [pitch, turn, 0], head: [child ? -.288 : .382, .129 * sway, -.12 * Math.sin(a - .37)],
    right: wrist(1), left: wrist(-1),
  }
}

function steady(a: number): FolkPose {
  const slip = hold(a, .442, 1.98, 2.14, 3.84), catchIt = hold(a, 1.26, 2.17, 2.27, 3.31)
  return {
    body: [.112 + .194 * catchIt, .046 * slip, -.167 * slip],
    head: [.32 - .277 * catchIt, -.131 * Math.cos(a), .178 * slip],
    right: [.285 + .071 * slip, .535 + .132 * slip, .5 - .077 * catchIt],
    left: [-.221 + .053 * slip, .482 + .031 * catchIt, .281 - .079 * catchIt],
  }
}

export const poses: FolkHand['poses'] = {
  gaze, peer, conduct, phone, write, water, strike, swung: a => pair(a, true), swings: a => pair(a, false), steady,
  // On the seat of a swing, a rope in each hand, legs out as she goes forward (the builder's hand, 2026-12-28).
  ropes: a => ({ legs: 'sits', body: [-.12 - .1 * Math.sin(a), 0, 0], head: [-.05 + .12 * Math.sin(a), 0, 0], right: [.27, .56, .2], left: [-.27, .56, .2] }),
}
