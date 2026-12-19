import type { IslandMark } from '../../../../contract/asset-names.ts'
import { cream, dot, glass, gold, line, mint, navy, path, red, sea, svg, teal } from '../ui/print.ts'

const green = '#007b4f', leaf = '#a3e433'

// One curled neck and one upright torso. The saddle, stirrup and reins
// stay inside the outline so the arm still reads against busy ground.
export const ridingIcon = svg(
  40, 40,
  dot(cream, 20, 20, 18.5, 2.5) +
  path(teal, 'M4 25Q11 26 13 20Q16 16 24 21Q28 24 26 14Q25 9 30 10L36 13 35 17 31 17Q35 31 27 30L28 35 23 36 21 30H17L15 35 11 33 12 28Z', 2.2) +
  dot(navy, 30.5, 13.5, 1.2) +
  path(red, 'M12 21L15 17 22 18 24 24 16 26Z', 1.5) +
  line(navy, 3.5, 'M18 12 16 18 21 20 20 27H23 M18 13 22 16 25 15') +
  line(navy, 1.4, 'M23 16Q29 21 33 13') +
  line(red, 4, 'M18 12 16 17') +
  dot(navy, 19, 8, 3.6),
)

// The two lenses follow the wheel direction, positive towards the top.
export const wheelZoom = svg(
  44, 60,
  path(cream, 'M2 27A11 11 0 0 1 24 27V38A11 11 0 0 1 2 38Z', 3) +
  line(navy, 2, 'M13 16V30M3 30H23') +
  path(gold, 'M9 22A4 4 0 0 1 17 22V30A4 4 0 0 1 9 30Z', 2) +
  line(navy, 1.4, 'M11 25H15M11 28H15') +
  path(gold, 'M6 10 13 2 20 10H16V15H10V10ZM6 50 13 58 20 50H16V45H10V50Z', 2) +
  line(navy, 5, 'M36 16 41 22M36 49 41 55') +
  dot(cream, 31.5, 11, 8.8, 2.6) + dot(cream, 31.5, 44, 8.8, 2.6) +
  line(navy, 2.7, 'M27 11H36M31.5 6.5V15.5M27 44H36'),
)

const symbols = {
  feeds:
    path(gold, 'M2 27Q1 8 13 6L23 10 22 18 13 17Q10 22 11 33H2Z', 3) +
    dot(navy, 12, 11.5, 2.1) +
    path(leaf, 'M19 25Q18 11 34 5Q35 23 22 25Q31 22 34 30Q19 35 19 25Z', 2.7) +
    line(navy, 2.4, 'M16 16 20 25 28 15'),
  view:
    path('#fff', 'M1.5 18Q17 -4 34.5 18Q17 40 1.5 18Z', 3) +
    dot(teal, 18, 18, 8, 2) + dot(navy, 18, 18, 4) + dot(cream, 20, 16, 1.6),
  cover:
    path(gold, 'M6 26Q3 7 14 6L28 11 26 20 17 19 15 30Z', 2.8) +
    dot(navy, 15, 12.5, 2.4) +
    path(leaf, 'M8 32Q0 28 2 15L12 22Q13 16 17 16L21 24 33 14Q35 28 25 32Z', 3) +
    path(green, 'M4 24L14 28 16 22 21 28 31 23 25 31H9Z'),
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
    path(cream, 'M3 29V13H10V6H24V13H33V29Z', 3) +
    path(red, 'M1 15 5 10H11V15ZM24 10H30L35 15H24Z', 2) +
    line(glass, 3, 'M15 11H19M15 17H19M7 20V23M28 20V23') +
    path(navy, 'M14 29V23H20V29Z') + line(teal, 3, 'M5 33H31'),
} satisfies Partial<Record<IslandMark, string>>

export type LandMark = keyof typeof symbols
type Scale = 'view' | 'cover'
function scale(key: Scale, value: number) {
  // First and last printed steps correspond to the survey's extremes.
  const steps = key === 'view' ? Math.round(1 + 4 * (value - 0.32) / 1.12) : Math.round(5 * value / 12)
  let bars = ''
  for (let i = 0; i < 5; i++) {
    const x = 41 + 11 * i
    bars += path(i < steps ? (key === 'view' ? glass : green) : cream, `M${x} 32V${23 - i * 5}h8V32Z`, 2)
  }
  return bars
}
export function landIcon(key: Scale, value: number): string
export function landIcon(key: Exclude<LandMark, Scale>): string
export function landIcon(key: LandMark, value = 0) {
  return key === 'view' || key === 'cover'
    ? svg(96, 36, symbols[key] + scale(key, value))
    : svg(36, 36, symbols[key])
}
