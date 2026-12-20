import { MathUtils, type Object3D, type Vector3 } from 'three'
import { Cut, gold, ink, loft, paper, tile } from './ink.ts'

const rubber = '#122833',
  chrome = '#dbe0cb',
  bottle = '#1bcab8'
export const dartLengths = { idle: 3.4, raise: 0.5, fire: 2, empty: 1 }

// Local -Z down the barrel. The same cuts sit on the backboard.
export function airGun(m: Cut) {
  m.surface = tile.leaflet
  m.box(rubber, 0, -0.027, 0.013, 0.053, 0.173, 0.069)
  m.box(ink, 0, 0.034, -0.094, 0.086, 0.077, 0.268)
  m.box('#080f17', 0, 0.073, -0.097, 0.062, 0.009, 0.224)
  for (const s of [-1, 1]) m.box(chrome, s * 0.037, 0.084, -0.096, 0.012, 0.036, 0.244)
  m.box(rubber, 0, -0.04, -0.074, 0.019, 0.012, 0.12)
  m.box(rubber, 0, -0.022, -0.127, 0.017, 0.065, 0.017)
  m.box(chrome, 0, -0.013, -0.064, 0.01, 0.039, 0.01)
  loft(
    m,
    [
      [-0.65, 0.076, 0.028, 0.028],
      [-0.596, 0.076, 0.028, 0.028],
      [-0.59, 0.076, 0.016, 0.016],
      [-0.25, 0.076, 0.016, 0.016],
      [-0.23, 0.076, 0.039, 0.039],
      [-0.198, 0.076, 0.039, 0.039],
    ],
    (j) => (j === 2 ? chrome : rubber),
  )
  // The squat air cylinder, twin silver collars and side manometer.
  m.surface = tile.interlock
  loft(
    m,
    [
      [-0.578, -0.016, 0.022, 0.022],
      [-0.562, -0.016, 0.055, 0.055],
      [-0.541, -0.016, 0.07, 0.07],
      [-0.522, -0.016, 0.07, 0.07],
      [-0.318, -0.016, 0.07, 0.07],
      [-0.292, -0.016, 0.07, 0.07],
      [-0.26, -0.016, 0.046, 0.046],
      [-0.18, -0.016, 0.031, 0.031],
    ],
    (j, i) => (j === 2 || j === 4 ? chrome : j === 6 ? ink : i < 2 || i > 6 ? bottle : '#147b73'),
  )
  m.box(rubber, -0.055, 0.05, -0.183, 0.068, 0.026, 0.045)
  m.at(
    [-0.082, 0.062, -0.158],
    -0.08,
    () => {
      m.disc(rubber, 0, 0, 0, 0.053, 0.053, 12)
      m.disc(paper, 0, 0.002, 0, 0.041, 0.041, 12)
      m.tri(ink, [-0.006, 0.004, 0.008], [0.006, 0.004, 0.008], [0.018, 0.004, -0.027])
      m.box(gold, 0, 0.004, -0.034, 0.02, 0.003, 0.008)
    },
    1,
    0,
    1.07,
  )
  m.box(chrome, 0, 0.109, -0.6, 0.008, 0.028, 0.017)
  m.surface = tile.enamel
}

export function dart(m: Cut) {
  const prev = m.surface
  m.surface = tile.interlock
  m.box(chrome, 0, 0, -0.047, 0.007, 0.007, 0.112)
  m.box(bottle, 0, 0, 0.012, 0.027, 0.025, 0.103)
  loft(
    m,
    [
      [0.055, 0, 0.014, 0.014],
      [0.09, 0, 0.029, 0.029],
      [0.108, 0, 0.024, 0.024],
    ],
    (_, i) => (i % 2 ? gold : '#fff596'),
    6,
  )
  m.surface = prev
}

const smooth = MathUtils.smoothstep
export function carryDart(gun: Object3D, clip: string, t: number, last: boolean) {
  const fire = clip === 'fire',
    u = fire ? t : 0
  const lift = clip === 'raise' ? 1 - smooth(t, 0, 0.5) : 0
  const kick = smooth(u, 0, 0.068) - smooth(u, 0.068, 0.26)
  const roll = clip === 'empty' ? 1 : smooth(u, 0.16, 0.62) - (last ? 0 : smooth(u, 1.56, 2))
  const sway = clip === 'idle' ? 0.006 * Math.sin((2 * Math.PI * t) / dartLengths.idle) : 0
  gun.position.set(
    0.21,
    -0.214 + sway + 0.014 * kick - 0.12 * lift + 0.018 * roll,
    -0.487 + 0.028 * kick - 0.035 * roll,
  )
  gun.rotation.set(-0.064 + 0.096 * kick + 0.03 * roll - 0.38 * lift, 0.35 + 0.43 * roll, -0.085 + 0.41 * roll, 'YXZ')
}

export function feedDart(out: Vector3, t: number) {
  const up = smooth(t, 0.47, 1),
    down = smooth(t, 1, 1.39),
    seat = smooth(t, 1.39, 1.66)
  return out.set(-0.34 * (1 - up), -0.33 + 0.51 * up - 0.089 * down, -0.044 - 0.059 * seat)
}

export function supportDart(out: Vector3, clip: string, t: number, last: boolean) {
  const reach = clip === 'fire' && !last ? smooth(t, 0.16, 0.47) - smooth(t, 1.56, 2) : 0
  feedDart(out, t)
  out.x = MathUtils.lerp(-0.056, out.x - 0.086, reach)
  out.y = MathUtils.lerp(-0.057, out.y - 0.045, reach)
  out.z = MathUtils.lerp(-0.38, out.z - 0.018, reach)
  return reach
}
