import { MathUtils, type Object3D } from 'three'
import { fpLengths } from '../../firstperson/pose.ts'
import { Cut, PI, tile, type V } from './ink.ts'

const { idle, walk, run, aim, fire } = fpLengths
export const issue = { empty: 1, lower: 0.3, takePistol: 1.5, takeMap: 1.5 }
export const pistolLengths = { idle, walk, run, aim, fire, ...issue }
const ease = MathUtils.smoothstep
const black = '#101a20',
  blue = '#344852',
  flat = '#637c84',
  bright = '#b2c2b6'

// The body and travelling top share the grip origin. Two rails leave a real
// opening in the top, over the pale chamber and the dark empty well behind it.
export function pistolBody(m: Cut) {
  m.surface = tile.leaflet
  m.box(black, 0, 0.038, -0.073, 0.053, 0.04, 0.227)
  m.box(blue, 0, 0.032, -0.125, 0.048, 0.03, 0.127)
  m.at(
    [0, -0.039, 0.001],
    0,
    () => {
      m.box(black, 0, 0, 0, 0.047, 0.132, 0.067)
      m.box(blue, 0, -0.066, 0, 0.056, 0.016, 0.077)
      for (let j = 0; j < 5; j++) m.box(flat, 0, -0.05 + 0.018 * j, 0, 0.05, 0.004, 0.049)
    },
    1,
    0,
    -0.21,
  )
  m.beam(blue, [0, 0.03, -0.102], [0, -0.022, -0.092], 0.012)
  m.box(blue, 0, -0.022, -0.062, 0.014, 0.01, 0.068)
  m.beam(black, [0, 0.025, -0.047], [0, -0.008, -0.062], 0.01)
  m.at(
    [0, 0.071, -0.153],
    0,
    () => {
      m.lathe(
        (i) => [bright, flat, blue, black, black, blue, flat, bright][i]!,
        [
          [-0.069, 0.016, 0.016],
          [0.067, 0.016, 0.016],
        ],
        8,
      )
    },
    1,
    0,
    PI / 2,
  )
  m.box(bright, 0, 0.073, -0.073, 0.029, 0.036, 0.053)
  m.box(black, 0, 0.059, -0.008, 0.032, 0.004, 0.073)
  m.surface = tile.lens
  m.box('#708987', 0, 0.062, -0.005, 0.026, 0.004, 0.047)
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    m.box(bright, s * 0.024, 0.047, -0.074, 0.005, 0.006, 0.185)
    m.box(flat, s * 0.028, 0.038, -0.029, 0.007, 0.012, 0.039)
    m.box(black, s * 0.029, 0.039, -0.026, 0.008, 0.004, 0.023)
  }
}

export function pistolSlide(m: Cut) {
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    // Chamfer catches a continuous line from front sight to rear notch.
    m.box(blue, s * 0.022, 0.069, -0.154, 0.012, 0.034, 0.106)
    m.box(blue, s * 0.022, 0.069, 0.004, 0.012, 0.034, 0.094)
    m.box(black, s * 0.022, 0.057, -0.072, 0.012, 0.009, 0.058)
    m.beam(bright, [s * 0.024, 0.087, -0.207], [s * 0.024, 0.087, 0.051], 0.009, 0.006)
    m.box(flat, s * 0.017, 0.089, -0.154, 0.009, 0.008, 0.106)
    m.box(flat, s * 0.017, 0.089, 0.004, 0.009, 0.008, 0.094)
    for (let i = 0; i < 5; i++)
      m.at([s * 0.028, 0.072, -0.015 + i * 0.012], 0, () => m.box(black, 0, 0, 0, 0.003, 0.032, 0.006), 1, 0, -0.21)
    m.box(black, s * 0.017, 0.099, 0.025, 0.019, 0.022, 0.024)
    m.surface = tile.lens
    m.panel('#d7e3c3', s * 0.017, 0.102, 0.0375, 0.008, 0.008)
    m.surface = tile.leaflet
  }
  m.box(flat, 0, 0.09, -0.154, 0.034, 0.006, 0.106)
  m.box(blue, 0, 0.077, 0.004, 0.031, 0.032, 0.094)
  m.box(black, 0, 0.072, 0.052, 0.041, 0.038, 0.006)
  m.panel(flat, 0, 0.072, 0.0555, 0.029, 0.027)
  m.panel(black, 0, 0.071, 0.056, 0.016, 0.017)
  m.box(black, 0, 0.1, -0.192, 0.012, 0.017, 0.016)
  m.surface = tile.lens
  m.panel('#ffc354', 0, 0.102, -0.183, 0.009, 0.011)
}

