import {
  define,
  animal,
  loft,
  eyes,
  hide,
  sides,
  cream,
  gold,
  ink,
  paper,
  red,
  tile,
  plain,
  taller,
  type Cut,
  type V,
} from '../kit.ts'

const plum = '#663569',
  wine = '#913554'

// Alternating sides, wide pentagonal fans at the hips, leaf tips at both ends.
function plate(m: Cut, z: number, y: number, size: number, side: number, broken = false) {
  const edge: V[] = [
    [0, 0, -0.16],
    [0, 0.6, -0.43],
    [0, 0.86, -0.24],
    [0, 1.1, 0.12],
    [0, 0.61, 0.37],
    [0, 0, 0.17],
  ]
  if (m.night) {
    // Leave sky between the five broadest leaf tips.
    edge[1] = [0, .48, -.31]
    edge[2] = [0, .87, -.15]
    edge[3] = [0, 1.16, .062]
    edge[4] = [0, .47, .26]
  }
  if (broken && m.night) edge[3] = [0, 0.62, 0.045]
  m.at(
    [side * (m.night ? .24 : .176), y, z],
    0,
    () => {
      for (const s of sides) {
        const root: V = [s * 0.138, 0.19, 0],
          mid: V = [s * 0.103, 0.67, 0]
        for (const i of [0, 4, 5]) m.tri(i === 5 ? wine : plum, root, edge[i]!, edge[(i + 1) % 6]!)
        const surface = m.surface
        if (m.night) m.surface = tile.display
        for (const i of [1, 2, 3]) m.tri(i === 2 ? gold : red, mid, edge[i]!, edge[i + 1]!)
        m.surface = surface
        for (const i of [1, 4]) m.tri(i === 1 ? wine : red, root, mid, edge[i]!)
      }
    },
    size,
    -side * (m.night ? .56 : .23),
    -0.17,
  )
}

