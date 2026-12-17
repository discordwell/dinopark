import { cream, dot, gold, mint, navy, path, red, sea, svg, teal } from './print.ts'

// The sun and red scutes on the ticket hall. The throat follows the seal's lower edge.
function pip(small: boolean) {
  const edge = small ? 4 : 3
  return svg(96, 96,
    dot(gold, 48, 48, 46) +
    path(cream, 'M47 52 14 18 22 11ZM47 52 44 3 53 3ZM47 52 69 8 78 14ZM47 52 87 24 91 33Z') +
    path(red, 'M16 70Q9 64 9 56L19 52Q10 43 11 36L23 35Q19 25 24 18L36 23Q37 15 44 11L56 28 38 61Z', edge) +
    path(teal, 'M13 77Q25 70 21 53C15 28 39 16 54 27L60 34 81 33Q91 33 93 47Q94 56 86 58Q82 75 60 76L60 92Q32 99 13 77Z', edge) +
    path(cream, 'M28 87Q44 77 40 58L83 56Q80 70 58 73L58 91Q43 94 28 87Z') +
    path(sea, 'M14 76Q26 66 23 54L30 61Q31 73 20 83Z') +
    path(navy, small ? 'M34 53Q56 57 87 49Q75 62 54 61Q41 60 34 53' :
      'M34 53Q56 57 87 50Q73 58 55 59Q43 59 34 53') +
    (small ? '' : path(cream, 'M49 56 52 58 55 56 58 58 61 56Z') +
      path(mint, 'M24 45Q26 25 46 27L33 32Z') + dot(mint, 30, 50, 2) + dot(mint, 33, 56, 1.6)) +
    dot(navy, 43, 40, small ? 5 : 4) + dot(cream, 44, 39, small ? 1.8 : 1.4) +
    path(navy, 'M78 43Q79 39 83 40Q84 43 78 43') + dot('none', 48, 48, 46, 4))
}

export const emblem = { 24: pip(true), 96: pip(false) }
