import { cream, dot, glass, gold, lemon, line, mint, navy, path, red, sea, svg, teal } from './print.ts'

// The shirt, skin, hair and straps come from person.detail, in the same order.
// Work at 100 units so one unit is nearly one pixel in the station window.
const pen = '#211e2a', lip = '#632e32', signal = '#ff1506'
const rays = 'M50 60 4 34 10 24ZM50 60 22 10 35 4ZM50 60 61 3 74 8ZM50 60 90 23 96 34ZM50 60 98 52 96 65ZM50 60 3 62 2 48Z'
const rim = (ink: string, weight: number) => dot('none', 50, 50, 50 - weight / 2, weight, ink)
const reverse = (art: string) => `<g transform="translate(100) scale(-1 1)">${art}</g>`

// Print the jacket in three cuts. Keep the chevrons, shoulder webbing,
// white name strip and little star shield in the same places on each cut.
const shoulders = {
  broad: 'M9 77Q11 68 22 66L37 61H64L83 67Q89 68 91 77A49 49 0 0 1 9 77Z',
  regular: 'M13 82Q14 72 24 69L38 63H64L79 69Q86 72 87 82A49 49 0 0 1 13 82Z',
  slim: 'M18 87Q18 75 29 70L40 65H62L75 71Q82 75 82 87A49 49 0 0 1 18 87Z',
}
const badge =
  path(cream, 'M55 82H67V86H55Z') +
  path(gold, 'M34 81 40 80 46 81V85Q46 90 40 93Q34 90 34 85Z') +
  path(navy, 'M40 81 41 84H45L42 86 43 89 40 87 37 89 38 86 35 84H39Z')
function jacket(cut: keyof typeof shoulders, accent: string, neck: string, left = false) {
  return path(sea, shoulders[cut], 2) +
    path(glass, 'M20 80 24 74 32 70 27 76ZM72 72 76 73 81 81 74 77Z') +
    path(navy, 'M24 73 37 66H65L78 74 75 91Q50 106 28 93Z') +
    path(neck, 'M39 53H62V70L54 79 38 69Z', 2) +
    path(accent, 'M24 73 29 70 33 95 28 93ZM72 70 77 73 74 92 69 94ZM37 63 53 78 45 79 33 69ZM64 64 68 70 59 79 55 78Z') +
    line(navy, 2, 'M24 78 31 77M70 77 77 78') +
    (left ? reverse(badge) : badge)
}

/** By day at their work (R410): a keeper's shirt and braces and a kerchief of his own colour. The head over it is the same one; what they carry by night is not there. */
function shirt(cut: keyof typeof shoulders, own: string, neck: string) {
  return path(gold, shoulders[cut], 2) +
    path(neck, 'M39 53H62V70L54 79 38 69Z', 2) +
    path(own, 'M36 62 53 78 45 82 30 70ZM65 63 71 70 59 82 54 78ZM50 77H58L56 85H51Z', 1.6) +
    path(sea, 'M23 74 30 71 35 95 28 93ZM72 71 79 74 74 92 67 95Z', 1.4)
}

function radio(top: number) {
  return line(pen, 3, `M21 68 15 ${top}`) +
    line('#9aa6ac', 1, `M21 67 15 ${top}`) +
    path('#282839', 'M14 67 26 65 29 92 18 84Z', 2) +
    path('#697983', 'M14 67 26 65 26 68 17 69 18 81Z') +
    path(gold, 'M18 71 24 70 25 73 18 74Z')
}

// Two pinpoints of paper in the pupils, like the advisor behind the lenses.
function eyes(whites: string, x: number, y: number, u: number, v: number) {
  return path(cream, whites) + dot(pen, x, y, 3.3) + dot(pen, u, v, 3.1) +
    line(cream, 1.8, `M${x + 1} ${y - 1}h.1M${u + 1} ${v - 1}h.1`)
}