export default define('animal.stegosaurus', (press) => {
  const violet = press.night ? '#ab5fa4' : '#ac44b7',
    rose = press.night ? '#ff8c88' : '#ff6972'
  const trunk = hide(press),
    tail = hide(press),
    neck = hide(press),
    head = hide(press)
  if (press.night) trunk.surface = tile.flank
  loft(
    trunk,
    [
      [-1.63, -0.04, 0.53, 0.45],
      [-1.25, 0.02, 0.83, 0.79],
      [-0.81, 0.1, 0.945, 0.99],
      [-0.35, 0.08, 1, 1.08],
      [0.03, 0, 1, 1.06],
      [0.57, -0.08, 0.92, 0.94],
      [0.92, -0.16, 0.81, 0.78],
      [1.47, -0.29, 0.62, 0.59],
      [1.98, -0.42, 0.42, 0.42],
    ],
    (j, i) =>
      i === 4 || i === 5
        ? cream
        : i === 0 || i === 9
          ? rose
          : i === 3 || i === 6
            ? plain(press, 'all', plum, violet)
            : j % 2 && (i === 1 || i === 8)
              ? plain(press, 'all', gold, violet)
              : violet,
    10,
  )
  trunk.surface = tile.hide
  const plates = [
    [-1.39, 0.36, 0.85],
    [-0.98, 0.67, 1.08],
    [-0.46, 0.81, 1.25],
    [0.07, 0.73, 1.225],
    [0.59, 0.49, 1.05],
    [1.01, 0.22, 0.9],
    [1.42, 0, 0.69],
    [1.78, -0.19, 0.5],
  ] as const
  const great = 1 + 0.24 * taller(press.traits, 'plates')
  plates.forEach(([z, y, size], i) => plate(trunk, z, y, size * great, i % 2 ? 1 : -1, i === 3))
  trunk.endShadow()
  trunk.surface = press.night ? tile.enamel : tile.hide
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const t = i * 0.39 - 1
      trunk.lathe(
        gold,
        [
          [0.04 - 0.16 * t, 0.13, 0.144, s * (0.91 - 0.18 * t * t), t],
          [0.22 - 0.16 * t, 0.065, 0.072, s * (0.98 - 0.16 * t * t), t - 0.068],
        ],
        5,
      )
    }
  loft(
    tail,
    [
      [-2.81, -0.73, 0.055, 0.062],
      [-2.3, -0.67, 0.16, 0.19],
      [-1.82, -0.59, 0.19, 0.23],
      [-1.44, -0.5, 0.25, 0.28],
      [-0.91, -0.36, 0.34, 0.37],
      [-0.54, -0.19, 0.46, 0.49],
      [0.22, 0.02, 0.74, 0.73],
    ],
    (j, i) => (i === 3 || i === 4 ? cream : j % 2 ? violet : plain(press, 'tail', plum, violet)),
    8,
  )
  tail.surface = tile.hide
  for (let i = 0; i < 4; i++)
    plate(tail, -0.52 - i * 0.315, 0.03 - i * 0.183, (0.68 - i * 0.12) * great, i % 2 ? -1 : 1)
  tail.surface = tile.tooth
  for (const s of sides)
    for (let i = 0; i < 2; i++) {
      const z = -1.77 - 0.54 * i,
        y = -0.62 - i * 0.054
      tail.lathe(
        (_, j) => (j ? paper : cream),
        [
          [y, 0.16, 0.18, 0.09 * s, z],
          [y + 0.173, 0.146, 0.155, 0.42 * s, z - 0.117],
          [y + 0.43, 0.016, 0.017, (1.024 - 0.17 * i) * s, z - 0.46],
        ],
        6,
      )
    }
  if (press.night) {
    // A pennant ripped down from the lower wire, still snagged round a spike.
    tail.surface = tile.enamel
    tail.beam(ink, [0.42, -0.43, -1.88], [0.31, -0.58, -2.4], 0.048)
    tail.tri(red, [0.42, -0.43, -1.88], [0.31, -0.58, -2.4], [0.59, -1.063, -2.31])
    tail.tri(cream, [0.42, -0.43, -1.88], [0.59, -1.063, -2.31], [0.45, -0.92, -2.1])
  }
  loft(
    neck,
    [
      [-0.16, 0, 0.54, 0.53],
      [0.41, -0.12, 0.426, 0.44],
      [0.97, -0.27, 0.316, 0.32],
      [1.43, -0.26, 0.3, 0.28],
    ],
    (j, i) => (i === 3 || i === 4 ? cream : i === 0 || i === 7 ? plain(press, 'all', gold, rose) : j === 1 ? plain(press, 'all', plum, violet) : violet),
    8,
  )
  plate(neck, 0.45, 0.11, 0.37, -1)
  plate(neck, 0.8, -0.061, 0.29, 1)
  loft(
    head,
    [
      [-0.25, 0, 0.26, 0.23],
      [0.1, 0, 0.4, 0.415],
      [0.37, -0.019, 0.365, 0.357],
      [0.77, -0.084, 0.253, 0.205],
      [0.98, -0.13, 0.19, 0.128],
    ],
    (j, i) => (i === 3 || i === 4 ? cream : j === 3 ? plain(press, 'all', plum, violet) : i === 0 || i === 7 ? plain(press, 'all', gold, rose) : violet),
    8,
  )
  for (const s of sides) {
    head.beam(ink, [s * 0.25, -0.13, 0.78], [s * 0.18, -0.16, 0.98], 0.038)
    head.beam(plum, [s * 0.38, 0.142, 0.16], [s * 0.31, 0.13, 0.41], 0.081)
  }
  eyes(head, [0.366, 0.048, 0.27], 0.103)
  return animal(press, {
    kind: 'stegosaurus',
    stun: 'animal.stegosaurus',
    trunk,
    neck,
    head,
    tail,
    height: 1.97,
    withers: [0, -0.36, 1.65],
    rump: [0, 0, -1.24],
    poll: [0, -0.25, 1.35],
    eyes: .27,
    rear: { x: 0.681, y: 1.97, z: -0.76, width: 0.429 },
    front: { x: 0.59, y: 1.48, z: 1.18, width: 0.326 },
    skin: violet,
    sock: plum,
    periods: [1.47, 0.94, 3.5],
    swing: true,
    warn: 3.2,
    pose({ clip, phase, hit, wave, pulse, alert, run, eat, fall, dazed, stance, trunk, neck, head, tail }) {
      if (clip === 'warn') {
        // Present the row of plates, hook the spikes up clear of the
        // back and look round the near shoulder. Keep root +Z at the eye.
        stance.rotation.y = 1.18
        trunk.rotation.set(0.08, 0, 0)
        neck.rotation.set(-0.26, -0.83, 0)
        head.rotation.set(0.16, -0.51, 0.04)
        tail.rotation.set(0.96 + (press.night ? 0.19 : 0.043) * wave, 0.45, -0.31)
        return
      }
      if (press.night && clip === 'attack') {
        // A full windmill of spikes over the near shoulder before the
        // lateral sweep. Face remains turned back to the target.
        stance.rotation.y = hit * 1.56
        trunk.rotation.y = 0.38 * Math.sin(hit * Math.PI)
        neck.rotation.set(-0.22, -0.84 * hit, 0)
        head.rotation.set(0.14, -0.67 * hit, 0)
        tail.rotation.set(1.54 * Math.sin(hit * Math.PI), 1.56 * hit * hit, -1.1 * Math.sin(hit * Math.PI))
        return
      }
      const brace = clip === 'attack' ? Math.sin(hit * Math.PI) : 0
      // Return to the native stance at the end of each idle breath.
      const display = press.night ? 0 : clip === 'idle' ? 0.5 - 0.5 * Math.cos(phase) : Number(clip === 'walk')
      stance.rotation.y = hit * 1.56
      trunk.rotation.y += 0.22 * brace
      trunk.rotation.x += 0.071 * eat + 0.074 * brace
      trunk.position.y -= 0.13 * brace
      neck.rotation.set(
        0.046 + 0.094 * wave - 0.39 * alert + 0.145 * eat + 0.078 * dazed - 0.17 * Number(run) - 0.23 * brace,
        0.23 * wave * (1 - alert) - 0.32 * hit + 0.29 * display,
        0,
      )
      head.rotation.set(
        0.042 * pulse + 0.24 * alert + 0.21 * eat + 0.24 * fall + 0.086 * Math.cos(4 * phase) * eat,
        0.23 * wave - 0.27 * hit,
        0.11 * wave + dazed * 0.24,
      )
      tail.rotation.set(
        0.044 * pulse + 0.19 * alert + 0.127 * hit + 0.17 * brace + 0.085 * Number(run),
        0.285 * wave + 1.56 * hit * hit - 0.3 * brace + 0.38 * display,
        0.12 * wave - 0.31 * hit,
      )
    },
  })
})
