import { cabinDoor, flightLights } from '../flight.ts'
import { define, Cut, PI, ink, sea, glass, blue, paper, gold, red, tile, instance, type V, badge } from '../kit.ts'
import { Group, type Object3D, Vector3 } from 'three'

const steel = '#789293',
  slate = '#495f65'
function cabin(m: Cut) {
  // Cross sections follow the swept windscreen and drop under the nose.
  const profile = [
    [-5.91, 2.51, 0.12, 0.14],
    [-4.14, 2.32, 0.23, 0.24],
    [-2.33, 2.06, 0.42, 0.42],
    [-1.52, 1.86, 0.85, 0.96],
    [-0.68, 1.75, 1.17, 1.18],
    [0.76, 1.74, 1.26, 1.22],
    [1.69, 1.73, 1.23, 1.21],
    [2.66, 1.63, 1.07, 1.05],
    [3.34, 1.4, 0.76, 0.76],
    [3.63, 1.31, 0.38, 0.43],
    [3.69, 1.32, 0.05, 0.13],
  ] as const
  function p(i: number, j: number, pad = 0): V {
    const [z, y, w, h] = profile[i]!,
      a = (j * PI) / 8
    return [Math.sin(a) * (w + pad), y + Math.cos(a) * (h + pad), z]
  }
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < 16; j++) {
      const a = Math.min(j, 15 - j)
      let col = a < 2 ? red : a < 4 ? paper : a === 4 ? gold : sea
      if (i === 1) col = red
      if (i >= 4 && i < 9 && a < 4 && (i >= 6 || a > 0)) col = [blue, glass, sea, ink][a]!
      if (m.night) {
        if ((i === 4 || i === 5) && j >= 10 && j < 14) continue
        // Cabin windows above a continuous pale rescue stripe.
        const window = (i === 4 || i === 5) && a >= 2 && a < 4
        m.surface = window ? tile.lens : tile.aircraft
        const windshield = i >= 6 && i < 9 && a >= 1 && a <= 3
        col = window ? '#587373' : windshield ? (a===2 ? '#68949e' : '#355768') :
          a < 1 ? '#acbdaf' : a < 4 ? '#24444a' : a === 4 ? paper : '#427079'
      }
      m.quad(col, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1))
    }
  }
  m.surface = m.night ? tile.aircraft : tile.enamel
  for (let i = 0; i < 4; i++) m.beam(m.night ? steel : paper, p(i, 0, 0.018), p(i + 1, 0, 0.018), 0.065)
  if (m.night) cabinDoor(m)
  for (const i of m.night ? [6, 8] : [4, 5, 6, 8])
    for (let j = -4; j < 4; j++)
      m.beam(m.night ? '#829ca4' : paper, p(i, j, 0.016), p(i, j + 1, 0.016), 0.049)
  for (let i = 6; i < 9; i++) m.beam(m.night ? '#829ca4' : paper, p(i, 0, 0.013), p(i + 1, 0, 0.013), 0.067)
  for (const s of [-1, 1]) {
    m.surface = m.night ? tile.aircraft : tile.enamel
    if (!m.night || s > 0) m.at([s * 1.256, 1.73, 0.16], (s * PI) / 2, () => {
      m.box(m.night ? ink : gold, 0, -0.031, 0, 1.52, 0.169, 0.074)
      m.box(m.night ? sea : paper, 0.49, -0.14, 0, 0.33, 0.068, 0.14)
      if (!m.night) m.label(badge, 0, -0.36, 0.071, 0.86, 0.81)
    })
    for (const z of [-1.04, 1.88]) {
      m.beam(ink, [s * 0.71, 0.92, z], [s * 1.39, 0.12, z + 0.16], 0.13)
      m.beam(sea, [s * 0.21, 0.61, z], [s * 1.39, 0.12, z + 0.16], 0.092)
    }
    m.box(m.night ? steel : ink, s * 1.39, 0.078, 0.37, 0.148, 0.156, 4.51)
    m.beam(m.night ? steel : ink, [s * 1.39, 0.08, 2.59], [s * 1.39, 0.34, 2.97], 0.146)
    m.surface = m.night ? tile.aircraft : tile.enamel
    m.at([s * 0.49, 2.86, -0.38], 0, () => {
      m.at(
        [0, 0, 0],
        0,
        () => {
          m.lathe(
            (i, j) => (m.night ? (i === 3 || i === 4 ? steel : ink) : [ink, red, paper, red, sea][j]!),
            [
              [-1.59, 0.23, 0.22],
              [-1.24, 0.29, 0.26],
              [-0.61, 0.47, 0.5],
              [0.45, 0.47, 0.53],
              [1.27, 0.37, 0.31],
              [1.32, 0.27, 0.25],
            ],
            8,
          )
        },
        1,
        0,
        PI / 2,
      )
    })
  }
  m.surface = m.night ? tile.aircraft : tile.enamel
  m.post(ink, 0, 3.48, 0.64, 0.14, 0.76)
  m.post(m.night ? sea : gold, 0, 3.56, 0.64, 0.37, 0.16)
  m.box(m.night ? sea : paper, 0, 2.39, -4.29, 2.82, 0.13, 0.62)
  m.at([0, 0, 0], PI / 2, () => {
    for (const s of [-1, 1]) {
      const z = s * 0.081
      m.quad(m.night ? ink : red, [5.08, 2.36, z], [6.22, 2.36, z], [6.43, 3.72, z], [5.95, 3.72, z])
      m.quad(
        m.night ? sea : gold,
        [5.51, 3.02, z * 1.1],
        [6.33, 3.02, z * 1.1],
        [6.38, 3.26, z * 1.1],
        [5.69, 3.26, z * 1.1],
      )
    }
    m.box(ink, 5.79, 2.51, 0, 0.38, 0.31, 0.61)
    m.surface = m.night ? tile.aircraft : tile.stop
    m.box(m.night ? steel : red, 6.18, 3.79, 0, 0.28, 0.16, 0.19)
    m.surface = tile.enamel
  })
  m.shadowShape((a) => {
    a.post(ink, 0, 1.81, 0.93, 1.24, 2.16, 1.21)
    a.box(ink, 0, 1.74, 0.96, 1.71, 1.83, 4.91)
    a.beam(ink, [0, 2.1, -0.64], [0, 2.54, -6.38], 0.48)
    a.box(ink, 0, 2.41, -4.29, 2.82, 0.12, 0.61)
  })
}

