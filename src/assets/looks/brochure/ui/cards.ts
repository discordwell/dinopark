import { brick, cream, dot, glass, gold, lemon, line, mint, navy, orange, path, red, sea, svg, teal } from './print.ts'

// Small travel prints. A cut-paper shoreline runs across the whole set.
const palm =
  path(navy, 'M8 140Q27 110 19 61Q31 100 21 140Z') +
  path(sea, 'M21 65Q-8 61-13 87L-1 78 1 72 2 77ZM20 64Q2 42-13 53L-4 60 4 57 2 60ZM19 65Q37 46 54 65L39 62 36 59 35 63Z') +
  path(navy, 'M20 62Q5 37-4 41L3 51 9 51 8 55ZM20 64Q23 42 44 43L35 49 31 48 31 53ZM19 63Q45 61 44 86L37 77 37 72 34 75ZM21 63Q4 69 9 92L14 84 13 79 16 80Z')
const farPalm = '<g transform="translate(220 10) scale(-.72 .83)">' + palm + '</g>'
const shore =
  path(navy, 'M0 114 17 119 23 113 29 121 41 117 38 123 83 134 144 132 185 120 179 113 194 117 199 107 205 114 216 104V136H0Z') +
  path(sea, 'M0 120 28 130 24 121 53 136H0ZM166 136 206 120 200 131 216 122V136Z')
/** `front`: drawn over the shore, on a print with no palm at its right. */
function panel(sky: string, art: string, quiet = false, front = '') {
  return svg(216, 136,
    path(sky, 'M0 0H216V136H0Z') +
    dot(quiet ? '#ffe2ad' : lemon, 171, 50, 36) +
    path(cream, 'M0 20H29L43 26H12L7 29H0ZM12 14H51L62 19H22ZM176 32H216V38H159ZM196 23H216V28H187Z') +
    path(quiet ? '#62909a' : glass, 'M0 82 29 69 62 63 87 70 122 54 143 34 160 34 176 56 216 75V105H0Z') +
    path(quiet ? '#a6c3bf' : mint, 'M143 34H160L176 56 210 73 165 61 151 43 156 59Z') +
    path(sea, 'M0 64 36 72 58 82 86 77 145 87 178 66 199 63 216 57V106H0Z') +
    path(quiet ? '#769da1' : teal, 'M0 94H216V136H0Z') +
    path(quiet ? '#badbd3' : cream, 'M4 104 64 101 61 104ZM138 99H208L170 102ZM150 110H195L179 113H152ZM20 114H99L46 118Z') +
    (quiet ? '<g transform="translate(-6 22) scale(.82 .93)">' + palm + '</g>' : palm) +
    (front ? '' : farPalm) + art + shore + front)
}
const glints = path(cream, 'M39 25 41 33 48 35 41 37 39 45 37 37 30 35 37 33ZM174 66 176 73 184 75 176 77 174 84 172 77 165 75 172 73Z')
const foot = path(navy, 'M-10-2Q-10 3-4 6L-5 14H5L4 6Q10 3 10-2L17-11 7-9 0-19-5-9-17-11Z')
const shade = path(navy, 'M28 118 116 110 190 119 120 128Z')

function stack(x: number, y: number, count: number) {
  const coin = path(gold, 'M-22 0Q0-10 22 0V8Q0 18-22 8Z', 2.3) +
    path(orange, 'M7 5 21 1V7L7 11Z') + path(lemon, 'M-16 4H-9V10H-16Z') +
    path(lemon, 'M-22 0Q0-11 22 0Q0 10-22 0', 1.6)
  return Array.from({ length: count }, (_, i) => `<g transform="translate(${x} ${y - 8*i})">${coin}</g>`).join('')
}

const funded = panel(teal,
  shade + stack(76, 107, 5) + stack(139, 106, 8) +
  dot(orange, 93, 60, 40, 3) + dot(gold, 89, 57, 39, 2.6) +
  dot(lemon, 89, 57, 32, 2.5, orange) +
  '<g transform="translate(89 59) scale(1.5)">' + foot + '</g>' +
  dot('#148363', 112, 97, 22, 3) +
  line(cream, 6, 'M101 97 109 105 125 88') + glints)