export function pistolFlash(m: Cut) {
  m.surface = tile.lens
  for (let i = 0; i < 12; i++) {
    const p = (j: number, k: number): V => {
      const a = (j * PI) / 6 + 0.12,
        r = k * (j % 2 ? 0.026 : j % 4 ? 0.066 : 0.102)
      return [Math.sin(a) * r, Math.cos(a) * r, 0]
    }
    m.tri('#ffb035', [0, 0, 0], p(i, 1), p(i + 1, 1))
    m.at([0, 0, -0.003], 0, () => m.tri('#ffffed', [0, 0, 0.016], p(i, 0.72), p(i + 1, 0.72)))
  }
}

export const pistolGrip = 0.5
export const paperGrip = 0.6
export const holsterAt = 0.23
// Seconds on the two consecutive eye clips. The root of each item stays
// fixed. Walk to the crouch first. The eye rises only after the grip clears.
export function checkpointEye(clip: 'takePistol' | 'takeMap', t: number): V {
  const stand = clip === 'takeMap' ? 1 : ease(t, 0.76, 1.43)
  // Rock back as the gun comes out so its front sight clears the lip.
  const back = clip === 'takePistol' ? ease(t, pistolGrip, 0.85) - ease(t, 1.15, 1.5) : 0
  return [0.26 - 0.6 * stand, 0.845 + 0.805 * stand, 1.38 + 0.07 * stand + 0.21 * back]
}

export function wield(gun: Object3D, clip: string, t: number) {
  const moving = clip === 'walk' || clip === 'run'
  const phase = (2 * PI * t) / (moving ? pistolLengths[clip] : idle)
  const swing = Math.sin(phase) * (moving ? (clip === 'run' ? 0.027 : 0.014) : 0.003)
  const rest = () => {
    gun.position.set(0.207 + swing, -0.155 + swing * Math.cos(phase), -0.414 - 0.4 * swing)
    gun.rotation.set(-0.09 + swing, 0.57 + swing, 0.12, 'YXZ')
  }
  rest()
  if (clip === 'aim' || clip === 'fire') {
    const kick = clip === 'fire' ? 1 - ease(t, 0.032, 0.32) : 0
    gun.position.set(0.081 + 0.034 * kick, -0.137 + 0.016 * kick, -0.44 + 0.026 * kick)
    gun.rotation.set(0.113 + 0.15 * kick, 0.33 + 0.05 * kick, 0.065 + 0.18 * kick, 'YXZ')
  } else if (clip === 'empty') {
    gun.position.set(0.188, -0.137, -0.463)
    gun.rotation.set(-0.095, 1.06, 0.71, 'YXZ')
  } else if (clip === 'takePistol') {
    const pull = ease(t, pistolGrip, 0.84),
      examine = ease(t, 0.68, 1.03),
      lower = ease(t, 1.07, issue.takePistol)
    gun.position.set(
      0.078 + 0.1 * pull + 0.029 * lower,
      -0.15 + 0.045 * examine - 0.05 * lower,
      -0.578 + 0.21 * pull - 0.046 * lower,
    )
    gun.rotation.set(
      0.04 * examine - 0.13 * lower,
      1.42 - 0.45 * examine - 0.4 * lower,
      -0.35 * examine + 0.47 * lower,
      'YXZ',
    )
  } else if (clip === 'lower' || clip === 'takeMap') {
    const start = clip === 'takeMap' ? holsterAt : 0
    const drop = ease(t, start, start + issue.lower)
    gun.position.set(0.207 + 0.1 * drop, -0.155 - 0.308 * drop, -0.414)
    gun.rotation.set(-0.09 - 0.48 * drop, 0.57 - 0.24 * drop, 0.12 - 0.45 * drop, 'YXZ')
  }
}