/** `work`: by day, as a keeper. */
function okafor(work = false) {
  const skin = '#925034', hair = '#291e28', shade = '#5e302c'
  return (work ? shirt('broad', cream, shade) : jacket('broad', gold, shade) + radio(37)) +
    path(hair, 'M26 24H76L74 49 32 55Z') +
    path(skin, 'M32 45 37 25 73 21 76 48 72 63Q70 70 60 71L44 67 34 57C21 57 20 36 32 45Z', 2) +
    path(shade, 'M32 46 36 26 72 22 74 30 45 36Q33 55 53 69L44 66 34 56C23 56 21 38 32 46M54 45 63 51 61 54H53Z') +
    path('#c17348', 'M40 48Q45 50 52 48L44 53ZM64 48 75 44 72 54 67 53ZM49 35 70 30 72 34ZM53 65H64Q60 69 53 65') +
    eyes('M38 45Q44 37 53 44Q47 50 38 45M61 43Q67 36 73 42Q68 49 61 43', 46, 44, 67, 43) +
    line(hair, 3, 'M38 39Q43 35 52 37M62 36 68 34 72 35') +
    line(pen, 1.7, 'M27 48Q29 46 31 51M58 45Q59 49 63 50Q63 54 55 53') +
    path(pen, 'M44 56Q57 60 68 55Q59 72 44 56') +
    path(cream, 'M47 57Q57 60 66 56L63 60Q56 63 50 60Z') +
    // Flat, swept crown with a dark badge over the temple.
    path(gold, 'M27 38C16 37 13 24 27 18Q47 9 65 9Q80 9 78 21L74 26 35 33Z', 2.4) +
    path(lemon, 'M23 26Q30 16 68 11L52 17Z') +
    path('#f27d24', 'M23 35Q38 27 57 26L35 32 28 37Z') +
    path(navy, 'M56 19 68 17 69 28 58 30Z') + path(cream, 'M59 21 66 20 65 25 61 26Z')
}

function reyes(work = false) {
  const skin = '#cb8156', hair = '#362434', shade = '#914639'
  return (work ? shirt : jacket)('slim', red, shade) +
    path(hair, 'M30 27 69 23 75 44 34 60 29 65Q23 62 22 55L19 57Q19 39 30 27Z', 2) +
    path(skin, 'M35 45 39 25 72 27 74 47Q74 59 62 69Q58 73 51 68L37 57C25 58 22 37 35 45Z', 2) +
    path(shade, 'M35 46 38 28H72L73 35 45 38Q34 54 54 70L37 56C28 57 23 39 35 46M55 45 63 53 55 55Z') +
    path('#fcae73', 'M42 50 51 50 48 55 44 54ZM65 49 73 46 70 54H66ZM53 64H61L56 66Z') +
    path(hair, 'M37 42Q45 40 53 45L40 46ZM61 43Q67 38 73 40L72 43Z') +
    eyes('M40 45Q46 39 53 45Q47 51 40 45M62 43Q68 37 72 43Q67 49 62 43', 46, 45, 67, 43) +
    line(hair, 2.4, 'M39 39Q45 36 52 39M62 37Q67 34 71 36') +
    line(lip, 2, 'M30 48Q33 47 33 51M58 46 62 52 58 53M46 56Q53 64 65 56') +
    path(red, 'M26 38 28 21Q30 9 51 8Q69 7 74 22L75 30Z', 2.3) +
    path('#ff8652', 'M34 27Q33 10 56 11Q44 14 43 25Z') +
    path(cream, 'M53 17 65 16 66 23 54 24Z') +
    path(navy, 'M27 34 46 27 75 24 90 28Q89 35 56 36L42 33 27 40Z') +
    path(red, 'M43 31 74 27 87 29Q73 32 56 33Z') +
    line('#ff8652', 1.6, 'M58 31 78 29')
}