const failed = panel('#ffca62',
  shade +
  // Folded quadrants and the same diamond lots as the printed park plan.
  path(cream, 'M32 105 60 52 100 45 132 51 161 44 178 108 128 118 90 109Z', 3) +
  path('#ffda92', 'M90 107 100 47 132 53 128 116Z') +
  path(teal, 'M50 93 63 60 96 53 90 95ZM99 100 104 73 125 77 124 106ZM136 59 157 54 167 93 135 100Z') +
  path(sea, 'M61 80 73 68 87 73 76 86ZM138 80 147 67 159 76 148 89Z') +
  line(cream, 3, 'M56 89 76 93 86 85 148 103') +
  // Send it around again.
  path(red, 'M45 54C43 10 106 2 123 39L132 33 130 60 103 51 112 45C99 23 61 24 54 54Z', 2.6) +
  '<g transform="translate(100 92) rotate(-44)">' +
  path(gold, 'M0 0 20-10H91V10H20Z', 3) +
  path(orange, 'M19 4H86V9H19Z') + path(cream, 'M3 0 21-9V9ZM23-7H72V-4H23Z') +
  path(navy, 'M0 0 12-6V6Z') + path(red, 'M75-10H95V10H75Z', 2) +
  path(mint, 'M70-10H78V10H70Z', 2) + '</g>')

const confetti =
  path(red, 'M20 16 29 19 27 24 18 21ZM60 43 53 48 49 42 56 37ZM185 19 181 30 175 27 178 17ZM174 58 184 52 188 57 179 63Z') +
  path(gold, 'M41 12 47 8 54 17 48 21ZM168 50 161 41 165 38 174 45ZM192 9H202V14H192ZM51 81 59 78 62 85 54 88Z')
const published = panel('#61dcd5',
  confetti +
  '<g transform="rotate(-17 109 73)">' +
  dot(gold, 110, 24, 10, 3) + dot(orange, 110, 24, 5, 2) +
  path(gold, 'M60 95Q75 85 77 61Q80 33 110 30Q142 33 143 61Q145 85 160 95L159 103H60Z', 3.5) +
  path(orange, 'M113 32Q137 35 141 60Q144 87 155 95L121 91Q132 42 113 32Z') +
  path(lemon, 'M89 84 98 84Q92 53 107 35Q84 44 89 84Z') +
  path(orange, 'M61 94Q104 80 159 94L159 103H61Z', 2.4) +
  path(navy, 'M59 100C59 88 161 88 161 100C161 115 59 115 59 100') +
  dot(gold, 110, 107, 11, 2.6) +
  path(red, 'M110 32Q53 7 76 42Q59 51 78 57ZM110 32Q148 1 147 23Q159 33 144 38Z', 3) +
  path(brick, 'M81 46 85 37 109 32ZM112 32 139 20 136 29Z') +
  dot(red, 110, 32, 9, 2.7) + '</g>' +
  line(cream, 4, 'M40 57 50 58M47 74 56 69M163 83 174 82M163 96 171 100') + glints)

function day(x: number) {
  return `<g transform="translate(${x} 60)">` +
    path(cream, 'M-22-34H22V32H-22Z', 2.5) +
    path(red, 'M-21-33H21V-16H-21Z') +
    line(navy, 4.8, 'M-11-41V-28M11-41V-28') +
    line(orange, 3, 'M0-9V-5M0 22V26M-17 8H-13M13 8H17M-12-4-9-1M9 17 12 20M-12 20-9 17M9-1 12-4') +
    dot(gold, 0, 8, 10) + '</g>'
}
const bridge = panel('#87dbd4',
  shade + '<g transform="rotate(-6 108 70)">' + day(64) + day(108) + day(152) + '</g>' +
  stack(65, 110, 2) + stack(151, 109, 2) +
  dot('#148363', 108, 106, 17, 2.8) + line(cream, 5, 'M108 97V115M99 106H117'))

