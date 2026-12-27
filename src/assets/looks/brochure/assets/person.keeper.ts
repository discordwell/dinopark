import { roster } from '../detail.ts'
import type { Press } from '../ink.ts'
import { define, cream, gold, ink, paper, red, sea, sides, staff, type Cut } from '../kit.ts'

/** Variants 0 and 1 are nobody in particular; from this one on, by day, the six by name (R410), in the order of core/data/risk's ROSTER. */
export const KEEPER_SIX = 2
/**
 * What each of them has on his head at work: the hair, the beard, the shape and the colour are those person.detail.ts has him by, and there is nothing else of that
 * here: a beret, a peaked cap, a knot, a flat cap, curls under a band, and a watch cap. By face and cap he is known again.
 */
const HEADS: readonly ((m: Cut, hair: string, own: string) => void)[] = [
  (m, hair, own) => {
    m.post(hair, 0, 0.1, 0, 0.148, 0.092, 0.13)
    m.at([0, 0.152, 0], 0, () => {
      m.post(own, 0, 0, 0, 0.176, 0.091, 0.196)
      m.post(own, 0, 0.053, 0, 0.196, 0.039, 0.107)
    }, 1, 0.175)
  },
  (m, hair, own) => {
    m.post(hair, 0, 0.044, -0.067, 0.113, 0.193, 0.126, 7)
    m.post(own, 0, 0.142, 0, 0.164, 0.154, 0.136)
    m.box(own, 0, 0.082, 0.17, 0.27, 0.024, 0.15)
  },
  (m, hair, own) => {
    m.post(hair, 0, 0.125, -0.025, 0.168, 0.126, 0.135)
    m.post(hair, 0, 0.226, -0.1, 0.109, 0.119, 0.092)
    m.post(own, 0, 0.176, -0.09, 0.118, 0.045, 0.1)
  },
  (m, hair, own) => {
    m.post(hair, 0, 0.044, -0.06, 0.123, 0.16, 0.126, 7)
    m.post(own, 0, 0.142, 0.01, 0.2, 0.05, 0.205)
    m.post(own, 0, 0.176, -0.01, 0.15, 0.036, 0.15)
  },
  (m, hair, own) => {
    m.post(hair, 0, 0.143, -0.045, 0.176, 0.153, 0.148)
    for (let i = -2; i <= 2; i++) m.post(hair, i * 0.071, 0.174 - 0.015 * i * i, 0.069 - 0.022 * i * i, 0.068, 0.112, 0.054, 6)
    m.post(own, 0, 0.088, 0, 0.171, 0.053)
  },
  (m, _hair, own) => {
    m.post(own, 0, 0.15, -0.014, 0.154, 0.159, 0.129)
    m.post(own, 0, 0.082, 0, 0.169, 0.071)
    m.post(own, 0, 0.242, -0.014, 0.131, 0.042, 0.064)
  },
]

/** After the six: Lindqvist's daughter, by day, for one forenoon (R417): waist high, in a yellow coat with its hood up, his ginger hair under it. */
export const SMALL_ONE = KEEPER_SIX + HEADS.length
const coat = '#f2b632'
const smallOne = (press: Press) => staff(press, {
  size: [0.62, 0.6, 0.6], hair: roster[5]![1], skin: roster[5]![0], trousers: '#3f6fa8', shirt: coat, accent: cream,
  hat(m) {
    m.post(coat, 0, 0.09, -0.05, 0.2, 0.3, 0.2, 9)
    m.post(coat, 0, 0.25, -0.07, 0.12, 0.08, 0.13, 8)
    for (const s of sides) m.box(roster[5]![1], s * 0.1, 0.02, 0.12, 0.05, 0.16, 0.05)
  },
  gear(m) {
    m.lathe(coat, [[-0.2, 0.27, 0.21], [0.1, 0.22, 0.16], [0.42, 0.2, 0.14]], 9)
    for (const y of [0.05, 0.17, 0.29]) m.box(cream, 0, y, 0.19 - y * 0.12, 0.03, 0.03, 0.02)
  },
})

