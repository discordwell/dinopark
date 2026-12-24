import { TOWER_WEARS } from '../../../core/data/corners.ts'
import { corner, dressAt } from './corner/index.ts'
import { blue, Cut, glass, gold, ink, instance, lemon, paper, PI, red, sea, tile, type Press } from './ink.ts'
import { lettering } from './lettering.ts'
import { course } from './architecture.ts'
import { device } from './scene.ts'
import { round } from './signs.ts'
import { planPrint } from './sign-spacing.ts'

export const towerMarks = ['hunter', 'grazer', 'large', 'colossal', 'jurassic', 'cretaceous'] as const
export type TowerMark = (typeof towerMarks)[number]

export function towerVariant(mark: TowerMark, tier: 3 | 5, shared = false) {
  return towerMarks.indexOf(mark) + (tier === 5 ? 6 : 0) + (shared ? 12 : 0)
}

const enamel: Record<TowerMark, string> = {
  hunter: '#ff9864',
  grazer: '#b4e759',
  large: '#83e8eb',
  colossal: '#bca3ff',
  jurassic: '#ffcf47',
  cretaceous: '#ff9fc2',
}

function footprint(m: Cut, colossal: boolean) {
  // A constant yardstick. The second print goes right past the top graduation.
  m.panel(ink, 1.35, 0, 0, 0.25, 2.38)
  for (const y of [-1.06, 0, 1.06]) m.panel(ink, 1.16, y, 0, 0.61, 0.25)
  m.at(
    [-0.56, colossal ? -0.55 : -0.72, 0],
    0,
    () => {
      round(m, ink, 0, 0, 0, 0.7, 0.8)
      for (const s of [-1, 0, 1]) {
        const h = s ? 1.52 : 2.12
        m.quad(ink, [-0.47, 0, 0], [0.47, 0, 0], [s * 0.93 + 0.24, h - 0.54, 0], [s * 0.93 - 0.24, h - 0.54, 0])
        m.tri(ink, [s * 0.93 - 0.24, h - 0.54, 0], [s * 0.93 + 0.24, h - 0.54, 0], [s * 1.25, h, 0])
      }
    },
    colossal ? 1.035 : 0.68,
  )
}

function crown(press: Press, mark: TowerMark, grand: boolean, shared: boolean) {
  const m = new Cut(press)
  m.surface = tile.lit
  m.panel(ink, 0, 0.5, 0, 0.47, 1)
  const supports = m.vertexCount
  const color = enamel[mark]
  const y = 2.55
  if (grand) {
    // Folded ribbons flank the five gold points above the die.
    for (const s of [-1, 1]) {
      m.quad(ink, [s, 3.21, 0.02], [s * 4.34, 3.85, 0.02], [s * 3.67, 2.59, 0.02], [s, 1.47, 0.02])
      m.tri(ink, [s, 1.47, 0.02], [s * 4.34, 1.66, 0.02], [s * 3.67, 2.59, 0.02])
      m.quad(red, [s, 3.04, 0.03], [s * 3.99, 3.57, 0.03], [s * 3.45, 2.57, 0.03], [s, 1.68, 0.03])
      m.tri(red, [s, 1.68, 0.03], [s * 3.92, 1.85, 0.03], [s * 3.45, 2.57, 0.03])
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.93,
        h = 6.29 - Math.abs(i) * 0.29
      m.tri(ink, [i * 0.55 - 1.04, 4.06, 0.04], [i * 0.55 + 1.04, 4.06, 0.04], [x, h + 0.24, 0.04])
      m.tri(gold, [i * 0.55 - 0.78, 4.12, 0.05], [i * 0.55 + 0.78, 4.12, 0.05], [x, h, 0.05])
      round(m, ink, x, h, 0.06, 0.24, 0.24, 8)
      round(m, lemon, x, h, 0.07, 0.13, 0.13, 8)
    }
  }
  round(m, ink, 0, y, 0.08, 2.52, 2.52, 24)
  round(m, grand ? gold : paper, 0, y, 0.1, 2.27, 2.27, 24)
  round(m, color, 0, y, 0.12, 2.02, 2.02, 24)
  m.at(
    [0, y, 0.15],
    0,
    () => {
      if (mark === 'large' || mark === 'colossal') footprint(m, mark === 'colossal')
      else device(m, mark === 'hunter' ? 'hunters' : mark === 'grazer' ? 'gentle' : mark, color)
    },
    mark === 'large' || mark === 'colossal' ? 1 : 1.19,
  )
  if (shared) {
    // Put the change in earnings on its own teal tab. A round coin
    // loses the clock-like sector and gets a short falling arrow instead.
    m.at(
      [2.51, 0.76, 0.25],
      0,
      () => {
        m.panel(ink, 0, 0, 0, 3.71, 2.35)
        m.panel(sea, 0, 0, 0.01, 3.37, 2)
        round(m, gold, -0.6, 0, 0.02, 0.89)
        round(m, lemon, -0.6, 0, 0.04, 0.73)
        lettering(m, '$', -0.6, 0, 0.06, 1.13, 1.22, ink)
        m.panel(paper, 0.93, 0.35, 0.04, 0.46, 0.88)
        m.tri(paper, [0.25, 0.02, 0.04], [1.58, 0.02, 0.04], [0.93, -0.79, 0.04])
      },
      0.89,
    )
  }
  const mesh = m.finish(false)
  planPrint(mesh, grand ? 4.34 : shared ? 4.17 : 2.52, supports, false, false, {
    top: grand ? 6.54 : 5.07,
    bottom: shared ? -0.29 : 0,
    gauge: 0.019,
    max: 4.65,
  })
  return mesh
}

