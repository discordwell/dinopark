import { Cut, arc, gold, green, ink, instance, mint, paper, red, sea, tile, PI, type V } from './ink.ts'
import { dutyPhoto } from './duty.ts'
import { mapFace, stamp } from './effects.ts'

// The striped kerb is cut out in the middle. Leave the paving, foot
// shadows and prints under the animal. All the wedges share one plane.
export function cordon(m: Cut, caught: boolean) {
  const body = caught ? green : red
  const point = (i: number, r: number): V => {
    const [x, z] = arc(i, 48)
    return [x * r, 0, z * r]
  }
  m.surface = tile.lit
  for (let i = 0; i < 48; i++) {
    const sector = (inner: number, outer: number, colour: string) =>
      m.quad(colour, point(i, inner), point(i, outer), point(i + 1, outer), point(i + 1, inner))
    sector(2.36, 2.45, paper)
    // A two-tone pole stripe, sheared in the direction of the chase.
    m.quad(
      i % 6 === 0 ? paper : body,
      point(i + 0.58, 2.45),
      point(i, 2.69),
      point(i + 1, 2.69),
      point(i + 1 + 0.58, 2.45),
    )
    sector(2.69, 2.77, ink)
    if (i % 12 === 2) {
      m.tri(body, point(i, 3), point(i + 1, 2.79), point(i + 2, 3))
      m.tri(ink, point(i, 3), point(i + 1, 2.79), point(i, 2.92))
    }
  }
  return instance(m.finish(false))
}

// Heel, three toes, skids, and a knocked-over enamel warning board.
// Local +Z leads away from the numbered opening.
export function exitTrail(m: Cut) {
  for (let i = 0; i < 4; i++) {
    m.at([i % 2 ? 0.46 : -0.41, 0.012, -2.36 + i * 1.35], i % 2 ? 0.19 : -0.13, () => {
      for (const x of [-1, 0, 1]) {
        m.tri(
          '#8c422c',
          [x * 0.16 - 0.17, 0, -0.08],
          [x * 0.16 + 0.17, 0, -0.08],
          [x * 0.42, 0, x === 0 ? 0.69 : 0.42],
        )
        m.tri('#d2874b', [x * 0.16 - 0.11, 0, -0.1], [x * 0.16 + 0.04, 0, -0.1], [x * 0.11, 0, -0.51])
      }
      m.disc('#8c422c', 0, 0.007, -0.08, 0.32, 0.21, 7)
    })
  }
  m.at([-1.64, 0, 0.31], -0.61, () => {
    m.box(ink, 0, 0.064, 0, 0.117, 0.128, 2.72)
    m.box(sea, 0, 0.25, -1.29, 1.11, 0.5, 0.22)
    m.box(gold, 0, 0.25, -1.15, 0.87, 0.24, 0.07)
    m.at(
      [0, 0.26, 1.02],
      0,
      () => {
        m.box(ink, 0, 0, 0, 1.39, 1.38, 0.16)
        m.panel(paper, 0, 0, 0.086, 1.23, 1.23)
        m.panel(red, 0, 0, 0.105, 1.09, 1.09)
        m.panel(paper, 0, 0.14, 0.13, 0.24, 0.57)
        m.panel(paper, 0, -0.33, 0.13, 0.24, 0.21)
      },
      1,
      0,
      -1.4,
    )
  })
  return instance(m.finish(false))
}

// The badge rises separately, beside the event. Keep its centre off
// the animal. The original shield remains variant zero.
export function outcome(m: Cut, variant: number) {
  const circle = Array.from({ length: 24 }, (_, i) => arc(i, 24))
  const colour = variant === 1 ? green : variant === 2 ? red : ink
  m.surface = tile.lit
  stamp(m, circle, ink, 1.5, 0)
  stamp(m, circle, paper, 1.39, 0.035)
  stamp(m, circle, colour, 1.21, 0.07)
  if (variant === 1) {
    m.at(
      [-0.084, -0.036, 0.1],
      0,
      () => {
        m.panel(paper, -0.42, -0.27, 0, 0.46, 0.81)
        m.panel(paper, 0.19, -0.45, 0, 1.56, 0.46)
      },
      1,
      PI / 4,
    )
  } else {
    m.at(
      [0, 0, 0.1],
      0,
      () => {
        m.panel(paper, 0, 0, 0, 1.89, 0.56)
        m.panel(paper, 0, 0, 0, 0.56, 1.89)
      },
      1,
      variant === 2 ? 0 : PI / 4,
    )
  }
  return instance(mapFace(m, 3, 28))
}

