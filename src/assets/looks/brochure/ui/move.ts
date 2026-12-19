// Kept out of the catalogue and the current cards. Import this module only
// when the move is enabled and its first letter has actually arrived.
import { seal } from './letters.ts'
import {
  brick,
  cream,
  dot,
  glass,
  gold,
  lemon,
  line,
  mint,
  navy,
  orange,
  path,
  red,
  sea,
  svg,
  teal,
} from './print.ts'

const group = (transform: string, art: string) => '<g transform="' + transform + '">' + art + '</g>'
const pair = (art: string) => art + group('translate(216 0) scale(-1 1)', art)
const frame = (sky: string, art: string) =>
  svg(
    216,
    136,
    path(sky, 'M0 0H216V136H0Z') +
      art +
      line(navy, 3, 'M1 1H215V135H1Z') +
      line(cream, 1.4, 'M4 15V4H15M201 4H212V15M4 121V132H15M201 132H212V121'),
  )
const gloss = path(cream, 'M0-9 2-2 8 0 2 2 0 9-2 2-8 0-2-2Z')
const sparkle = (x: number, y: number) => group('translate(' + x + ' ' + y + ')', gloss)
const cloud = path(cream, 'M0 25H21L28 20H55L70 26H50L42 30H0ZM151 37H216V29H190L182 33H162Z')
function impression(party: 'ministry' | 'tourism', size: number) {
  return seal(party).replace('<svg ', '<svg width="' + size + '" height="' + size + '" ')
}

function trophy() {
  const laurel = Array.from({ length: 7 }, (_, i) =>
    group(
      'rotate(' + (-8 - i * 12) + ' 108 48)',
      path('#1a7665', 'M34 47Q19 46 13 29Q29 31 34 47ZM35 47Q33 31 47 26Q46 42 35 47Z', 1, sea),
    ),
  ).join('')
  return frame(
    '#87ded4',
    dot(cream, 108, 65, 56) +
      pair(line(sea, 2.5, 'M97 118Q29 105 34 47') + laurel) +
      path(navy, 'M45 125 95 116 179 124 147 130H74Z') +
      pair(path(gold, 'M73 30H49Q45 68 85 71L83 62Q58 60 58 39H74Z', 3)) +
      path(gold, 'M96 75H120L114 86V94L132 103V110H84V103L102 94V86Z', 3) +
      path(orange, 'M100 82H116L113 90H103ZM110 93L127 103H110Z') +
      path(gold, 'M67 23H149Q148 79 108 86Q68 79 67 23Z', 3) +
      path(orange, 'M127 30H146Q143 73 108 84Q132 68 127 30Z') +
      path(lemon, 'M75 28H87Q85 53 99 75Q79 66 75 28Z') +
      path(gold, 'M63 17H153V28H63Z', 3) +
      line(lemon, 3, 'M69 21H134') +
      dot(sea, 108, 54, 22, 2, navy) +
      line(mint, 1.6, 'M88 54H128M92 42Q108 51 124 42M92 66Q108 57 124 66M108 34Q85 55 108 74Q131 54 108 34') +
      path(cream, 'M98 47L108 39H114V61H119V68H98V61H104V50L100 53Z', 2) +
      path(navy, 'M77 104H139L145 122H71Z') +
      path(gold, 'M84 108H132L134 118H82Z') +
      path(navy, 'M103 114 99 110 106 112 108 108 110 112 117 110 113 114 111 118H105Z') +
      path(
        red,
        'M20 11 29 13 26 20 19 18ZM165 14 171 9 176 16 171 20ZM192 91 202 87 204 93 195 97ZM21 93 28 89 32 95 26 101Z',
      ) +
      sparkle(64, 22) +
      sparkle(143, 49) +
      sparkle(188, 62),
  )
}