function gallery(m: Cut, y: number, color: string) {
  course(m, ink, y - 0.52, 0.42, 15.32, 4.56, 0.89)
  course(m, paper, y - 0.19, 0.19, 15.86, 4.78, 0.96)
  course(m, glass, y, 0.94, 15, 4.3, 0.81)
  course(m, '#d48b44', y + 0.94, 0.02, 15, 4.3, 0.81)
  // The rail only runs along the perimeter. An open view through the centre.
  for (const s of [-1, 1]) {
    m.box(gold, 0, y + 1.02, s * 2.16, 13.38, 0.16, 0.19)
    m.box(gold, s * 7.51, y + 1.02, 0, 0.19, 0.16, 2.75)
    for (const d of [-1, 1]) m.beam(gold, [s * 6.66, y + 1.02, d * 2.16], [s * 7.51, y + 1.02, d * 1.34], 0.17)
  }
  for (const s of [-1, 1]) {
    for (const x of [-6.46, -4.25, -2.04, 0, 2.04, 4.25, 6.46]) {
      m.panel(paper, x, y + 0.48, s * 2.18, 0.1, 0.96)
      if (x) {
        const a = x > 0 ? x - 0.55 : x + 1.59
        m.quad(
          blue,
          [a - 0.5, y + 0.88, s * 2.16],
          [a, y + 0.88, s * 2.16],
          [a - 0.48, y + 0.1, s * 2.16],
          [a - 0.98, y + 0.1, s * 2.16],
        )
      }
    }
    for (const z of [-1.38, 1.38]) {
      m.box(sea, s * 6.77, y + 1.35, z, 0.21, 2.7, 0.21)
      m.box(gold, s * 6.77, y + 2.14, z, 0.33, 0.26, 0.33)
    }
    // Matching binoculars, just above the rail.
    m.post(ink, s * 5.98, y + 1.19, 1.63, 0.11, 0.55, 0.11, 6)
    m.at(
      [s * 5.98, y + 1.55, 1.63],
      s * 0.21,
      () => {
        m.box(color, 0, 0, 0, 0.84, 0.38, 0.61)
        for (const x of [-0.23, 0.23]) {
          m.post(ink, x, 0.13, 0, 0.14, 1.03, 0.22, 8)
          m.post(blue, x, 0.66, 0, 0.16, 0.07, 0.16, 8)
        }
      },
      1,
      0,
      PI / 2,
    )
  }
}

