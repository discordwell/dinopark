import { arc, blue, Cut, glass, gold, ink, instance, lemon, paper, PI, red, sea, tile, type Press, type V } from './ink.ts'
import { course } from './architecture.ts'
import { device } from './scene.ts'
import { round } from './signs.ts'
import { planPrint } from './sign-spacing.ts'

export const towerMarks = ['hunter', 'grazer', 'large', 'colossal', 'jurassic', 'cretaceous'] as const
export type TowerMark = typeof towerMarks[number]

export function towerVariant(mark: TowerMark, tier: 3 | 5, shared = false) {
  return towerMarks.indexOf(mark) + (tier === 5 ? 6 : 0) + (shared ? 12 : 0)
}

const enamel: Record<TowerMark, string> = {
  hunter: '#ff9864', grazer: '#b4e759', large: '#83e8eb', colossal: '#bca3ff',
  jurassic: '#ffcf47', cretaceous: '#ff9fc2',
}

function footprint(m: Cut, colossal: boolean) {
  // A constant yardstick. The second print goes right past the top graduation.
  m.panel(ink, 1.35, 0, 0, .25, 2.38)
  for (const y of [-1.06, 0, 1.06]) m.panel(ink, 1.16, y, 0, .61, .25)
  m.at([-.56, colossal ? -.55 : -.72, 0], 0, () => {
    round(m, ink, 0, 0, 0, .7, .8)
    for (const s of [-1, 0, 1]) {
      const h = s ? 1.52 : 2.12
      m.quad(ink, [-.47, 0, 0], [.47, 0, 0], [s * .93 + .24, h - .54, 0], [s * .93 - .24, h - .54, 0])
      m.tri(ink, [s * .93 - .24, h - .54, 0], [s * .93 + .24, h - .54, 0], [s * 1.25, h, 0])
    }
  }, colossal ? 1.1 : .7)
}

function crown(press: Press, mark: TowerMark, grand: boolean, shared: boolean) {
  const m = new Cut(press)
  m.surface = tile.lit
  m.panel(ink, 0, .5, 0, .47, 1)
  const supports = m.vertexCount
  const color = enamel[mark]
  const y = 2.55
  if (grand) {
    // Folded ribbons flank the five gold points above the die.
    for (const s of [-1, 1]) {
      m.quad(ink, [s, 3.21, .02], [s * 4.34, 3.85, .02], [s * 3.67, 2.59, .02], [s, 1.47, .02])
      m.tri(ink, [s, 1.47, .02], [s * 4.34, 1.66, .02], [s * 3.67, 2.59, .02])
      m.quad(red, [s, 3.04, .03], [s * 3.99, 3.57, .03], [s * 3.45, 2.57, .03], [s, 1.68, .03])
      m.tri(red, [s, 1.68, .03], [s * 3.92, 1.85, .03], [s * 3.45, 2.57, .03])
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * .93, h = 6.29 - Math.abs(i) * .29
      m.tri(ink, [i * .55 - 1.04, 4.06, .04], [i * .55 + 1.04, 4.06, .04], [x, h + .24, .04])
      m.tri(gold, [i * .55 - .78, 4.12, .05], [i * .55 + .78, 4.12, .05], [x, h, .05])
      round(m, ink, x, h, .06, .24, .24, 8)
      round(m, lemon, x, h, .07, .13, .13, 8)
    }
  }
  round(m, ink, 0, y, .08, 2.52, 2.52, 24)
  round(m, grand ? gold : paper, 0, y, .10, 2.27, 2.27, 24)
  round(m, color, 0, y, .12, 2.02, 2.02, 24)
  m.at([0, y, .15], 0, () => {
    if (mark === 'large' || mark === 'colossal') footprint(m, mark === 'colossal')
    else device(m, mark === 'hunter' ? 'hunters' : mark === 'grazer' ? 'gentle' : mark, color)
  }, mark === 'large' || mark === 'colossal' ? 1 : 1.19)
  if (shared) {
    // A quarter of the coin has gone dark.
    m.at([2.35, 1, .25], 0, () => {
      round(m, ink, 0, 0, 0, 1.24)
      round(m, sea, 0, 0, .01, 1.01)
      const pt = (i: number): V => {
        const [x, y] = arc(i, 16)
        return [x, y, .02]
      }
      for (let i = 4; i < 16; i++) m.tri(gold, [0, 0, .02], pt(i), pt(i + 1))
      m.panel(lemon, -.41, .15, .03, .2, .76)
    })
  }
  const mesh = m.finish(false)
  planPrint(mesh, grand ? 4.34 : shared ? 3.59 : 2.52, supports, false, false,
    { top: grand ? 6.54 : 5.07, bottom: shared ? -.24 : 0, gauge: .019, max: 4.65 })
  return mesh
}

