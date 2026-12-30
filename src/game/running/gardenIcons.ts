/** The Garden tab's pictures (R299), in the palette's own hand. */
import { brick, cream, dot, gold, line, mint, navy, orange, path, red, sea, svg, teal } from '../../assets/looks/brochure/ui/print.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'

const icon = (...layers: string[]): string => svg(32, 32, layers.join(''), 'ic')
const cut = (color: string, d: string): string => path(color, d, 1.9)
const leaf = '#2f9e4b', light = '#93cf3f', pink = '#ff6fa3', wood = '#b0683a', stone = '#e6d8b8', water = '#2aa9e0'
const bloom = (x: number, y: number, c: string): string => dot(c, x, y, 3, 1.4, navy) + dot(c === gold ? red : gold, x, y, 1)

export const GARDEN_ICON: Readonly<Record<SceneryKind | 'take' | 'path' | 'tunnel', string>> = {
  path: icon(cut('#f7dfac', 'M2 24 20 13 30 19 12 30Z'), cut('#f7dfac', 'M2 12 8 8 22 16 16 20Z'), line(navy, 1.4, 'M8 25 11 27M14 21 17 23M20 17 23 19')),
  tunnel: icon(cut(leaf, 'M2 19Q4 4 16 4T30 19V28H2Z'), cut(stone, 'M6 28V18a10 10 0 0 1 20 0V28Z'), path(navy, 'M10 28V18.500a6 6 0 0 1 12 0V28Z'), line(gold, 1.8, 'M13 25H19')),
  flowers: icon(cut(leaf, 'M2 20 16 13 30 20 16 28Z'), bloom(9, 18, red), bloom(16, 15, gold), bloom(23, 18, pink), bloom(16, 22, cream)),
  hedge: icon(cut(leaf, 'M2 14 14 8 30 16V25L18 31 2 23Z'), path(light, 'M4 14 14 9.500 28 16 18 21Z'), line(navy, 1.6, 'M18 21V30M18 21 29 16M18 21 3 14')),
  trees: icon(cut(wood, 'M9 24H11V30H9ZM21 24H23V30H21Z'), cut(leaf, 'M10 3Q17 16 14 25H6Q3 16 10 3Z'), cut(light, 'M22 5Q29 17 26 26H18Q15 17 22 5Z')),
  bench: icon(cut(gold, 'M3 11H29V16H3Z'), cut(gold, 'M2 19H30V23H2Z'), line(navy, 2.6, 'M6 9V29M26 9V29')),
  // One is a light on a tall post and the other a wide water: with three pale balls over a stand and three pale jets over a basin five fountains had been laid for lamps, $6M (day-6, D319).
  lamp: icon(dot('#ffdf7a', 16, 10, 10), path('#ffdf7a', 'M9 17H23L27 31H5Z'), line(navy, 3.2, 'M16 15V29'), cut(sea, 'M11 27H21V31H11Z'), line(navy, 2.2, 'M10 15H22'), dot('#fffbe6', 16, 9, 6.2, 2, navy), dot(gold, 16, 9.500, 2.6)),
  swing: icon(line(navy, 5, 'M7 5 2 30M7 5 12 30M25 5 20 30M25 5 30 30'), line(red, 2.4, 'M7 5 2 30M7 5 12 30M25 5 20 30M25 5 30 30'), cut(wood, 'M4 3H28V7H4Z'), line(navy, 1.6, 'M13 7 10 21M20 7 17 21'), cut(gold, 'M8 20 19 21V24L8 23Z')),
  seesaw: icon(cut(teal, 'M16 17 22 29H10Z'), cut(gold, 'M1 9 3 6 31 21 29 24Z'), line(navy, 2.4, 'M8 11V4M5 4H11M25 20V13M22 13H28'), dot(red, 16, 15, 2.4, 1.6, navy)),
  sandpit: icon(cut(red, 'M1 22Q16 13 31 22V26Q16 35 1 26Z'), cut('#ffe2a0', 'M4 22Q16 15.500 28 22 16 29 4 22Z'), cut(wood, 'M9 21V15Q6 16 3 19 5 12 11 11H18L22 4H27V8H25L21 16V21H18V17H12V21Z'), dot(navy, 24.500, 6, 0.9)),
  wall: icon(cut(teal, 'M2 8 30 12V29L2 25Z'), cut(gold, 'M1 5 31 9.500V13L1 8.500Z'), path(leaf, 'M3 24 8 14 12 25 17 15 22 27 26 18 29 28Z')),
  stall: icon(cut(cream, 'M6 14H26V29H6Z'), cut(red, 'M2 14 6 4H26L30 14Z'), path(cream, 'M8 14 10 5H13L12.500 14ZM18 14V5H21L23 14Z'), path(navy, 'M9 18H23V22H9Z')),
  fountain: icon(line(water, 3.4, 'M16 21V6M15 7Q5 3 5 18M17 7Q27 3 27 18'), cut(stone, 'M1 20Q16 11 31 20V25Q16 34 1 25Z'), cut(water, 'M4 20.500Q16 13.500 28 20.500 16 28 4 20.500Z'), line(cream, 1.6, 'M9 20.500H14M18 22.500H23'), line(water, 3.4, 'M16 20V6'), dot(water, 16, 4, 2.6)),
  arch: icon(cut(cream, 'M3 30V18Q3 3 16 3T29 18V30H23V18Q23 10 16 10T9 18V30Z'), dot(navy, 12.500, 6.700, 1.2), dot(navy, 19.500, 6.700, 1.2)),
  topiary: icon(cut(orange, 'M7 25H25L23 31H9Z'), cut(leaf, 'M4 14Q6 9 10 11 14 5 21 9 28 11 29 17 25 15 24 17V25H20V21H14V25H10V18Q6 18 4 14Z'), path(light, 'M12 10 14 5 16 8 19 4 20 9Z')),
  statue: icon(cut(stone, 'M6 22H26V30H6Z'), path(navy, 'M10 25H22V27H10Z'), cut(red, 'M5 11Q7 7 11 8 12 3 15 6 22 4 27 11 24 10 23 13V20H19V16H14V20H10V14Q6 14 5 11Z')),
  roof: icon(line(navy, 2.6, 'M5 18V29M27 18V29M16 23V31'), cut(leaf, 'M2 13 16 6 30 13 16 20Z'), cut(wood, 'M2 13 16 20 30 13V17L16 24 2 17Z'), bloom(11, 12, pink), bloom(20, 13, gold)),
  rack: icon(cut(gold, 'M5 11H27L23 24H9Z'), line(wood, 2.6, 'M5 9V29M27 9V29M10 10 12 24M16 10V24M22 10 20 24'), line(navy, 1.4, 'M4 9H28')),
  pool: icon(cut('#ffe2a0', 'M1 20Q5 10 18 11 31 12 31 20 29 29 15 28 2 27 1 20Z'), path(teal, 'M5 20Q8 14 18 14.500 27 15 27 20 25 25 15 25 6 24 5 20Z'), line(mint, 1.8, 'M10 19H16M17 22H23')),
  shade: icon(cut(wood, 'M14 18H18V30H14Z'), cut(leaf, 'M2 15Q1 5 12 4 24 0 29 9 32 18 22 19 11 22 2 15Z'), path(light, 'M5 11Q10 5 19 5 25 7 25 11 15 9 5 11Z')),
  stone: icon(cut(stone, 'M2 24 5 8Q16 4 27 8L30 24Z'), line(navy, 1.7, 'M9 11.500H23M8.500 15.500H23.500M8 19.500H24'), cut(leaf, 'M3 26Q9 22 16 25 23 22 29 26L27 30H5Z'), bloom(8, 26, cream), bloom(16, 27, cream), bloom(24, 26, cream)),
  post: icon(cut(wood, 'M11 5 20 4 22 28H9Z'), line(cream, 1.8, 'M13 11 18 14M13 16 18 19M13 21 18 24'), cut('#d9b06a', 'M4 28Q16 23 28 28 16 33 4 28Z')),
  easel: icon(line(navy, 2.6, 'M8 30 14 5M24 30 18 5M16 6V28'), cut(cream, 'M6 7H26V21H6Z'), path(water, 'M8 15H24V19H8Z'), dot(gold, 19, 11, 2.6), cut(wood, 'M5 21H27V24H5Z')),
  telescope: icon(line(navy, 2.6, 'M16 17 8 30M16 17 24 30M16 17V30'), cut(gold, 'M3 18 23 5 27 11 6 23Z'), cut(teal, 'M22 4 26 2 31 10 27 12Z')),
  bandstand: icon(cut(red, 'M2 13 16 3 30 13Z'), line(navy, 2.4, 'M6 13V25M13 13V25M19 13V25M26 13V25'), cut(cream, 'M3 24H29V30H3Z'), dot(gold, 16, 3, 2, 1.4, navy)),
  kites: icon(cut(red, 'M20 2 29 9 18 20 12 10Z'), path(cream, 'M20 2 18 20 12 10Z'), line(navy, 1.8, 'M18 20Q12 22 14 26T6 30')),
  phone: icon(cut(red, 'M8 3H24V30H8Z'), cut(cream, 'M11 8H21V22H11Z'), line(red, 1.6, 'M16 8V22M11 12.500H21M11 17H21'), path(gold, 'M11 4.500H21V6.500H11Z')),
  tap: icon(cut(gold, 'M8 8H19Q25 8 25 15H20Q20 13 18 13H8Z'), line(navy, 2.6, 'M14 8V3M10 3H18'), cut(water, 'M22.500 17 25.500 22Q24 26 22.500 26T19.500 22Z'), cut(wood, 'M2 25H17V31H2Z'), bloom(6, 23, pink), bloom(13, 23, gold)),
  shelter: icon(cut(leaf, 'M1 13 16 4 31 13V16H1Z'), line(navy, 2.6, 'M5 16V30M27 16V30'), cut(wood, 'M7 21H25V24H7Z'), line(navy, 2, 'M10 24V30M22 24V30')),
  cycles: icon(dot(cream, 8, 22, 7, 2.2, navy), dot(cream, 24, 22, 7, 2.2, navy), line(teal, 2.8, 'M8 22 13 12H21L24 22M13 12 17 22 21 12M8 22H17M21 12 20 8H24')),
  fireplace: icon(cut(orange, 'M16 5Q25 14 22 23H10Q7 15 13 12 13 8 16 5Z'), cut(gold, 'M16 13Q21 19 18 24H14Q11 19 16 13Z'), cut(stone, 'M2 24 8 22 12 25 18 23 24 25 30 23V29H2Z')),
  take: icon(cut(brick, 'M19 3 24 1 29 10 24 12Z'), line(navy, 3.4, 'M22 10 15 18'), cut(cream, 'M16 15 20 20Q15 30 5 29 5 19 16 15Z')),
}