function dana(work = false) {
  const skin = '#f3b27c', hair = '#893f2d', shade = '#c66446'
  return (work ? shirt('slim', mint, shade) : jacket('slim', mint, shade, true)) +
    dot(hair, 43, 16, 10, 2) + line(mint, 5, 'M33 21 51 18') +
    path(hair, 'M27 55C15 24 42 22 48 21Q75 18 75 46L60 62Z', 2) +
    path(shade, 'M28 36Q29 25 46 24L36 28 39 29ZM35 17Q36 8 46 8L42 11 44 12ZM55 23Q66 24 69 32Z') +
    (work ? '' : path(mint, 'M70 40Q83 38 76 56H68Z', 2)) +
    path(skin, 'M34 44Q42 44 55 27L70 37 72 52Q70 66 57 72Q44 71 33 56Z', 2) +
    path(shade, 'M35 45Q42 45 55 28L61 33Q32 52 54 71Q42 69 34 56M54 49 61 55 54 56Z') +
    path('#ffdb9b', 'M41 51 49 51 44 55ZM62 50 71 48 68 54Z') +
    eyes('M40 48Q44 39 52 47Q48 53 40 48M60 46Q65 38 70 45Q66 51 60 46', 47, 47, 65, 46) +
    line(hair, 2.2, 'M41 41Q45 37 51 40M60 39Q65 36 69 39M57 48 60 54 57 55') +
    path(hair, 'M38 44Q40 46 43 44L40 48ZM69 44 72 42 70 46Z') +
    line(shade, 1.6, 'M44 52h.1M48 53h.1M64 51h.1M67 50h.1') +
    path(lip, 'M46 57Q55 61 63 57Q55 71 46 57') +
    path(cream, 'M49 59Q55 61 61 59Q56 64 49 59') +
    // An ear where the headset sits by night.
    (work ? path(skin, 'M33 45Q24 41 25 50Q27 59 34 56Z', 2) + line(shade, 1.7, 'M28 48Q31 47 32 52')
      : line(navy, 3, 'M27 44Q23 26 42 21M29 54Q31 64 46 63') +
        path(mint, 'M21 43Q23 39 32 39L36 56Q31 61 24 58Z', 2) +
        path(teal, 'M24 45 29 43 31 55 26 56Z') + line(pen, 5, 'M43 63H47'))
}

function marsh(work = false) {
  const skin = '#e49f79', hair = '#72676b', blue = '#2989ed'
  return (work ? shirt('broad', blue, '#bf6147') : jacket('broad', blue, navy) + radio(51) +
    path(navy, 'M29 60H73V73L53 81 30 73Z') +
    line(glass, 3, 'M33 69 51 76 69 70')) +
    path(hair, 'M26 24H77V54Q76 69 64 72L43 70Q28 66 26 45Z', 2) +
    path(skin, 'M36 28 74 26 76 47Q73 58 61 61L46 57 38 48Q28 49 31 39Z') +
    path('#bf6147', 'M32 30H73L74 35 45 36 40 49 34 45ZM55 42 65 50 56 52Z') +
    eyes('M41 45Q47 38 54 45Q47 50 41 45M62 43Q68 36 74 43Q67 48 62 43', 47, 44, 68, 42) +
    line(hair, 3.4, 'M39 38 45 37 53 39M63 37 70 35 74 35') +
    path(pen, 'M45 55H72Q60 72 45 55') +
    path(cream, 'M50 56H69Q60 64 50 56') +
    path('#ded3bb', 'M37 58Q43 50 55 49L60 52 64 49Q73 48 77 56L70 57 60 54Q51 60 37 58M43 62 55 68 46 66ZM64 65 72 60 68 66Z') +
    line(lip, 1.6, 'M58 44 63 50 59 52M38 45 40 46M38 49 40 48') +
    (work ? '' : line(navy, 4, 'M28 32 38 65')) +
    path(blue, 'M21 32Q20 6 49 6Q77 4 81 27Z', 2) +
    path('#72cfff', 'M26 26Q28 10 55 8L42 15 37 24Z') +
    path(navy, 'M19 29 82 23V30L22 36ZM45 15 72 13 74 29 46 31Z') +
    path('#ffdd99', 'M49 18 69 17 70 24 50 26Z')
}

function abara(work = false) {
  const skin = '#ad674a', hair = '#25202b', plum = '#c85daa', shade = '#733534'
  return (work ? shirt('regular', plum, shade) : jacket('regular', plum, shade, true) +
    path(plum, 'M10 76 13 69 24 65 28 71 17 86ZM75 70 79 66 88 71 90 77 85 84Z', 2) +
    path('#ff9fca', 'M13 74 15 69 23 66ZM77 70 79 67 87 72Z')) +
    path(hair, 'M24 46Q11 39 21 29Q15 16 31 15Q34 3 46 9Q57 0 66 12Q80 8 80 23Q90 30 79 41L63 55Z', 2) +
    path('#534055', 'M22 25Q22 17 33 18Q34 9 44 12Q37 12 38 21Q30 18 22 25M49 15Q57 4 64 17Q58 12 55 22ZM67 15Q75 12 77 22Q71 17 67 20Z') +
    path(skin, 'M32 45 35 27 73 27 74 47Q73 65 58 70Q46 70 34 56C21 59 20 36 32 45Z', 2) +
    path(shade, 'M32 46 35 34H73V38L42 39Q35 57 53 68L34 55C24 58 20 38 32 46M54 46 63 52 54 54Z') +
    path('#e39262', 'M39 49 50 49 43 54ZM64 48 73 45 71 51Z') +
    eyes('M38 45Q44 37 52 45Q45 50 38 45M61 44Q66 37 72 43Q68 49 61 44', 46, 44, 66, 43) +
    line(hair, 2.7, 'M38 39Q45 35 51 38M61 37Q68 34 72 38') +
    line(pen, 1.7, 'M27 48Q29 46 31 51M58 46 61 51 57 53M42 55 44 53M67 53 69 55') +
    path(pen, 'M43 54Q57 59 68 54Q56 74 43 54') +
    path(cream, 'M46 56Q57 59 65 56L62 60Q55 62 49 59Z') +
    path(plum, 'M21 29Q51 21 80 24L78 33Q52 30 24 40Z', 2) +
    path('#ff9fca', 'M36 30 51 26H70L45 29Z')
}