const sold = panel('#8ddbd4',
  // A suit sleeve and a lab cuff. Leave air between the key and the receiving hand.
  path('#ffa66e', 'M49 39 82 19 117 21 132 43Q132 53 122 52L113 43 95 46 83 58 51 64Z', 2.5) +
  path(cream, 'M0 19 47 29 62 65 0 85Z', 3) +
  path(teal, 'M33 27 45 30 58 64 46 69Z') + dot(gold, 42, 42, 4, 1.5) +
  '<g transform="translate(108 51) rotate(26) scale(.89)">' +
  path(gold, 'M-5 13H5V28H14V36H6V40H14V48H-5Z', 2.5) +
  dot(gold, 0, 0, 19, 2.5) + dot(glass, 0, 0, 10, 2) + '</g>' +
  path('#ffa66e', 'M64 39 88 33 109 35Q114 42 107 46L88 47 77 56', 2.5) +
  path('#b95b39', 'M173 85 146 77 123 87Q113 92 120 99L97 107 70 99Q55 96 60 106L96 124 161 118Z', 2.6) +
  path('#e48951', 'M161 93 138 86 110 94Q101 99 108 104L130 101 142 106 155 104') +
  line(navy, 2.2, 'M151 83 137 83 110 94Q100 100 109 105L130 102') +
  path(cream, 'M146 121 157 78 190 85 180 125Z', 2.6) +
  path(navy, 'M166 128 175 77 216 82V136Z') + dot(gold, 185, 90, 3))

const contain = panel('#b6d8d1',
  // The headline in profile behind closed, paired leaves.
  path(orange, 'M35 94 54 53 90 22 105 17 117 26 151 26 166 36 171 48 164 63 143 68 115 65 93 96Z', 3) +
  path(brick, 'M41 94 74 63 102 58 127 59 95 88Z') +
  path('#3f293d', 'M55 54 68 42 74 70 60 82ZM76 36 86 28 91 57 81 59ZM92 24 103 18 117 27 105 42 99 37Z') +
  path(gold, 'M116 40 125 29 150 29 161 38Z') +
  dot(navy, 109, 32, 4, 1.7, gold) + dot(navy, 158, 43, 2.5) +
  path(cream, 'M108 51 168 51 161 61 121 60Z') +
  line(navy, 3, 'M108 48 168 52') +
  path('#a6c3bf', 'M37 74H179V115H37Z') +
  path(navy, 'M37 73H179V81H37ZM37 101H179V110H37ZM51 78H58V121H51ZM76 78H83V121H76ZM133 78H140V121H133ZM158 78H165V121H158Z') +
  path(sea, 'M37 112H179V138H37Z', 3) +
  path(cream, 'M26 62H46V128H26ZM170 62H190V128H170ZM96 74H120V136H96Z', 3) +
  path(gold, 'M23 56H49V67H23ZM167 56H193V67H167Z', 3) +
  line(navy, 7, 'M96 92V80A12 12 0 0 1 120 80V92') +
  path(gold, 'M86 88H130V122H86Z', 3) +
  dot(navy, 108, 102, 5) + path(navy, 'M107 101 104 114H112L109 101Z'), true)

const escape = panel('#a4c6c8',
  path(sea, 'M18 131 73 110 155 110 193 129Z', 2) +
  path(cream, 'M65 119Q104 110 149 119Q100 129 65 119M82 119Q108 123 133 119Q103 116 82 119') +
  '<g transform="translate(18 -2) rotate(-9 111 55)">' +
  line(navy, 3.7, 'M49 20H189M120 15V40M98 67 90 86M141 69 135 86M81 86H155L163 82') +
  path(cream, 'M20 27 32 28 43 44 82 49 95 34H129Q147 34 166 59L165 69 150 77H94L75 61 32 53Z', 3) +
  path(red, 'M24 30 31 30 44 46 82 51 96 36H124L116 45H88L76 59 33 51ZM86 63 163 63 163 68 149 75H95Z') +
  path(navy, 'M93 42H114V60H87ZM120 39H137L158 60H120Z') +
  path(glass, 'M122 40H136L148 52H122ZM94 44H111V50H93Z') +
  line(cream, 2.5, 'M130 38 138 61M102 43V61') +
  dot(gold, 107, 69, 5) +
  dot(navy, 33, 45, 4) + line(navy, 3, 'M23 52 43 38M26 35 40 55') + '</g>' +
  line(cream, 2.3, 'M46 103 81 99M140 97 181 102M151 104 163 106'), true)