function shut() {
  const bars = Array.from({ length: 6 }, (_, i) => line(navy, 4, 'M' + (43 + 11 * i) + ' 55v53')).join('')
  return frame(
    '#8acfc8',
    cloud +
      dot('#ffe4a5', 65, 35, 20) +
      path('#509c86', 'M0 57L20 44 44 72 60 56 86 70 157 45 172 54 195 41 216 47V124H0Z') +
      path(sea, 'M0 74L63 82 94 76 125 85 174 70 216 65V122H0Z') +
      path('#dca677', 'M0 104H216V136H0Z') +
      path(cream, 'M89 85H127L165 136H50Z') +
      pair(
        bars +
          line(navy, 6, 'M33 63H105V110H33M38 94H105') +
          path(cream, 'M13 50H39V111H13Z', 3) +
          path('#de9863', 'M30 51H38V109H30Z') +
          path(brick, 'M8 38H45V52H8ZM8 99H43V114H8Z', 3) +
          path(navy, 'M0 95L13 103 17 117 37 113 46 123 53 119 60 136H0Z'),
      ) +
      path(brick, 'M26 50V34Q108-3 190 34V50Q108 17 26 50Z', 3) +
      line(gold, 3, 'M36 39Q108 10 180 39') +
      dot(gold, 108, 28, 24, 3) +
      path(
        navy,
        'M86 29Q96 34 101 28Q105 24 112 28L114 16Q115 11 121 15L126 19Q126 23 119 21L118 34 114 41H110L109 36 104 41H99L100 35Z',
      ) +
      dot(cream, 119, 17, 1.25) +
      pair(
        line(navy, 10, 'M29 64L112 93') +
          line('#b6cfd1', 5, 'M29 64L112 93') +
          Array.from({ length: 6 }, (_, i) =>
            group('translate(' + (36 + i * 12) + ' ' + (66 + i * 4.2) + ') rotate(19)', line(navy, 2, 'M0-4V4')),
          ).join(''),
      ) +
      line(navy, 13, 'M91 88V77C91 52 125 52 125 77V88') +
      line(cream, 6, 'M91 88V77C91 52 125 52 125 77V88') +
      path(gold, 'M82 81H134V119H82Z', 4) +
      path(orange, 'M122 84H132V117H84V112H122Z') +
      dot(navy, 108, 96, 7) +
      path(navy, 'M105 97H111L113 110H103Z'),
  )
}

// Twelve numbered leaves. The month is elapsed whole months, so all
// twelve are clear on receipt and all twelve are struck at the deadline.
const numerals = [
  'M1 0H6L7 2V9L6 11H1L0 9V2Z',
  'M0 3L4 0V11M1 11H7',
  'M0 2L2 0H6L7 2V4L0 11H7',
  'M0 0H7L3 5Q8 5 7 9L6 11H0',
  'M5 11V0L0 7H7',
  'M7 0H0V5H5L7 7V9L5 11H0',
  'M6 0Q0 0 0 7V9L2 11H5L7 9V7L5 5H0',
  'M0 0H7L2 11',
  'M1 0H6L7 2V4L5 5L7 7V9L6 11H1L0 9V7L2 5L0 4V2ZM2 5H5',
  'M7 5H2L0 3V1L2 0H6L7 2V6Q7 11 1 11',
]
function leaves(month: number) {
  const elapsed = Number.isFinite(month) ? Math.min(12, Math.max(0, Math.floor(month))) : 0
  const cells = Array.from({ length: 12 }, (_, i) => {
    const x = (i % 4) * 30,
      y = Math.floor(i / 4) * 24
    const digits = String(i + 1)
      .split('')
      .map((d, j) => group('translate(' + j * 10 + ' 0)', line(navy, 2.35, numerals[+d]!)))
      .join('')
    return group(
      'translate(' + (7 + x) + ' ' + (29 + y) + ')',
      path(i < elapsed ? '#e7cfa1' : i === elapsed ? lemon : '#fffbec', 'M0 0H27V21H0Z', 1, '#bc9564') +
        group('translate(' + (i < 9 ? 10 : 5) + ' 5)', digits) +
        (i < elapsed ? line(brick, 3.6, 'M3 19L24 2') : ''),
    )
  }).join('')
  return (
    path(cream, 'M2 8H130V106H2Z', 3) +
    path(brick, 'M3 9H129V25H3Z') +
    line(navy, 7, 'M22 5V16M110 5V16') +
    line(cream, 2.6, 'M22 4V15M110 4V15') +
    line(cream, 2, 'M46 17H86') +
    cells
  )
}

export function calendar(month: number) {
  return svg(132, 108, leaves(month))
}

function notice(month: number) {
  return frame(
    '#ffcb80',
    group(
      'rotate(-9 64 70)',
      path('#d58c56', 'M21 15H123V125H21Z') +
        path(cream, 'M18 12H96L120 35V121H18Z', 2.6) +
        path('#f0d4a4', 'M96 13V35H119Z', 2) +
        path(brick, 'M37 16H58V81L47 75 37 81Z') +
        group('translate(20 17)', impression('ministry', 54)) +
        line(sea, 3, 'M30 93H93M30 101H78M30 109H54'),
    ) + group('translate(76 17)', leaves(month)),
  )
}