function lindqvist(work = false) {
  const skin = '#ffc695', hair = '#a85028'
  return (work ? shirt('regular', cream, '#ea8652') : jacket('regular', cream, hair) +
    // A pair of rubber eyecups just inside the bottom of the print.
    line(pen, 3, 'M32 69 47 85H58L69 68') +
    path(pen, 'M44 98 45 81H54V86H57V81H66L68 95Z') +
    path('#697983', 'M46 85H53V96H45ZM58 85H65L66 94 58 96Z') +
    line('#a7bcc3', 2, 'M48 87V93M60 87V92') +
    line(pen, 3, 'M52 90H59')) +
    path(hair, 'M27 31 73 27 76 53Q78 68 65 75L58 78 54 75 52 77 36 67 31 56C21 54 21 39 28 42Z', 2) +
    path(skin, 'M34 33H72L74 49 67 54 56 51 45 54 36 47Z') +
    path('#ea8652', 'M35 35 71 31 72 37 43 40 40 50 34 46ZM53 46 63 52 54 54ZM39 57 49 69 42 65ZM68 63 61 73 68 69Z') +
    path(skin, 'M31 47Q25 42 27 50L32 54Z') +
    eyes('M40 46Q46 39 52 46Q46 51 40 46M61 45Q66 38 72 44Q68 50 61 45', 47, 45, 66, 44) +
    line(hair, 2.8, 'M39 40Q43 37 51 40M61 38Q66 35 71 38') +
    line(lip, 1.9, 'M57 46Q64 53 56 53M45 64 51 69M54 68 56 72M69 55 73 59') +
    path(lip, 'M44 56Q57 61 68 55Q57 74 44 56') +
    path(cream, 'M47 58Q56 61 66 57Q58 66 47 58') +
    path(cream, 'M26 30 30 15Q32 8 45 6Q72 3 74 28Z', 2) +
    path('#ffdd99', 'M29 25Q31 10 47 8L41 14 40 24Z') +
    path(cream, 'M23 25Q46 17 77 20V32Q51 30 24 38Z', 2) +
    line('#e6b97e', 2, 'M28 27 29 34M34 25 35 32M40 24 41 31M46 23 47 30M70 23V29') +
    path(navy, 'M53 23 65 22V29L54 30Z')
}

// Same luma weights as the breach press. Save the signal plate for the
// roster marks, even on Reyes. The rays go dark like the park.
function grey(hex: string) {
  const c = parseInt(hex.slice(1), 16)
  const value = .29 * (c >> 16) + .59 * ((c >> 8) & 255) + .12 * (c & 255)
  const step = Math.max(0, Math.min(15, Math.round((value - 26) / 13))).toString(16)
  return '#' + step.repeat(3)
}

const aid = dot(signal, 81, 81, 17, 2, '#000') +
  path('#fff', 'M68 86 86 68Q88 66 94 74L94 76 76 94Q74 96 68 88Z') +
  path('#888', 'M75 81 81 75 87 81 81 87Z') +
  line('#333', 2, 'M72 86h.1M76 90h.1M86 72h.1M90 76h.1')
const strike = line('#210e12', 22, 'M17 17 83 83M17 83 83 17') + line(signal, 13, 'M17 17 83 83M17 83 83 17')
const shield = path(gold, 'M0 65 18 62 36 65V80Q36 91 18 99Q0 91 0 80Z', 4, pen) +
  path(navy,'M18 64 22 74H32L24 80 27 90 18 84 9 90 12 80 4 74H14Z')