/** R413: a driver's jacket, of brown leather, and what is worn with it. */
const LEATHER = '#5f4331', DENIM = '#39424f', FLEECE = '#b8a888'
/**
 * By night whoever lies by a jeep, on a road or in an area is one of the park's drivers and hands, in a jacket (R413): by day there are six keepers, each with a face, and none
 * of them lies there. `variant` 1, by night: there is a dressing in the pack, red with the white cross on it; the others carry a canvas satchel with nothing in it (far-4: "it
 * looks like the very thing I need").
 */
export default define('person.keeper', (press, variant) => {
  if (!press.night && variant === SMALL_ONE) return smallOne(press)
  const v = press.night ? -1 : variant - KEEPER_SIX, own = roster[v]
  return staff(press, {
    size: own ? [own[3], own[4], 0.82] : [0.939, 0.97, 0.762],
    hair: own?.[1] ?? '#60372e',
    skin: own?.[0] ?? '#d18155',
    trousers: press.night ? DENIM : sea,
    shirt: press.night ? LEATHER : gold,
    accent: own?.[2] ?? (press.night ? FLEECE : cream),
    beard: v === 3 || v === 5,
    jacket: press.night,
    hat(m) {
      if (own) return HEADS[v]!(m, own[1], own[2])
      // His cap is wherever he lost it.
      if (press.night) { m.post('#60372e', 0, 0.075, -0.03, 0.141, 0.172, 0.142); return }
      m.post('#60372e', 0, 0.031, -0.063, 0.128, 0.164, 0.134)
      m.post(cream, 0, 0.098, 0, 0.234, 0.029, 0.227, 10)
      m.post(gold, 0, 0.156, 0, 0.15, 0.109, 0.123)
      m.post(red, 0, 0.134, 0, 0.154, 0.038, 0.143)
      m.panel(ink, 0, 0.153, 0.148, 0.067, 0.047)
    },
    gear(m) {
      if (press.night) {
        // The jacket stands open, its collar of fleece turned up, a pocket on each side.
        m.box(FLEECE, 0, 0.47, -0.075, 0.292, 0.092, 0.075)
        for (const s of sides) {
          m.beam(FLEECE, [s * 0.128, 0.478, -0.04], [s * 0.066, 0.36, 0.142], 0.058, 0.034)
          m.beam(LEATHER, [s * 0.069, 0.4, 0.138], [s * 0.077, 0.02, 0.139], 0.075, 0.03)
          m.box(ink, s * 0.128, 0.1, 0.141, 0.088, 0.016, 0.016)
        }
      } else {
        // Teal dungarees, crossed braces and the red field pack stay visible
        // from overhead even when the keeper's face is pressed to the ground.
        m.box(sea, 0, 0.158, 0.099, 0.276, 0.251, 0.073)
        m.panel(paper, 0, 0.192, 0.139, 0.133, 0.065)
        for (const s of sides) {
          m.beam(sea, [s * 0.131, 0.445, -0.096], [s * 0.113, 0.278, 0.147], 0.066)
          m.beam(sea, [s * 0.128, 0.462, -0.073], [-s * 0.106, 0.186, -0.129], 0.059)
          m.box(gold, s * 0.112, 0.293, 0.154, 0.048, 0.044, 0.019)
        }
      }
      // By night only a pack with a dressing in it is the red one: a red box on a dead man's back that could not be opened was "his worst so far" (far-6, 540, R374).
      // The others' is a canvas satchel, slack and turned out, its flap hanging.
      if (press.night && variant !== 1) {
        const canvas = '#4b4a3b'
        m.box(canvas, 0, 0.128, -0.1, 0.27, 0.2, 0.06)
        m.box(ink, 0, 0.232, -0.1, 0.24, 0.012, 0.045)
        m.at([0.03, 0.226, -0.135], 0.12, () => m.box('#5a5846', 0, 0.075, -0.012, 0.26, 0.15, 0.014))
        m.beam(canvas, [-0.12, 0.05, -0.13], [-0.2, -0.05, -0.12], 0.022)
        return
      }
      m.box(red, 0, 0.161, -0.13, 0.324, 0.284, 0.128)
      m.box(ink, 0, 0.19, -0.201, 0.333, 0.126, 0.029)
      m.panel(paper, 0, 0.19, -0.218, 0.184, 0.04)
      m.panel(paper, 0, 0.19, -0.22, 0.045, 0.108)
      m.box(cream, 0, 0.103, -0.2, 0.313, 0.026, 0.018)
    },
  })
})