const tailLamp = [0, 3.79, -6.18] as const
function liftHull(hull: Object3D, clip: string | null, t: number) {
  const u = clip === 'takeoff' ? Math.min(1, Math.max(0, (t - 0.55) / 3.45)) : 0
  const lift = u * u * (3 - 2 * u)
  hull.position.y = 4.5 * lift
  hull.rotation.x = 0.073 * lift
  hull.rotation.z = -0.048 * lift
}

export default define('vehicle.helicopter', (press) => {
  const m = new Cut(press)
  cabin(m)
  const rig = press.night ? flightLights(m) : null
  const root = new Group(),
    hull = m.finish()
  root.add(hull)
  const lights = rig?.(hull)
  // A scene can follow the moving tail with a matching red lamp.
  const beacon = new Group()
  beacon.name = 'tail light'
  beacon.position.set(...tailLamp)
  hull.add(beacon)
  const rotor = new Cut(press),
    fan = new Cut(press)
  for (let i = 0; i < 4; i++) {
    rotor.surface = press.night ? tile.aircraft : tile.enamel
    rotor.at([0, 0, 0], (i * PI) / 2, () => {
      rotor.box(press.night ? slate : ink, 0, 0, 2.84, 0.386, 0.074, 5.68)
      rotor.box(press.night ? paper : gold, 0, 0, 5.52, 0.396, 0.08, 0.61)
      if (!press.night) rotor.box(paper, 0, 0, 4.93, 0.398, 0.08, 0.43)
    })
    fan.surface = press.night ? tile.aircraft : tile.enamel
    fan.at(
      [0, 0, 0],
      0,
      () => {
        fan.box(ink, 0, 0.32, 0, 0.082, 0.64, 0.1)
        fan.box(press.night ? steel : gold, 0, 0.61, 0, 0.087, 0.11, 0.115)
      },
      1,
      0,
      (i * PI) / 2,
    )
  }
  rotor.post(press.night ? sea : red, 0, 0.031, 0, 0.29, 0.146, 0.21)
  rotor.shadowShape((a) => {
    a.box(ink, 0, 0, 0, 0.32, 0.08, 11.61)
    a.box(ink, 0, 0, 0, 11.61, 0.08, 0.32)
  })
  const main = rotor.finish(),
    tail = fan.finish(false)
  if (press.night) main.frustumCulled = tail.frustumCulled = false
  main.position.set(0, 3.89, 0.64)
  tail.position.set(0.33, 2.51, -5.79)
  hull.add(main, tail)
  function pose(clip: string, t: number) {
    const fly = clip === 'takeoff'
    lights?.(clip,t)
    const far = press.night && clip === 'heliFar'
    main.visible = tail.visible = !far
    liftHull(hull, clip, t)
    if (clip.startsWith('heli')) {
      main.rotation.y = -.19 + Math.PI*2*4.25*t
      tail.rotation.x = .66 + Math.PI*2*12.5*t
      return
    }
    const ramp = Math.min(t, 1.8)
    main.rotation.y = -0.19 + (fly ? 3 * t + 5.44 * ramp * (2 * t - ramp) : 0)
    tail.rotation.x = 0.66 + (fly ? 36 * t : 0)
  }
  pose('idle', 0)
  return instance(root, { idle: 2, takeoff: 4, heliFar: 4, heliNear: 4, heliWait: 4 }, pose)
}, (clip, t) => {
  if (clip === 'heliFar') return []
  if (clip === 'heliWait') return [[-1.25, 1.8, .52, 5]]
  if (clip === 'heliNear') return [[0, .9, 3.12, 6]]
  const hull = new Group()
  liftHull(hull, clip, t)
  const p = hull.localToWorld(new Vector3(...tailLamp))
  return [[p.x, p.y, p.z, -6]]
})
