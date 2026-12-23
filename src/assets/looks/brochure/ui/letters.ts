// Six dies. Reuse the wax impression at the left of the ribbon. All
// changing ink (including both counts and the day) belongs to the HTML.
import { cream, dot, gold, line, navy, path, svg } from './print.ts'

export const parties = ['founders', 'welfare', 'investors', 'ministry', 'tourism', 'underwriters'] as const
export type Party = (typeof parties)[number]
const stock: Record<Party, string> = {
  founders: '#007d83',
  welfare: '#438342',
  investors: '#ac561c',
  ministry: '#bd3744',
  tourism: '#1f68ab',
  underwriters: '#604585',
}

function device(party: Party, color: string) {
  switch (party) {
    case 'founders':
      return (
        path(cream, 'M31 17H49V22H46V34L60 55Q62 60 56 60H24Q18 60 20 55L34 34V22H31Z') +
        path(color, 'M38 23H42V35L46 41H34L38 35Z') +
        path(gold, 'M31 45Q35 42 40 45T49 45L56 56H24Z') +
        dot(color, 36, 52, 2.5) +
        dot(cream, 47, 49, 2.2) +
        dot(gold, 24, 32, 4) +
        dot(gold, 54, 24, 2.5)
      )
    case 'welfare':
      return (
        path(cream, 'M40 62C37 59 15 45 16 32C17 18 33 16 40 26C47 16 63 18 64 32C65 45 43 59 40 62Z') +
        path(color, 'M28 32 37 38 40 27 43 38 53 32 46 43 43 50 36 50 34 43Z')
      )
    case 'investors':
      return (
        path(cream, 'M20 47H30V59H20ZM35 40H45V59H35ZM50 33H60V59H50Z') +
        line(gold, 4, 'M19 38 32 29 40 32 55 20') +
        path(gold, 'M42 18H60L57 32Z')
      )
    case 'ministry':
      return (
        path(
          cream,
          'M15 30 40 14 65 30V33H15ZM21 36H28V53H21ZM36 36H44V53H36ZM52 36H59V53H52ZM18 55H62V60H18Z',
        ) + dot(color, 40, 26, 4)
      )
    case 'tourism':
      return (
        dot(gold, 49, 32, 12) +
        path(
          cream,
          'M17 56Q28 48 37 50Q34 38 29 35L21 46Q18 38 25 33L15 36Q19 26 28 29L21 21Q30 20 32 28Q36 19 44 22L36 30Q46 29 47 39L34 34Q41 42 43 50Q54 49 62 56Z',
        ) +
        line(cream, 3, 'M25 61H54')
      )
    case 'underwriters':
      return (
        path(cream, 'M22 50Q30 24 60 16L56 33 47 36 54 38Q44 54 28 53L19 63 16 60Z') +
        path(color, 'M21 54 48 29 26 57Z') +
        line(gold, 4, 'M35 60H57')
      )
  }
}

export function seal(party: Party) {
  return wax(stock[party], device(party, stock[party]))
}

// Separate call so the six zoo parties never advertise the lease.
export const councilSeal = (): string =>
  wax(
    '#067d7a',
    path(gold, 'M18 49 26 41 36 44 45 40 63 49Z') +
      path(cream, 'M34 42V31L21 33 27 25 21 18 35 21 40 14 44 22 58 21 51 27 57 35 40 31V42Z') +
      line(cream, 3, 'M19 55H61M28 61H52'),
  )

/** The cruise line's: a ship with two funnels. */
export const cruiseSeal = (): string =>
  wax(
    '#bd3744',
    path(cream, 'M14 43H66L58 56H22Z') +
      path(cream, 'M22 34H56V41H22Z') +
      path(gold, 'M28 22H35V32H28ZM42 22H49V32H42Z') +
      dot('#bd3744', 29, 38, 1.8) + dot('#bd3744', 38, 38, 1.8) + dot('#bd3744', 47, 38, 1.8) +
      line(cream, 2.5, 'M16 61Q22 57 28 61T40 61T52 61T64 61'),
  )
/** The Sunday paper's: a folded front page with its picture. */
export const paperSeal = (): string =>
  wax(
    '#438342',
    path(cream, 'M18 22H58V60H18Z') +
      path(gold, 'M23 38H39V54H23Z') +
      line('#438342', 4, 'M23 29H53') +
      line('#438342', 2, 'M43 39H53M43 45H53M43 51H53') +
      path('#438342', 'M25 52L30 43 33 48 35 45 38 52Z'),
  )
