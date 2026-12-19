import { cream, dot, gold, lemon, line, mint, navy, path, red, sea, svg, teal } from './print.ts'

// A static pressure dial. The zones and the enamel badge never change,
// only the shaft turns. Cast the six letters with the plate to survive a small strip.
const badge =
  path(cream, 'M21 9H48V19Q47 27 35 31Q22 27 21 19Z', 1.8) +
  path(sea, 'M24 12H45L43 18 40 24 38 16H31L29 24 26 20ZM32 16H37L34 20Z') +
  line(
    cream,
    2.6,
    'M8 35H15M11.5 35V46M18.5 35V46M18.5 41H25M25 35V46M29 46V35H34Q39 38 34 41H29M33 41L36 46M46 35H40V46H46M40 41H45M49 46L52 35H54L57 46M50 43H56M58 35H65M61.5 35V46',
  )

const point = (t: number, r: number) => {
  const a = (t - 0.5) * 2.35
  return [106 + r * Math.sin(a), 43 - r * 0.85 * Math.cos(a)].map((n) => +n.toFixed(2)).join(' ')
}
const dial =
  [teal, '#92c962', gold]
    .map((ink, i) => path('none', 'M' + point(i / 3, 36) + 'A36 30.6 0 0 1 ' + point((i + 1) / 3, 36), 6, ink))
    .join('') +
  Array.from({ length: 13 }, (_, i) =>
    line(navy, i % 3 ? 1.35 : 2.4, 'M' + point(i / 12, i % 3 ? 29 : 26) + 'L' + point(i / 12, 32)),
  ).join('')
const casework =
  path(sea, 'M9 2H141Q148 2 148 10V46Q148 54 141 54H9Q2 54 2 46V10Q2 2 9 2Z', 3) +
  line(mint, 1.4, 'M6 11Q6 6 11 6H66') +
  path(cream, 'M69 48V20Q69 7 88 7H125Q144 7 144 20V48Z', 2) +
  dot(gold, 12, 18, 2.6, 1.5) +
  dot(gold, 58, 18, 2.6, 1.5) +
  badge +
  dial +
  line(navy, 2, 'M75 40H81M132 40H138M135 37V43')

export function threatMeter(value: number) {
  const v = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
  return svg(
    150,
    56,
    casework +
      path(navy, 'M' + point(v - 0.67, 3.6) + 'L' + point(v, 34) + 'L' + point(v + 0.67, 3.6) + 'Z') +
      line(navy, 2.4, 'M106 43L' + point(v, 34)) +
      dot(gold, 106, 43, 5.4, 2.3) +
      dot(lemon, 105, 42, 1.7),
  )
}

export const saleIcon = svg(
  36,
  36,
  path('#89c667', 'M1 28 17 21 35 28 19 35Z', 1.8) +
    path(cream, 'M5 29V2H10V5H34V9H10V29Z', 1.9) +
    line(navy, 2, 'M16 9V14M29 9V14') +
    path(red, 'M12 12H33V25H12Z', 1.8) +
    line(cream, 1.8, 'M25 15H22Q18 15 20 18L24 19Q27 22 23 22H20M22 14V23') +
    dot(gold, 15.5, 18.5, 1) +
    dot(gold, 29, 18.5, 1),
)
