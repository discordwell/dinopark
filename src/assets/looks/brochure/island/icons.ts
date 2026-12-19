import { cream, dot, glass, gold, line, mint, navy, path, red, sea, svg, teal } from '../ui/print.ts'

export const settings = ['locked', 'tours', 'roam', 'hunt'] as const
export type Setting = (typeof settings)[number]
const cut = (c: string, d: string) => path(c, d, 2)
const jeep =
  cut(mint, 'M7 17 10 6H26L29 17Z') +
  cut(gold, 'M8 5H28V9H8Z') +
  path(navy, 'M4 21H11V31H4ZM25 21H32V31H25Z') +
  cut(red, 'M4 16H32V26H4Z') +
  dot(cream, 9, 21, 3, 1.6) +
  dot(cream, 27, 21, 3, 1.6) +
  line(navy, 2, 'M15 19V23M18 19V23M21 19V23')
const lock =
  line(navy, 6, 'M10 16V11A8 8 0 0 1 26 11V16') +
  line(cream, 2.5, 'M10 16V11A8 8 0 0 1 26 11V16') +
  cut(gold, 'M5 14H31V30H5Z') +
  dot(navy, 18, 21, 3.5) +
  line(navy, 3, 'M18 21V26')
const walk =
  dot(navy, 20, 6, 4.5) +
  line(navy, 5, 'M18 12 15 21 22 24 24 31M15 21 8 31') +
  line(navy, 4, 'M8 19 12 13 18 12 23 17H29') +
  line(red, 4, 'M18 12 16 18')
const hunt =
  dot(cream, 18, 18, 13, 2.4) +
  dot(red, 18, 18, 9) +
  dot(cream, 18, 18, 5) +
  dot(navy, 18, 18, 2.7) +
  line(navy, 3, 'M18 2V10M18 26V34M2 18H10M26 18H34')
const devices = { locked: lock, tours: jeep, roam: walk, hunt }
export const settingInk = { locked: '#fff1c2', tours: '#ffbf37', roam: '#80ece4', hunt: '#ffa876' }
export function settingIcon(mode: Setting, lit = false) {
  return svg(36, 36, lit ? dot(gold, 18, 18, 17, 1.7) + dot(cream, 18, 18, 14) + devices[mode] : devices[mode])
}
export function settingPin(mode: Setting) {
  return svg(40, 40, dot(settingInk[mode], 20, 20, 18, 3) + `<g transform="translate(2 2)">${devices[mode]}</g>`)
}
const boat =
  cut(cream, 'M3 22H33L26 31H10Z') +
  line(navy, 2, 'M17 22V3') +
  cut(gold, 'M20 4 31 19H20Z') +
  cut(teal, 'M14 9V19H5Z') +
  line(glass, 3, 'M3 32Q6 29 10 32T18 32T26 32T33 32')
const hut = cut(cream, 'M6 14H30V30H6Z') + cut(red, 'M2 15 18 4 34 15Z')
const road =
  cut(navy, 'M2 33 12 14H20L27 33Z') +
  line(cream, 2.5, 'M14 31V27M15 22V20') +
  line(navy, 3, 'M24 10V27') +
  cut('#007b4f', 'M9 3H34V19H9Z') +
  path(cream, 'M12 9H23V5L31 11 23 17V13H12Z')
const build = {
  station:
    cut(cream, 'M5 13H23V32H5Z') +
    cut(glass, 'M5 10H23V19H5Z') +
    line(cream, 2, 'M14 11V18') +
    cut(red, 'M2 10 6 4H22L26 10Z') +
    path(navy, 'M9 33V23H15V33Z') +
    cut(sea, 'M17 17 25 14 34 17Q35 30 25 34Q16 29 17 17Z') +
    path(gold, 'M19 24 25 18 32 24H28V29H23V24Z'),
  resort:
    cut(cream, 'M2 16H34V29H2Z') +
    cut(red, 'M1 16 6 11H30L35 16Z') +
    cut(cream, 'M11 29V9H14V5H22V9H25V29Z') +
    line(glass, 2, 'M16 13H20M16 17H20M6 20H8M6 24H8M28 20H30M28 24H30') +
    path(navy, 'M15 29V24A3 3 0 0 1 21 24V29Z') +
    line(teal, 3, 'M6 32H30'),
  runway:
    cut(glass, 'M12 4H24L32 33H4Z') +
    line(cream, 2, 'M18 7V10M18 26V30') +
    cut(cream, 'M16 12Q18 -2 20 12L33 18V22L20 19 21 24H15L16 19 3 22V18Z'),
  fence:
    line(sea, 4, 'M4 12H32M4 20H32M4 27H32') +
    cut(cream, 'M5 6H10V31H5ZM26 6H31V31H26Z') +
    line(gold, 3, 'M5 7H10M26 7H31'),
  moat:
    cut(cream, 'M2 16 18 8 34 16V25L18 33 2 25Z') +
    cut(teal, 'M2 16 18 8 34 16 18 25Z') +
    line(cream, 2, 'M10 17 16 14 20 17 25 14') +
    line(navy, 2, 'M18 25V32'),
  guestShelter:
    cut(teal, 'M2 23A16 16 0 0 1 34 23V29H2Z') +
    line(navy, 3, 'M2 24H34') +
    line(cream, 4, 'M18 10V20M13 15H23') +
    path(navy, 'M14 25H22V30H14Z'),
  guestEscape: boat,
  armoury:
    cut(sea, 'M4 9H32V29H4Z') +
    line(navy, 2, 'M3 18H33') +
    line(gold, 3, 'M10 11V27M26 11V27') +
    cut(cream, 'M13 15H23V23H13Z') +
    dot(navy, 18, 19, 2),
  stable: hut + path(sea, 'M10 30V19H26V30Z') + line(gold, 3, 'M13 18V22A5 5 0 0 0 23 22V18') + dot(gold, 18, 11, 2),
  field:
    cut('#b96738', 'M2 23 17 16 34 23 19 32Z') +
    line(gold, 2, 'M8 26 22 19M14 29 28 22') +
    cut('#a4d537', 'M18 18Q5 18 5 7Q16 7 18 16Q20 4 31 4Q31 16 18 18') +
    line(navy, 2, 'M18 17V23'),
  restaurant:
    dot(cream, 18, 18, 15, 2) +
    dot(gold, 18, 18, 11) +
    line(navy, 2.6, 'M12 9V27M8 9V15H16V9') +
    path(navy, 'M25 27H22V19Q17 18 21 12L25 8Z'),
  pen: hut + line(sea, 3, 'M8 20H28M8 25H28') + line(navy, 2, 'M11 17V30M25 17V30'),
  track: jeep,
}
export type BuildIcon = keyof typeof build
export function buildIcon(name: BuildIcon, boatStand = true) {
  return svg(36, 36, name === 'guestEscape' && !boatStand ? road : build[name])
}