function dim(hex: string) {
  const c = parseInt(hex.slice(1), 16)
  const channel = (n: number) => Math.round(n*.79).toString(16).padStart(2,'0')
  return '#' + channel(c>>16) + channel((c>>8)&255) + channel(c&255)
}

function portrait(bust: string, left = false, cool = false) {
  const image = left ? reverse(bust) : bust
  const day = dot(cool ? teal : gold, 50, 50, 49) + path(cool ? mint : lemon, rays) + image
  const night = dot('#333', 50, 50, 49) + path('#555', rays) + image.replace(/#[a-f0-9]{6}/g, grey)
  const active = dot('#13454d',50,50,49) + image.replace(/#[a-f0-9]{6}/g,dim)
  return {
    day: svg(100, 100, day + rim(navy, 2.4)),
    station: svg(100, 100, night + rim('#bbb', 2.4)),
    night: svg(100, 100, active + rim(mint, 5) + shield),
    hit: svg(100, 100, active + rim(signal, 6) + shield + aid),
    lost: svg(100, 100, night + rim('#888', 4) + '<circle cx="50" cy="50" r="50" fill="#000" opacity=".4"/>' + strike),
  }
}

const roster = {
  Okafor: portrait(okafor(), false, true),
  Reyes: portrait(reyes()),
  Dana: portrait(dana(), true),
  Marsh: portrait(marsh()),
  Abara: portrait(abara(), true),
  Lindqvist: portrait(lindqvist()),
}

// Indexed and named lookups share the same six sets of strings.
export const detail: Readonly<typeof roster & Record<string, ReturnType<typeof portrait>>> = {
  ...roster, ...Object.fromEntries(Object.values(roster).entries()),
}

const atWork = (bust: string, left = false) => svg(100, 100, dot(mint, 50, 50, 49) + (left ? reverse(bust) : bust) + rim(navy, 2.4))
/** The six by day, as the keepers they are (R410): the same six heads, each turned as in the night. */
export const keeperFace: Readonly<Record<string, string>> = {
  Okafor: atWork(okafor(true)), Reyes: atWork(reyes(true)), Dana: atWork(dana(true), true), Marsh: atWork(marsh(true)), Abara: atWork(abara(true), true), Lindqvist: atWork(lindqvist(true)),
}

// Keep the shield and portrait round as the name field grows. The root
// uses the host's CSS pixels, with the centre of the field at 50% + 50.
export const stationFrame =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="116" aria-hidden="true" stroke-linejoin="round">' +
  `<rect x="1.5" y="1.5" width="calc(100% - 3px)" height="113" rx="10" fill="${cream}"/>` +
  path(sea, 'M2 12Q2 2 12 2H88L44 114H12Q2 114 2 104Z', 2) +
  path(gold, 'M16 2H22L2 53V38ZM72 2H79L37 114H30Z') +
  `<rect x="1.5" y="1.5" width="calc(100% - 3px)" height="113" rx="10" fill="none" stroke="${navy}" stroke-width="3"/>` +
  '<svg x="50%" y="17" width="100" height="42">' +
  path(navy, 'M0 10H100L97 14H3ZM7 22H93L90 26H10Z') +
  path(gold, 'M3 16H97L94 20H6Z') +
  path(glass, 'M34 6 50 2 66 6V17Q66 30 50 38Q34 30 34 17Z', 2.5) +
  path(navy, 'M50 4 64 8V17Q64 29 50 36Z') +
  path(gold, 'M50 8 53 16H62L55 21 57 29 50 24 43 29 45 21 38 16H47Z') +
  '</svg></svg>'

// Keep each host <i> for the game's changed outline and fade.
type Entry = import('../../../../contract/view.ts').HudView['detail'][number]
export function detailStatus(rows: readonly { member: number, state: Entry['state'] }[]) {
  const gone = (s: Entry['state']) => s === 'dead' || s === 'culled'
  return {
    label: `YOUR DETAIL   ${rows.filter(d => !gone(d.state)).length}/${rows.length} ALIVE`,
    faces: rows.map(({member,state}) => detail[member]![gone(state) ? 'lost' : state === 'injured' ? 'hit' : 'night']),
  }
}