// A rack of folding hoops. The straps leave the head and tail clear.
export function carry(m: Cut) {
  for (const s of [-1, 1]) {
    m.box(ink, s * 1.11, 0.13, 0, 0.18, 0.112, 5.64)
    for (const z of [-1.71, 1.71]) m.box(ink, s * 1.16, 0.16, z, 0.27, 0.32, 0.61)
    m.box(gold, s * 1.11, 0.236, 0, 0.16, 0.07, 5.58)
    for (const z of [-1.89, 1.89]) m.box(sea, s * 1.11, 0.31, z, 0.18, 0.52, 0.24)
  }
  for (const z of [-1.89, 1.89]) {
    m.box(sea, 0, 0.56, z, 2.42, 0.118, 0.22)
    m.box(paper, 0, 0.627, z, 2.29, 0.035, 0.158)
  }
  m.box(mint, 0, 0.15, 0, 2.19, 0.091, 5.4)
  for (const z of [-2.56, 2.56]) {
    m.box(sea, 0, 0.31, z, 2.18, 0.29, 0.1)
    for (const s of [-1, 1]) m.box(gold, s * 0.83, 0.47, z, 0.39, 0.05, 0.15)
  }
  return instance(m.finish(false))
}

// A travelling pair of chevrons. Gold inside the seat's purple edge.
export function relayArrow(m: Cut) {
  m.surface = tile.lit
  for (const z of [-0.58, 0.58])
    for (const s of [-1, 1]) {
      m.quad('#6731ad', [0, 0, z + 0.82], [s * 1.46, 0, z - 0.1], [s * 1.46, 0, z - 0.8], [0, 0, z + 0.12])
      m.quad(
        gold,
        [0, 0.018, z + 0.55],
        [s * 1.26, 0.018, z - 0.22],
        [s * 1.26, 0.018, z - 0.51],
        [0, 0.018, z + 0.26],
      )
    }
  return instance(m.finish(false))
}

// The very same bust as the dispatch button. A medical flash replaces
// the small shield on the portrait when its owner leaves the rota.
export function rosterPin(m: Cut, id: number, injured: boolean) {
  const circle = Array.from({ length: 20 }, (_, i) => arc(i, 20))
  m.surface = tile.lit
  stamp(m, circle, ink, 1.5, 0)
  stamp(m, circle, injured ? red : paper, 1.42, 0.034)
  m.label(dutyPhoto(id, 'builder'), 0, 0, 0.082, 2.55, 2.55)
  m.at([0.89, -0.87, 0.12], 0, () => {
    stamp(m, circle, paper, 0.59, 0.014)
    stamp(m, circle, injured ? red : '#217be1', 0.51, 0.046)
    if (injured) {
      m.panel(paper, 0, 0, 0.082, 0.75, 0.26)
      m.panel(paper, 0, 0, 0.084, 0.26, 0.75)
    } else {
      stamp(
        m,
        Array.from({ length: 10 }, (_, i) => {
          const [x, y] = arc(i, 10)
          return [x * (i % 2 ? 0.45 : 1), y * (i % 2 ? 0.45 : 1)]
        }),
        gold,
        0.46,
        0.082,
      )
    }
  })
  return instance(mapFace(m, 3, 29))
}

export function stretcher(m: Cut) {
  // Low wheeled transfer cot, head at -Z.
  for (const x of [-0.77, 0.77]) {
    for (const z of [-1.24, 1.24]) m.box(ink, x, 0.18, z, 0.24, 0.36, 0.4)
    m.box(gold, x, 0.39, 0, 0.14, 0.14, 4.96)
    m.box(ink, x, 0.53, 0, 0.14, 0.19, 3.98)
  }
  m.box(red, 0, 0.41, 0, 1.58, 0.23, 3.93)
  m.box(paper, 0, 0.62, 0, 1.44, 0.2, 3.6)
  m.box(red, 0, 0.74, 1.05, 0.26, 0.04, 0.99)
  m.box(red, 0, 0.74, 1.05, 0.96, 0.04, 0.26)
  return instance(m.finish(false))
}