/** The television people's: a set with its aerial. */
export const televisionSeal = (): string =>
  wax(
    '#007d83',
    line(cream, 3, 'M30 16L40 27L52 15') +
      path(cream, 'M16 27H64V58H16Z') +
      path('#007d83', 'M21 32H51V53H21Z') +
      path(gold, 'M31 36L43 42.500 31 49Z') +
      dot('#007d83', 58, 37, 2.6) + dot('#007d83', 58, 46, 2.6),
  )
/** The Book of Records': an open book under a star. */
export const recordSeal = (): string =>
  wax(
    '#ac561c',
    path(gold, 'M40 12L43.5 20 52 20.8 45.600 26.4 47.500 34.800 40 30.400 32.500 34.800 34.400 26.4 28 20.800 36.500 20Z') +
      path(cream, 'M38 42Q28 36 15 39V60Q28 57 38 63ZM42 42Q52 36 65 39V60Q52 57 42 63Z') +
      line('#ac561c', 1.8, 'M20 45Q27 43 33 46M20 51Q27 49 33 52M60 45Q53 43 47 46M60 51Q53 49 47 52'),
  )

export function wax(color: string, mark: string) {
  const rim = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16,
      r = i % 2 ? 35 : 39
    return Math.round(40 + r * Math.sin(a)) + ' ' + Math.round(40 - r * Math.cos(a))
  })
  return svg(
    80,
    80,
    path(color, 'M' + rim.join(' ') + 'Z', 1.5, color) +
      dot('none', 40, 40, 32, 2, cream) +
      mark,
  )
}

export const guestsMark = svg(
  40,
  36,
  dot(navy, 8, 13, 5) +
    dot(navy, 32, 13, 5) +
    path(navy, 'M0 30V26Q0 20 8 20H32Q40 20 40 26V30Z') +
    dot(navy, 20, 9, 8, 2, cream) +
    path(navy, 'M9 34V28Q9 18 20 18T31 28V34Z', 2, cream),
)

export function stationery(party: Party, strip: boolean | 'tall' = false) {
  const color = stock[party]
  if (strip === true)
    return svg(
      586,
      52,
      path(cream, 'M0 0H586V52H0Z') +
        path(color, 'M0 0H6V52H0ZM6 0H586V3H6Z') +
        path('#ebd4a1', 'M6 49H586V52H6Z') +
        line('#d4b782', 1, 'M344 10V42M508 10V42'),
    )
  const tall = strip === 'tall'
  const height = tall ? 232 : 174
  const teeth = Array.from({ length: 14 }, (_, i) => 'M' + (82 + i * 16) + ' 51h8').join('')
  return svg(
    352,
    height,
    path('#e3bc78', `M0 4H352V${height}H0Z`) +
      path(cream, `M0 0H352V${height - 22}L334 ${height - 4}H0Z`) +
      path('#f6dda7', `M334 ${height - 4}V${height - 22}H352Z`) +
      path(color, 'M0 0H352V5H0ZM30 5H58V69L44 61 30 69Z') +
      line(color, 1.5, teeth) +
      line('#d3af72', 1, 'M23 105H239M23 108H198') +
      (tall ? line('#d3af72', 1, 'M27 165H327') + path(color, 'M15 175H18V204H15Z') : '') +
      path(color, `M328 13H343V28ZM9 ${height - 29}V${height - 14}H24Z`),
  )
}

/** A letter not opened yet: whose wax is on it says who wrote. */
export function envelope(party: Party) {
  return svg(
    118,
    84,
    path('#e3bc78', 'M7 9H115V82H7Z') +
      path(cream, 'M3 4H111V77H3Z', 3) +
      line('#d3af72', 2, 'M4 76 44 42M110 76 70 42') +
      path('#f6dda7', 'M3 4H111L62 47Q57 51 52 47Z', 3) +
      path(stock[party], 'M9 68H31V71H9ZM9 62H24V65H9Z') +
      seal(party).replace('<svg', '<svg x="35" y="21" width="44" height="44"'),
  )
}

// An inked rubber dater. Keep the bindings and frame in one print so
// the number can grow from one to three figures without redrawing it.
export function dater(party: Party) {
  const color = stock[party]
  return svg(
    80,
    62,
    path(cream, 'M4 8H76V59H4Z', 3, color) +
      path(color, 'M5 8H75V26H5Z') +
      line(color, 6, 'M19 3V11M61 3V11') +
      line(cream, 2, 'M19 5V11M61 5V11') +
      line(color, 1, 'M9 31V54H71V31'),
  )
}
