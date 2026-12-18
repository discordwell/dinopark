import type { BuildingKind } from '../../../../contract/builder.ts'
import type { BuilderTool } from '../../../../contract/view.ts'
import { brick, cream, dot, glass, gold, line, mint, navy, orange, path, red, sea, svg, teal } from './print.ts'

const icon = (...layers: string[]) => svg(32, 32, layers.join(''), 'ic')
const cut = (color: string, d: string) => path(color, d, 1.9)
const eye = (x: number, y: number, color = cream) => dot(navy, x, y, 1.65, 1, color)
const feet = path(navy, 'M5 20H9V29H5ZM23 20H27V29H23Z')
const deck = cut(gold, 'M2 19H30V24H2Z')
const posts = cut(cream, 'M3 7H7V26H3ZM25 7H29V26H25Z')
const caps = cut(red, 'M2 5H8V10H2ZM24 5H30V10H24Z')

// One bay per tier, one defining roof per building. Retain the unprinted spaces between pylons.
export const icons = {
  inspect: icon(
    cut(cream, 'M5 2 28 16 18 18 23 27 17 30 12 20 5 27Z'),
    path(teal, 'M8 8 20 15 14 16 9 20Z'),
  ),
  inspectPen: icon(
    cut(gold, 'M15 20 20 15 30 25 25 30Z'),
    dot(teal, 12.5, 12.5, 10.5, 2.6),
    path(mint, 'M5 14Q4 4 15 5Z'),
    line(cream, 2.8, 'M7 12Q8 7 13 7'),
  ),
  remove: icon(
    cut(red, 'M3 8 8 3 16 11 24 3 29 8 21 16 29 24 24 29 16 21 8 29 3 24 11 16Z'),
    path(brick, 'M5 24 16 15 27 24 24 27 16 19 8 27Z'),
  ),
  visitorCenter: icon(
    cut(glass, 'M3 16H29V24L16 28 3 24Z'),
    line(mint, 2, 'M6 19V24M26 19V24M14 24V26M18 24V26'),
    cut(red, 'M2 11 6 9 16 13 26 9 30 11V17L16 22 2 17Z'),
    cut(teal, 'M3 10Q6 1 9 10ZM23 10Q26 1 29 10Z'),
    cut(red, 'M8 12H24V23H8Z'),
    path(cream, 'M10 17H22V19H10Z'),
    path(gold, 'M9 21H23V23H9Z'),
    dot(gold, 16, 10, 5, 1.7),
    path(sea, 'M13 13Q15 8 12 8L15 6 17 9H20L19 11 16 12 16 14Z'),
  ),
  lab: icon(
    cut(cream, 'M2 15H30V27H2Z'),
    path(glass, 'M3 18H29V24H3Z'),
    cut(cream, 'M3 14Q3 6 7 6Q11 6 11 14ZM21 14Q21 6 25 6Q29 6 29 14Z'),
    cut(teal, 'M2 13H30V17H2Z'),
    path(navy, 'M12 21H20V27H12Z'),
    cut(cream, 'M13 3H19V10L24 19 23 22H9L8 19 13 10Z'),
    path(red, 'M12 15H20L22 20H10Z'),
    dot(red, 16, 12, 1.3),
  ),
  yard: icon(
    cut(gold, 'M17 8 24 3 30 8V22L24 27 17 22Z'),
    cut(cream, 'M16 9 24 2 31 9Z'),
    path(cream, 'M18 14H29V17H18Z'),
    cut(teal, 'M3 13H20V27H3Z'),
    cut(cream, 'M1 14 11 6 22 14Z'),
    path(navy, 'M6 20H17V27H6Z'),
    cut(orange, 'M11 19H23L27 23V28H11Z'),
    path(cream, 'M19 20H22L25 23H19Z'),
    line(cream, 1.4, 'M13 22H17'),
    dot(navy, 15, 28, 2.7), dot(navy, 24, 28, 2.7),
    dot(cream, 15, 28, 1), dot(cream, 24, 28, 1),
  ),
  plot: icon(
    // A lime layout on fresh dirt. One striped stake right in front,
    // two short yellow pegs across the back and a little red tape.
    cut('#dc8b43', 'M2 23 10 10H26L30 23 26 27H5Z'),
    path('#ffbd68', 'M4 22 11 11H25L29 22Z'),
    line(cream, 2, 'M7 20 12 13H23L26 20Z'),
    cut(gold, 'M9 6H13V13H9ZM23 6H27V13H23Z'),
    cut(cream, 'M3 8H9V26L6 30 3 26Z'),
    path(red, 'M4 11H8V16H4ZM4 21H8V25H4Z'),
    cut(red, 'M3 3 18 5 15 8 18 11 3 9Z'),
  ),
  turn: icon(
    cut(teal, 'M3 16 12 12 21 16V25L12 30 3 25Z'),
    cut(cream, 'M3 16 12 12 21 16 12 21Z'),
    line(navy, 1.9, 'M12 21V29'),
    cut(gold, 'M10 9V3Q25 3 26 15L31 14 25 24 17 16 21 16Q20 9 10 9Z'),
  ),
  bunker: icon(
    cut(cream, 'M2 17H30V24L16 29 2 24Z'),
    path(navy, 'M3 19H29V23L21 25V21H11V25L3 23ZM13 23H19V28H13Z'),
    cut(glass, 'M2 17Q3 7 16 6Q29 7 30 17L24 20H8Z'),
    path(teal, 'M4 15Q7 7 16 7L24 10 26 15 19 17H8Z'),
    line(mint, 1.7, 'M10 17Q10 9 16 7Q21 10 21 17M6 12Q16 15 26 12'),
    cut(red, 'M12 7 13 4H19L20 7Z'),
  ),
  strongpoint: icon(
    cut(cream, 'M2 16 16 11 30 16V25L16 30 2 25Z'),
    path(sea, 'M6 19 9 20V26L6 25ZM21 22 27 20V25L21 27Z'),
    cut(teal, 'M2 15 16 10 30 15V18L16 23 2 18Z'),
    line(gold, 2, 'M6 16 16 20 26 16'),
    cut(cream, 'M6 11H14V17H6Z'),
    path(glass, 'M7 12H13V15H7Z'),
    line(navy, 2, 'M10 11V3'),
    cut(red, 'M10 2 28 5V10L10 8Z'),
    path(cream, 'M15 4 19 4.5V8L15 7.5Z'),
  ),
  station: icon(
    cut(glass, 'M4 6 16 3 28 6V15Q28 24 16 30Q4 24 4 15Z'),
    path(navy, 'M16 5 26 8V15Q26 23 16 28Z'),
    path(gold, 'M16 7 19 13 25 13 20 17 22 24 16 20 10 24 12 17 7 13 13 13Z'),
  ),
  tunnel: icon(
    cut(sea, 'M4 11H28V25L16 29 4 25Z'),
    line(cream, 2, 'M6 14V24M26 14V24'),
    line(gold, 2, 'M11 17V25M21 17V25M11 20H21M11 24H21'),
    cut(red, 'M2 7 16 2 30 7V12L16 17 2 12Z'),
    path(cream, 'M7 9 13 7 13 5 17 4 17 7 25 9 21 11 17 10 17 14 13 13 13 10 10 11Z'),
  ),
  walk: icon(
    cut('#ffe2ad', 'M3 29Q3 19 17 16Q25 14 21 6H27Q36 19 24 23Q19 25 19 29Z'),
    line('#e28f47', 1.8, 'M22 13 28 12M18 17 23 22M8 22 17 26'),
    line(navy, 2.5, 'M7 19V4'),
    cut(red, 'M7 5H17V14L12 11 7 14Z'), dot(gold, 7, 4, 2),
  ),
  platform: icon(
    feet, line(navy, 2, 'M5 12V20M27 12V20M6 16H26M16 16V20'), deck,
    cut(cream, 'M2 13Q3 4 10 4H22Q29 4 30 13Z'),
    path(red, 'M4 12Q5 6 11 5L8 12ZM14 5H18L19 12H13ZM21 5Q27 6 28 12H24Z'),
  ),
  deck: icon(
    feet, deck, cut(teal, 'M5 19V6H10V19Z'),
    line(navy, 2, 'M9 15 18 6M23 6V13'),
    cut(gold, 'M3 4H27V8H3Z'),
    cut(red, 'M18 14 22 11H25L28 14 27 17H19Z'),
    path(cream, 'M22 14H25V16H22Z'),
  ),
  glass: icon(
    cut(teal, 'M2 28V19Q2 11 10 8L19 4Q30 3 30 15V23L21 28Z'),
    line(cream, 2.6, 'M11 11 20 7M21 21 29 17'),
    line(glass, 1.8, 'M15 6Q26 8 26 23'),
    cut(mint, 'M2 28V19C2 6 21 6 21 19V28Z'),
    cut(glass, 'M6 27V19C6 11 17 11 17 19V27Z'),
    path(gold, 'M6 27 10 21H16V27Z'),
  ),
  1: icon(
    line(navy, 1.9, 'M5 10H27M5 16H27M5 22H27'),
    posts, path(sea, 'M3 8H7V12H3ZM25 8H29V12H25Z'),
  ),
  2: icon(
    line(navy, 3, 'M5 13H27M5 21H27'), posts, caps,
    cut(gold, 'M17 3 9 18H15L12 29 24 13H18L23 3Z'),
  ),
  3: icon(
    cut(cream, 'M3 6H29V23H3Z'),
    line('#d59249', 1.5, 'M4 15H28M16 9V15M10 15V22M22 15V22'),
    cut(sea, 'M2 4H30V9H2Z'),
    path(gold, 'M3 8H29V10H3Z'),
    cut(teal, 'M2 21Q5 18 9 21T16 21T23 21T30 21L26 28H6Z'),
    path(cream, 'M5 23H16L10 25H6ZM19 24H26L22 27H17Z'),
  ),

  // Runner and long-neck in full. Bring the crests, horns and quills of the others close.
  gallimimus: icon(
    line(navy, 2.8, 'M15 16 21 21 18 27H22M13 16 11 23 4 24'),
    line(orange, 1.4, 'M15 16 21 21 18 27M13 16 11 23'),
    cut(gold, 'M2 9 12 12Q17 11 19 14L20 8Q21 1 27 4L30 9H24Q22 19 17 20L11 18Z'),
    path(cream, 'M7 12 17 14 21 10 18 16H13Z'),
    dot(navy, 24, 6, 1.1),
    line(navy, 1.8, 'M19 15 23 18 26 16'),
  ),
  diplodocus: icon(
    line(navy, 3, 'M13 21V28M18 20V27'),
    cut('#41bad5', 'M2 24 10 19Q14 14 20 18L23 7Q25 1 30 6V9H27L24 23 22 29H19L18 24H12L11 29H8L9 24Z'),
    path('#244b91', 'M5 23 12 18 16 18 14 22 12 20ZM17 18 21 20 24 8 22 22 19 23Z'),
    dot(navy, 26, 6, 1),
  ),
  stegosaurus: icon(
    cut(red, 'M3 15 2 7 7 5 11 11 12 4 17 3 20 7 19 13 25 10 27 14 21 19Z'),
    cut('#aa5c9b', 'M2 23V14Q11 7 19 14L25 19 30 21V25L24 26 17 23 16 28H5Z'),
    path('#6a3666', 'M3 23 15 19 23 24 16 22 15 27H6ZM6 13 9 12 10 18 7 17ZM13 13 16 14 16 18 14 17Z'),
    path(gold, 'M3 20 11 18 6 21Z'), eye(25, 22),
  ),
  triceratops: icon(
    cut(teal, 'M7 27 5 21 2 14 4 6 9 3 15 6 17 11 22 12 29 21 27 26 18 25 13 28Z'),
    path(sea, 'M4 12 7 6 12 8 15 15 10 23 7 20Z'),
    path(orange, 'M5 13 8 8 12 12 9 18Z'),
    path(cream, 'M13 12 26 2 20 15ZM22 17 30 12 27 21Z', 1.6),
    path(navy, 'M24 22 29 21 27 26 23 25Z'),
    eye(18, 18),
  ),
  dilophosaurus: icon(
    cut(orange, 'M4 28 7 12 17 10 25 15 30 17 28 22 18 21 14 28Z'),
    cut(red, 'M6 14Q2 4 8 3Q12 2 15 7Q15 3 20 4Q26 6 23 15Z'),
    path(brick, 'M8 13 9 5 12 8 14 14Z'),
    dot(gold, 18, 9, 3),
    path(teal, 'M5 13 12 15 3 18 11 19 3 24Z', 1.6),
    line(navy, 1.6, 'M19 19H28'), eye(16, 16),
  ),
  velociraptor: icon(
    cut('#1783ad', 'M2 28 9 16 2 12 10 12 4 5 15 8Q20 8 23 13L30 16 28 20H17L12 28Z'),
    path('#42f4e0', 'M8 8 19 10 25 15 16 12 10 15 12 11Z'),
    path(cream, 'M5 26 13 15 16 17 11 20Z'),
    path(navy, 'M11 26 17 17 29 18 26 21 19 21Z'),
    eye(18, 14, gold),
  ),
  tyrannosaurus: icon(
    cut(orange, 'M2 28 4 12 9 6 16 4 19 7 27 7 30 12 29 20 25 24H16L14 28Z'),
    path('#3f293d', 'M4 15 10 19 5 9 7 7 14 20 10 25 5 22 4 27H3ZM15 5 19 9 15 14 12 11Z'),
    path(gold, 'M18 13 21 8H26L29 12Z'),
    path(cream, 'M11 27 16 18 28 18 25 23H15Z'),
    path(navy, 'M14 15 29 16 28 19 25 18 23 20 21 18 19 19Z'),
    eye(15, 11, gold), dot(navy, 26, 12, 1.1),
  ),
}

/** Also accept the two fixed buildings and the long-neck ahead of its palette entry. */
type Subject = BuilderTool | { tool: 'turn' } | { tool: 'building'; building: BuildingKind | 'yard' } | { tool: 'pen'; species: 'diplodocus'; errand?: null }
export function glyph(tool: Subject) {
  switch (tool.tool) {
    case 'building': return icons[tool.building]
    case 'tier': return icons[tool.tier]
    case 'pen': return icons[tool.species]
    case 'view': return icons[tool.kind]
    default: return icons[tool.tool]
  }
}