export function tower(press: Press, variant: number) {
  const n = Math.abs(variant) % TOWER_WEARS, worn = dressAt(Math.floor(variant / TOWER_WEARS))
  const mark = towerMarks[n % 6]!,
    grand = n % 12 >= 6
  const m = new Cut(press)
  const color = enamel[mark],
    y = grand ? 7.42 : 4.56
  // The twin wings hang off a glazed lift. A diagonal brace on each
  // side leaves the middle of the arcade free for the walk.
  for (const s of [-1, 1]) {
    const x = s * 3.92
    m.at([x, 0, 0], 0, () => {
      course(m, sea, 0, 0.53, 3.06, 3.75, 0.49)
      course(m, glass, 0.53, y + 1.91, 2.63, 3.35, 0.42)
      for (const d of [-1, 1]) {
        m.panel(ink, 0, 1.46, d * 1.68, 1.46, 2.45)
        m.panel(gold, 0, 2.71, d * 1.71, 1.57, 0.16)
        m.panel(sea, 0, 1.35, d * 1.71, 1.26, 1.97)
        m.panel(ink, 0, 1.35, d * 1.74, 0.08, 1.99)
        m.panel(gold, 0, 3.17, d * 1.71, 0.82, 0.63)
        m.tri(ink, [-0.33, 3.02, d * 1.74], [0.33, 3.02, d * 1.74], [0, 3.39, d * 1.74])
        for (const base of grand ? [4.56, y] : [y]) {
          m.panel(ink, 0, base + 1.63, d * 1.7, 1.33, 1.21)
          m.panel(color, 0, base + 2.32, d * 1.7, 1.39, 0.16)
          m.panel(blue, 0, base + 1.6, d * 1.72, 0.13, 1.25)
        }
        for (const side of [-1, 1]) {
          m.box(paper, side * 1.04, (y + 2.5) / 2, d * 1.53, 0.33, y + 2.5, 0.32)
          m.beam(sea, [side * 1.1, 1.01, d * 1.52], [side * 3.04, 4.26, d * 1.52], 0.36)
        }
      }
    })
    m.box(color, s * 5.28, 2.21, 0, 0.18, 3.12, 1.44)
    m.tri(sea, [s * 7.81, y + 2.79, -2.38], [s * 7.81, y + 3.42, 0], [s * 7.81, y + 2.79, 2.38])
  }
  if (grand) gallery(m, 4.56, color)
  gallery(m, y, color)
  course(m, sea, y + 2.54, 0.27, 15.78, 4.81, 0.88)
  // R350: his own look over the walk goes over its roof as well; the badge on it stays its mark's.
  if (worn) corner.roof(m, worn, { ridge: y + 3.42, eave: y + 2.8, half: 7.81, deep: 2.41, slot: 0, stripe: 1.42 })
  else for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 1.42,
      paint = i % 2 ? paper : grand ? gold : red
    for (const s of [-1, 1]) {
      m.quad(
        paint,
        [x - 0.71, y + 3.42, 0],
        [x + 0.71, y + 3.42, 0],
        [x + 0.71, y + 2.8, s * 2.38],
        [x - 0.71, y + 2.8, s * 2.38],
      )
      m.panel(paint, x, y + 2.64, s * 2.41, 1.42, 0.36)
      m.tri(paint, [x - 0.71, y + 2.47, s * 2.41], [x + 0.71, y + 2.47, s * 2.41], [x, y + 2.15, s * 2.41])
    }
  }
  m.box(gold, 0, y + 3.4, 0, 15.69, 0.15, 0.17)
  m.shadowShape((a) => {
    for (const s of [-1, 1]) a.box(ink, 3.92 * s, y / 2, 0, 2.81, y, 3.3)
    for (const h of grand ? [4.56, y, y + 2.8] : [y, y + 2.8]) a.box(ink, 0, h, 0, 15.5, 0.45, 4.63)
  })
  const root = m.finish()
  const badge = crown(press, mark, grand, n >= 12)
  badge.position.y = y + 3.4
  root.add(badge)
  return instance(root, { idle: 1 })
}
