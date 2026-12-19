import type { IslandMark } from '../../../../contract/asset-names.ts'
import { cream, dot, glass, gold, line, navy, path, red, svg, teal } from '../ui/print.ts'

const green = '#007b4f', leaf = '#a3e433'

// Match the walking guest on the adjacent pin. A bent leg falls
// across the flank, the hand reaches forward to the neck.
export const ridingIcon = svg(
  40, 40,
  dot(cream, 20, 20, 18.5, 2.5) +
  path(teal, 'M3 22Q8 24 12 20Q15 17 24 21Q29 24 27 14Q26 9 31 10L37 13 36 17 32 17Q35 28 27 30L29 34 24 36 21 30H17L15 35 11 33 12 28Q6 28 3 22Z', 2.2) +
  dot(navy, 31, 13.5, 1.4) +
  line(navy, 3.5, 'M16 13 15 19 21 20 20 27H23 M16 13 21 16 27 15') +
  line(red, 5.5, 'M16 13 15 18') +
  dot(navy, 17, 7.5, 3.7),
)

// The two lenses follow the wheel direction, positive towards the top.
export const wheelZoom = svg(
  44, 60,
  path(cream, 'M2 27A11 11 0 0 1 24 27V38A11 11 0 0 1 2 38Z', 3) +
  line(navy, 2, 'M13 16V30M3 30H23') +
  path(gold, 'M9 22A4 4 0 0 1 17 22V30A4 4 0 0 1 9 30Z', 2) +
  line(navy, 1.4, 'M11 25H15M11 28H15') +
  path(gold, 'M6 10 13 2 20 10H16V15H10V10ZM6 50 13 58 20 50H16V45H10V50Z', 2) +
  line(navy, 5, 'M36 16 41 21M36 53 41 58') +
  dot(cream, 31.5, 11, 8.8, 2.6) + dot(cream, 31.5, 48, 8.8, 2.6) +
  line(navy, 2.7, 'M27 11H36M31.5 6.5V15.5M27 48H36'),
)

const symbols = {
  feeds:
    path(gold, 'M2 27Q1 8 13 6L23 10 22 18 13 17Q10 22 11 33H2Z', 3) +
    dot(navy, 12, 11.5, 2.1) +
    path(leaf, 'M20 22Q21 9 34 5Q35 22 20 22Q33 22 33 33Q19 33 20 22Z', 2.7) +
    line(navy, 2.4, 'M15 15 20 22 28 14'),
  view:
    path('#fff', 'M1.5 18Q17 -4 34.5 18Q17 40 1.5 18Z', 3) +
    dot(teal, 18, 18, 8, 2) + dot(navy, 18, 18, 4) + dot(cream, 20, 16, 1.6),
  cover:
    path(gold, 'M8 28Q1 5 15 3L32 9 31 17H19L17 29Z', 3) +
    dot(navy, 15, 10, 2.7) +
    path(leaf, 'M6 32Q0 22 2 12L12 24 15 17 21 26 34 15 29 32Z', 3) +
    path(green, 'M4 24L15 30 18 25 22 30 31 23 28 31H8Z'),
  coast:
    path(gold, 'M2 28Q3 20 17 18L31 29Z', 2.5) +
    line(navy, 3.3, 'M12 22 16 12') +
    path(leaf, 'M15 10Q7 11 3 16Q2 7 10 7L7 2Q15 1 17 7Q21 1 28 6L22 10Q27 11 27 17L17 12Z', 2) +
    path(teal, 'M2 28Q9 32 15 27Q19 20 34 20Q28 23 32 27L34 31Q28 35 22 31Q15 35 9 31Q6 34 2 33Z', 2.5),
  high:
    path(teal, 'M2 30 13 10 19 19 25 5 34 30Z', 3) +
    path('#fff', 'M18 20 25 4 31 21 25 17 22 21Z', 2.5) +
    line(navy, 2.5, 'M19 19 14 29'),
  resortNear:
    path(cream, 'M2 29V14H9V5H21V14H30V29Z', 2.8) +
    path(red, 'M1 16 4 11H10V16ZM21 11H28L32 16H21Z', 2) +
    line(glass, 3, 'M13 10H17M13 16H17M6 21V24') +
    path(navy, 'M12 29V22H18V29Z') + line(teal, 3, 'M3 33H20') +
    path(red, 'M27 34Q13 16 27 14Q41 16 27 34Z', 2.4) + dot(cream, 27, 21, 3.2),
} satisfies Partial<Record<IslandMark, string>>

export type LandMark = keyof typeof symbols
type Scale = 'view' | 'cover'
function scale(key: Scale, value: number) {
  // A bar per two hidden grazers, or a sixth of the best view (1.44).
  const steps = Math.round(value / (key === 'view' ? 0.24 : 2))
  let bars = ''
  for (let i = 0; i < 6; i++) {
    const x = 41 + 11 * i
    bars += path(i < steps ? (key === 'view' ? glass : green) : cream, `M${x} 32V${23 - i * 4}h8V32Z`, 2)
  }
  return bars
}
export function landIcon(key: Scale, value: number): string
export function landIcon(key: Exclude<LandMark, Scale>): string
export function landIcon(key: LandMark, value = 0) {
  return key === 'view' || key === 'cover'
    ? svg(108, 36, symbols[key] + scale(key, value))
    : svg(36, 36, symbols[key])
}