function gallery(m: Cut, y: number, color: string) {
  course(m, ink, y - .52, .42, 15.32, 4.56, .89)
  course(m, paper, y - .19, .19, 15.86, 4.78, .96)
  course(m, glass, y, .94, 15, 4.3, .81)
  course(m, gold, y + .94, .14, 15.27, 4.54, .85)
  for (const s of [-1, 1]) {
    for (const x of [-6.46, -4.25, -2.04, 0, 2.04, 4.25, 6.46]) {
      m.box(paper, x, y + .48, s * 2.15, .1, .96, .12)
      if (x) {
        const a = x - .9 * Math.sign(x)
        m.quad(blue, [a - .5, y + .88, s * 2.16], [a, y + .88, s * 2.16],
          [a - .48, y + .1, s * 2.16], [a - .98, y + .1, s * 2.16])
      }
    }
    for (const z of [-1.38, 1.38]) {
      m.box(sea, s * 6.77, y + 1.35, z, .21, 2.7, .21)
      m.box(gold, s * 6.77, y + 2.14, z, .33, .26, .33)
    }
    // Matching binoculars, just above the rail.
    m.post(ink, s * 4.76, y + 1.19, 1.53, .11, .55, .11, 6)
    m.at([s * 4.76, y + 1.55, 1.53], s * .21, () => {
      m.box(color, 0, 0, 0, .84, .38, .61)
      for (const x of [-.23, .23]) {
        m.post(ink, x, .13, 0, .14, 1.03, .22, 8)
        m.post(blue, x, .66, 0, .16, .07, .16, 8)
      }
    }, 1, 0, PI / 2)
  }
}

export function tower(press: Press, variant: number) {
  const n = Math.abs(variant) % 24
  const mark = towerMarks[n % 6]!, grand = n % 12 >= 6
  const m = new Cut(press)
  const color = enamel[mark], y = grand ? 7.96 : 4.56
  // The twin wings hang off a glazed lift. A diagonal brace on each
  // side leaves the middle of the arcade free for the walk.
  for (const s of [-1, 1]) {
    const x = s * 3.92
    m.at([x, 0, 0], 0, () => {
      course(m, sea, 0, .53, 3.06, 3.75, .49)
      course(m, glass, .53, y + 1.91, 2.63, 3.35, .42)
      for (const d of [-1, 1]) {
        m.panel(ink, 0, 1.46, d * 1.68, 1.46, 2.45)
        m.panel(gold, 0, 2.71, d * 1.71, 1.57, .16)
        m.panel(blue, 0, y / 2 + 1.45, d * 1.69, .18, y - 2.67)
        for (const side of [-1, 1]) {
          m.box(paper, side * 1.04, (y + 2.5) / 2, d * 1.53, .33, y + 2.5, .32)
          m.beam(sea, [side * 1.1, 1.01, d * 1.52], [side * 3.04, 4.26, d * 1.52], .36)
        }
      }
    })
    m.box(color, s * 5.28, 2.23, 0, .18, 3.6, 1.44)
  }
  if (grand) gallery(m, 4.56, color)
  gallery(m, y, color)
  course(m, sea, y + 2.54, .27, 15.78, 4.81, .88)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 1.42, paint = i % 2 ? paper : grand ? gold : red
    for (const s of [-1, 1]) {
      m.quad(paint, [x - .71, y + 3.42, 0], [x + .71, y + 3.42, 0],
        [x + .71, y + 2.8, s * 2.38], [x - .71, y + 2.8, s * 2.38])
      m.panel(paint, x, y + 2.64, s * 2.41, 1.42, .36)
      m.tri(paint, [x - .71, y + 2.47, s * 2.41], [x + .71, y + 2.47, s * 2.41], [x, y + 2.15, s * 2.41])
    }
  }
  m.box(gold, 0, y + 3.4, 0, 15.69, .15, .17)
  m.shadowShape(a => {
    for (const s of [-1, 1]) a.box(ink, 3.92 * s, y / 2, 0, 2.81, y, 3.3)
    for (const h of grand ? [4.56, y, y + 2.8] : [y, y + 2.8]) a.box(ink, 0, h, 0, 15.5, .45, 4.63)
  })
  const root = m.finish()
  const badge = crown(press, mark, grand, n >= 12)
  badge.position.y = y + 3.4
  root.add(badge)
  return instance(root, { idle: 1 })
}