// Out by the town's gate on foot (R223, 2026-12-22): its two leaves shut behind, the road coming down out of it over the
// shore, and somebody walking off it into the light. No palm at the right, which stood through the walker.
const steel = '#62909a', pale = '#a6c3bf', dusk = '#badbd3'
const road =
  path(navy, 'M38 112H106L218 121V138H98Z') +
  path(dusk, 'M45 114.5H104L218 125V138H106Z') +
  path(cream, 'M84 116 94 117 108 121 97 120.5ZM122 122 138 125 158 131 141 129Z')
const wall =
  path(sea, 'M-4 52H20V110H-4ZM122 52H143L149 58V110H122Z', 3) +
  path(steel, 'M-4 52H20V58H-4ZM122 52H142L147 58H122Z')
const leaf = (x: number) =>
  path(steel, `M${x} 34H${x + 36}V109H${x}Z`, 2.6) +
  line(navy, 7.5, `M${x + 4} 40 ${x + 32} 104M${x + 32} 40 ${x + 4} 104`) +
  line(cream, 3.6, `M${x + 4} 40 ${x + 32} 104M${x + 32} 40 ${x + 4} 104`) +
  path(navy, `M${x} 65H${x + 36}V79H${x}Z`) +
  path(gold, `M${x + 2} 77 ${x + 9} 67H${x + 17}L${x + 10} 77ZM${x + 20} 77 ${x + 27} 67H${x + 35}L${x + 28} 77Z`)
const pier = (x: number) =>
  path(cream, `M${x} 20H${x + 23}V113H${x}Z`, 3.2) +
  path(pale, `M${x + 15} 21H${x + 21}V98H${x + 15}Z`) +
  path(navy, `M${x} 97H${x + 23}V113H${x}Z`) +
  path(gold, `M${x + 1} 111 ${x + 9} 99H${x + 17}L${x + 9} 111Z`) +
  path(gold, `M${x - 3} 11H${x + 26}V22H${x - 3}Z`, 3)
const gateway =
  leaf(35) + leaf(71) +
  line(navy, 4, 'M71 33V109') + path(navy, 'M35 107H107V114H35Z') +
  path(navy, 'M33 22H109V37H33Z') + path(steel, 'M34 24H108V29H34Z') +
  pier(14) + pier(105)
const walker = '<g transform="translate(-9 -1)">' +
  path(sea, 'M176 125 200 123 178 130 140 133Z') +
  line(navy, 8, 'M184 98 177 110 166 116') + line(navy, 5, 'M165 116 163 122') +
  line(navy, 8, 'M187 98 195 109 194 121') + line(navy, 5, 'M194 122.5H202') +
  line(navy, 7.4, 'M181 82 173 90 175 98') +
  path(red, 'M179 78Q186 73 193 79L194 101H178Z', 2.8) +
  line(navy, 7.8, 'M188 83 195 92 203 90') + line(red, 3.2, 'M188 83 195 92 201 90.6') +
  dot('#ffa66e', 188.5, 68.5, 6.2, 2.6) +
  path(navy, 'M181 69Q180 60 189 60Q195 60 196 65L188 66.5 185.5 72Z') + '</g>'
const town = panel('#a4c6c8', wall + gateway, true, road + walker)

// Down in the town (R355): its street in the rain, a window here and there, the first lamp, and under it whoever of his men is alive, each by the hat he is
// known by (../detail.ts), in the places he found them in; and himself, coming into its light. With nobody left the lamp burns over an empty street and a door stands open.
const wet = '#2c5863', wall2 = '#1f4650', wallLit = '#8f8a66', roofInk = '#16343d', mist = '#4b7f88', pool = '#d9b568'
const house = (x: number, y: number, w: number, h: number, lit: readonly (readonly [number, number])[], face = wall2) =>
  path(face, `M${x} ${y}H${x + w}V${y + h}H${x}Z`, 2) + path(roofInk, `M${x - 4} ${y + 1}L${x + w / 2} ${y - w * 0.42}L${x + w + 4} ${y + 1}Z`, 2) +
  lit.map(([u, v]) => path(gold, `M${x + u} ${y + v}h7v9h-7Z`, 1.6) + path(roofInk, `M${x + u - 4} ${y + v}h3v9h-3ZM${x + u + 8} ${y + v}h3v9h-3Z`)).join('')