const caseArt =
  path('#a55c40', 'M-7-8V-13H7V-8', 3) +
  path('#a55c40', 'M-17-8H17V14H-17Z', 2.4) +
  path('#dc9252', 'M-17-8H17V1L0 5-17 1Z', 2) +
  path(gold, 'M-3 0H3V7H-3Z', 1.7)
export const lobbyIcon = svg(
  36,
  36,
  group('translate(16 21) scale(.82)', caseArt) +
    dot(gold, 25, 11, 9, 1.9) +
    line(navy, 1.9, 'M28 7H23Q19 10 24 11H26Q31 13 27 15H22M25 5V17'),
)

function lobby() {
  const suit =
    path(navy, 'M5 136L10 98Q11 85 32 82L59 78 83 88 101 136Z') +
    path(cream, 'M42 81L57 119 70 83 61 77Z') +
    path(red, 'M53 90L58 85 63 90 60 95 65 107 57 119 53 107 56 95Z') +
    path(glass, 'M35 80L53 126 28 102 35 97 24 94ZM68 82L59 130 82 103 75 97 82 92Z')
  return frame(
    '#8ed7d2',
    dot(lemon, 176, 31, 23) +
      cloud +
      path(cream, 'M76 55H171V119H76Z') +
      path(sea, 'M66 55L123 22 182 55V60H66ZM73 112H174V120H73Z', 2.4) +
      dot(cream, 123, 46, 6) +
      line('#c89d69', 7, 'M86 66V109M104 66V109M123 66V109M142 66V109M160 66V109') +
      line(navy, 3, 'M76 64H172M76 111H172') +
      suit +
      path('#9f583a', 'M37 82L38 64Q31 59 35 52L38 34 65 38 68 55 74 62 68 65Q67 81 57 79L56 88Z', 2.6) +
      path(navy, 'M38 73Q26 64 27 48Q31 20 70 32L74 46 49 43 46 60 39 56Z') +
      line(navy, 2.5, 'M43 54H66M57 54V61H66V54M65 71H60') +
      group('translate(218 9) scale(-.94 .94)', suit) +
      path('#6f3935', 'M137 85Q142 68 137 55Q139 32 164 35Q194 38 189 71L197 90 166 83Z', 2.6) +
      path('#ffb375', 'M154 84L154 76Q145 76 145 67L139 64 145 56 148 48 170 53 167 82 160 91Z', 2.6) +
      path('#6f3935', 'M146 47Q163 70 172 60L175 44Z') +
      dot(navy, 150, 60, 2) +
      line(navy, 2, 'M147 70L151 69') +
      dot(gold, 166, 69, 3) +
      path(cream, 'M77 9H135V33H98L81 45 85 33H77Z', 2.8) +
      line(sea, 3, 'M87 17H123M87 25H112') +
      group('translate(108 111) scale(1.55)', caseArt) +
      dot(gold, 128, 111, 16, 2.6) +
      line(navy, 3, 'M134 104H124Q118 109 126 111H130Q137 113 132 118H122M128 101V121'),
  )
}