const hats = [gold, red, mint, '#2989ed', '#c85daa', cream] as const
/** One of them, his feet at `x, y`. */
const stands = (m: number, x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">` +
  path(navy, 'M-5.4-20Q0-24 5.4-20L6-9 3.6-8.6 3.8 0H.6L0-8-.6 0H-3.8L-3.6-8.6-6-9Z') + line(navy, 2, 'M-5-8 6-15') + dot('#caa277', 0, -24.6, 3.1, 1.2) +
  path(hats[m] ?? cream, 'M-3.8-25.4Q-3.4-29.6 0-29.6T3.8-25.4Z', 1.1) + '</g>'
const places = [[121, 104, 1], [104, 107, 1.06], [139, 103, 0.96], [116, 113, 1.2], [90, 104, 1], [101, 100, 0.86]] as const
const himself = '<g transform="translate(58 131) scale(1.72)">' + path(red, 'M-5.6-19Q0-23.4 5.6-19L6.4-7H-6.4Z', 1.6) + path(navy, 'M-4.4-7.4H4.4L4 0H1L0-6-1 0H-4Z') + line(navy, 2.6, 'M-5.4-17-7.6-8M5.4-17 7.6-8') + dot('#a8794e', 0, -24, 3.3, 1.3) + path(navy, 'M-3.7-23.4Q-4.4-28.6 0-28.6T3.7-23.4L2.4-21.6H-2.4Z') + '</g>'
/** `there`: who stands by the lamp, by roster place. */
export const street = (there: readonly number[]): string => svg(216, 136,
  path(wet, 'M0 0H216V136H0Z') + path(mist, 'M0 52Q50 44 108 50T216 46V84H0Z') + path(wall2, 'M0 66Q40 56 84 64T216 58V136H0Z') +
  house(70, 62, 24, 22, [[8, 6]]) + house(146, 58, 26, 26, [[5, 5]]) +
  // The street, and the lamp's light on it.
  path('#6d6a53', 'M88 84H140L216 126V136H0V120Z') + `<ellipse cx="116" cy="106" rx="66" ry="17" fill="${pool}" opacity=".62"/><ellipse cx="118" cy="105" rx="38" ry="9.5" fill="${cream}" opacity=".5"/>` +
  house(-14, 44, 50, 66, [[30, 14]], '#2a5059') + house(176, 40, 56, 70, there.length === 0 ? [[8, 14]] : [[8, 14], [8, 40]], wallLit) +
  (there.length === 0 ? path(cream, 'M187 81h13v29h-13Z', 2) + path(cream, 'M187 110H200L186 124H158Z') : '') +
  `<circle cx="154" cy="35" r="30" fill="${lemon}" opacity=".16"/><circle cx="154" cy="35" r="17" fill="${lemon}" opacity=".3"/>` +
  line(navy, 3.6, 'M154 108V42') + path(navy, 'M149 108H159L161 113H147Z') + path(lemon, 'M149 30H159L157 42H151Z', 2) + path(navy, 'M146 30 154 23 162 30Z') +
  [...there].filter((m) => places[m] !== undefined).sort((a, b) => places[a]![1] - places[b]![1]).map((m) => { const [x, y, k] = places[m]!; return stands(m, x, y, k) }).join('') + himself +
  line('#9fc4c4', 0.8, 'M20 8 17 20M48 22 45 34M83 6 80 18M112 26 109 38M138 9 135 21M171 20 168 32M199 8 196 20M31 52 28 64M66 40 63 52M128 58 125 70M183 60 180 72M14 88 11 100M74 92 71 104M168 96 165 108M205 92 202 104'))

export const cards = {
  demoDay: { passed: funded, failed },
  ipo: { public: published, bridge, sold },
  /** `town`: escaped on foot, through the town's gate (the map's night). */
  ending: { contain, escape, town },
}