function lease() {
  const grid = Array.from({ length: 9 }, (_, i) =>
    line('#6ebcb4', 1, 'M' + i * 24 + ' 0V136M0 ' + i * 24 + 'H216'),
  ).join('')
  const rose = Array.from({ length: 4 }, (_, i) =>
    group('rotate(' + 90 * i + ')', path(cream, 'M-5 0L0-25 5 0Z', 1.4) + path(navy, 'M0-25L5 0H0Z')),
  ).join('')
  return frame(
    mint,
    grid +
      path('#63c6c2', 'M0 97L57 86 86 95 126 86 165 92 216 83V136H0Z') +
      path(cream, 'M0 100L57 89 86 98 126 89 165 95 216 86L216 90 165 99 126 93 86 102 57 93 0 104Z') +
      group('translate(33 34)', dot(teal, 0, 0, 16, 1.6, sea) + rose + dot(gold, 0, 0, 4, 1.7)) +
      path(teal, 'M65 51Q66 37 98 34L120 37Q149 31 152 55Q143 73 112 70L84 68Z', 2, cream) +
      path(
        cream,
        'M74 51Q80 44 89 45L97 41 103 43 118 38Q132 39 142 51L133 55 125 54 119 59 110 55 101 56Q92 65 86 61Z',
        1.7,
        sea,
      ) +
      path('#69ac50', 'M82 50L94 45 104 47 118 42 133 49 115 50 99 55Z') +
      path(
        sea,
        'M101 53Q109 43 105 28Q113 40 107 52ZM106 29Q97 26 91 34Q92 23 102 24Q96 19 91 21Q99 12 106 23Q109 13 121 18L110 25Q122 22 123 33Q115 28 108 28L116 37Z',
      ) +
      line(cream, 2, 'M54 52H60M121 75H135M46 68H61M71 39H76') +
      line(navy, 2.5, 'M16 117L22 112M29 106L36 100M43 96L51 90M59 86L68 83M76 81L84 78M90 73L94 68') +
      path(cream, 'M0 124L56 113 85 120 123 110 168 118 216 107V136H0Z') +
      path(red, 'M165 0H193V96H165Z', 2) +
      line(gold, 3, 'M171 0V66M187 0V66') +
      path(brick, 'M162 77L143 122 162 113 169 128 179 89 192 128 198 113 213 118 195 75Z', 2) +
      group('translate(148 39)', impression('tourism', 62)),
  )
}

function resort() {
  const palm =
    path(navy, 'M2 111Q22 92 18 54Q28 93 14 111Z') +
    path(
      sea,
      'M18 59Q5 44-9 58L1 60 6 56 5 61 15 61Q-1 67 0 84L11 74 10 70 15 72 20 62Q26 78 37 80L33 67 29 66 31 63 22 59Q37 54 49 65Q42 46 22 55Q23 40 38 36Q21 32 18 51Q11 34-6 38L5 47 10 46 9 50Z',
    )
  const balcony =
    path(cream, 'M48 58H88V94H48Z', 2) +
    path(red, 'M42 61L52 49H88V61Z', 2) +
    line(glass, 5, 'M54 68H86M54 79H86M54 89H86') +
    line(cream, 2, 'M61 63V92M74 63V92')
  return frame(
    '#7dded9',
    dot('#ffde73', 153, 38, 31) +
      cloud +
      path(teal, 'M0 83H216V136H0Z') +
      path(sea, 'M0 86L27 77 67 87 90 83 121 91 161 80 179 84 202 73 216 79V99H0Z') +
      pair(balcony) +
      path(cream, 'M84 95V38H94V30H101V22H115V30H122V38H132V95Z', 2.6) +
      line(orange, 3, 'M91 42V91M125 42V91') +
      path(red, 'M108 22V9L127 13 108 17Z', 1.6) +
      Array.from({ length: 4 }, (_, i) => line(glass, 4, 'M99 ' + (44 + 8 * i) + 'h18')).join('') +
      path(navy, 'M99 95V83Q108 66 117 83V95Z') +
      pair(path(gold, 'M0 100L63 91 108 94V101H0Z') + group('translate(16 29) scale(.63)', palm)) +
      path(glass, 'M0 105H216V136H0Z') +
      path(teal, 'M0 132L45 114H91L81 119 159 117 203 128 84 127 28 136Z') +
      path(cream, 'M25 111H87L56 115H34ZM89 107H144L130 110H83ZM41 125H76L53 128ZM131 128H177L163 131H124Z') +
      path(lemon, 'M113 116H144L132 119H106ZM94 122H123L111 125H86Z') +
      group(
        'translate(175 98)',
        path(cream, 'M-18 6H20L10 14H-11Z', 2) +
          path(cream, 'M0 2H16L0-27Z', 2) +
          path(gold, 'M-4 2H-15L-4-18Z', 1.5),
      ) +
      path(navy, 'M46 27Q54 26 57 31Q60 25 68 24L57 35ZM68 14L75 17 83 11 76 21Z') +
      group('translate(-9 -16) scale(1.25)', palm) +
      group('translate(80 116) scale(.68)', gloss) +
      group('translate(137 124) scale(.43)', gloss),
  )
}

export type MovePrint = 'first' | 'shut' | 'notice' | 'lobby' | 'lease' | 'resort'
export function movePicture(print: MovePrint, month = 0) {
  return { first: trophy, shut, notice, lobby, lease, resort }[print](month)
}
