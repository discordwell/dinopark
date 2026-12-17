import { cream, dot, glass, gold, lemon, line, mint, navy, path, red, sea, svg, teal } from './print.ts'

// The shirt, skin, hair and straps come from person.detail, in the same order.
// Work at 100 units so one unit is nearly one pixel in the station window.
const pen = '#211e2a', lip = '#632e32', signal = '#ff1506'
const rays = 'M50 60 4 34 10 24ZM50 60 22 10 35 4ZM50 60 61 3 74 8ZM50 60 90 23 96 34ZM50 60 98 52 96 65ZM50 60 3 62 2 48Z'
const rim = (ink: string, weight: number) => dot('none', 50, 50, 50 - weight / 2, weight, ink)

// Print the jacket in three cuts. Keep the chevrons, shoulder webbing,
// white name strip and little star shield in the same places on each cut.
const shoulders = {
  broad: 'M9 77Q11 68 22 66L37 61H64L83 67Q89 68 91 77A49 49 0 0 1 9 77Z',
  regular: 'M13 82Q14 72 24 69L38 63H64L79 69Q86 72 87 82A49 49 0 0 1 13 82Z',
  slim: 'M18 87Q18 75 29 70L40 65H62L75 71Q82 75 82 87A49 49 0 0 1 18 87Z',
}
function jacket(cut: keyof typeof shoulders, accent: string, neck: string) {
  return path(sea, shoulders[cut], 2) +
    path(navy, 'M24 73 37 66H65L78 74 75 91Q50 106 28 93Z') +
    path(neck, 'M39 53H62V70L54 79 38 69Z', 2) +
    path(accent, 'M25 72 30 70 36 96 30 94ZM72 70 77 72 74 92 69 94ZM37 63 53 78 45 80 33 69ZM64 64 68 70 59 80 55 78Z') +
    path(cream, 'M39 83H51V87H39Z') +
    path(gold, 'M56 82 62 81 68 82V86Q68 91 62 94Q56 91 56 86Z') +
    path(navy, 'M62 82 63 85H67L64 87 65 90 62 88 59 90 60 87 57 85H61Z')
}

// Two pinpoints of paper in the pupils, like the advisor behind the lenses.
function eyes(whites: string, x: number, y: number, u: number, v: number) {
  return path(cream, whites) + dot(pen, x, y, 3.3) + dot(pen, u, v, 3.1) +
    line(cream, 1.8, `M${x + 1} ${y - 1}h.1M${u + 1} ${v - 1}h.1`)
}

function okafor() {
  const skin = '#925034', hair = '#291e28', shade = '#5e302c'
  return jacket('broad', gold, shade) +
    // Shoulder radio, canted aerial and the gilt check on the receiver.
    line(navy, 3, 'M20 69 14 39') +
    path('#282839', 'M12 68 25 66 28 92 16 85Z', 2) +
    path(gold, 'M15 71 23 70 24 73 16 74Z') +
    path(hair, 'M26 24H76L74 49 32 55Z') +
    path(skin, 'M32 45 37 25 73 21 76 48 72 63Q70 70 60 71L44 67 34 57C21 57 20 36 32 45Z', 2) +
    path(shade, 'M32 46 36 26 72 22 74 30 45 36Q33 55 53 69L44 66 34 56C23 56 21 38 32 46M54 46 63 52 54 54Z') +
    path('#cc7950', 'M42 48 52 49 45 53ZM65 48 74 45 71 52ZM53 33 69 30 71 33Z') +
    eyes('M39 44Q45 36 53 43Q48 49 39 44M61 42Q67 35 72 42Q67 47 61 42', 47, 43, 67, 42) +
    line(hair, 3, 'M39 38Q43 34 52 36M62 35 68 33 72 35') +
    line(pen, 1.8, 'M58 44 62 51 57 53M47 57Q56 63 66 56') +
    path(cream, 'M49 58Q57 61 64 57Q57 65 49 58') +
    // Flat, swept crown with a dark badge over the temple.
    path(gold, 'M27 38C16 37 13 24 27 18Q47 7 69 6Q82 6 78 21L74 26 35 33Z', 2.4) +
    path(lemon, 'M24 26Q33 15 70 8L52 16Z') +
    path(navy, 'M56 19 68 17 69 28 58 30Z') + path(cream, 'M59 21 66 20 65 25 61 26Z')
}

function reyes() {
  const skin = '#cb8156', hair = '#362434', shade = '#914639'
  return jacket('slim', red, shade) +
    path(hair, 'M30 27 69 23 75 44 34 60 29 65Q17 54 30 27Z', 2) +
    path(skin, 'M35 45 39 25 72 27 74 47Q73 61 63 69Q59 73 51 69L37 57C25 58 22 37 35 45Z', 2) +
    path(shade, 'M35 46 38 28H72L73 35 45 38Q34 54 54 70L37 56C28 57 23 39 35 46M55 45 63 53 55 55Z') +
    path('#fcae73', 'M40 49 51 50 46 54ZM65 49 73 46 70 53Z') +
    eyes('M40 45Q45 38 53 44Q48 49 40 45M62 43Q68 37 72 42Q69 48 62 43', 47, 44, 67, 43) +
    line(hair, 2.6, 'M40 39Q46 36 52 39M63 37Q68 33 72 36') +
    line(lip, 2, 'M58 46 62 52 58 53M48 56Q56 63 65 57') +
    path(red, 'M26 38 28 21Q30 9 51 8Q69 7 74 22L75 30Z', 2.3) +
    path('#ff8652', 'M34 27Q33 10 56 11Q44 14 43 25Z') +
    path(cream, 'M53 17 65 16 66 23 54 24Z') +
    path(navy, 'M27 34 46 27 75 24 90 28Q89 35 56 36L42 33 27 40Z') +
    path(red, 'M43 31 74 27 87 29Q73 32 56 33Z')
}

function dana() {
  const skin = '#f3b27c', hair = '#893f2d', shade = '#c66446'
  return jacket('slim', mint, shade) +
    dot(hair, 42, 15, 11, 2) + line(mint, 5, 'M33 23 49 19') +
    path(hair, 'M27 55C15 22 42 19 48 20Q75 18 75 46L60 62Z', 2) +
    path(shade, 'M28 36Q29 25 46 23L36 27 39 28ZM34 15Q35 6 45 7Z') +
    path(mint, 'M70 40Q83 38 76 56H68Z', 2) +
    path(skin, 'M34 44Q42 44 55 27L70 37 72 52Q70 66 57 72Q44 71 33 56Z', 2) +
    path(shade, 'M35 45Q42 45 55 28L61 33Q32 52 54 71Q42 69 34 56M54 49 61 55 54 56Z') +
    path('#ffdb9b', 'M41 51 49 51 44 55ZM62 50 71 48 68 54Z') +
    eyes('M40 48Q44 39 52 47Q48 53 40 48M60 46Q65 38 70 45Q66 51 60 46', 47, 47, 65, 46) +
    line(hair, 2.2, 'M41 42Q45 38 51 40M60 39Q65 36 69 39M57 48 60 54 57 55') +
    path(lip, 'M46 57Q55 61 63 57Q55 71 46 57') +
    path(cream, 'M49 59Q55 61 61 59Q56 64 49 59') +
    line(navy, 3, 'M27 44Q23 26 42 21M29 54Q31 64 46 63') +
    path(mint, 'M21 43Q23 39 32 39L36 56Q31 61 24 58Z', 2) +
    path(teal, 'M24 45 29 43 31 55 26 56Z') + line(pen, 5, 'M43 63H47')
}

function marsh() {
  const skin = '#e49f79', hair = '#72676b', blue = '#2989ed'
  return jacket('broad', blue, navy) +
    path(navy, 'M29 60H73V73L53 81 30 73Z') +
    line(glass, 3, 'M33 69 51 76 69 70') +
    path(hair, 'M26 24H77V54Q76 69 64 72L43 70Q28 66 26 45Z', 2) +
    path(skin, 'M36 28 74 26 76 47Q73 58 61 61L46 57 38 48Q28 49 31 39Z') +
    path('#bf6147', 'M32 30H73L74 35 45 36 40 49 34 45ZM55 42 65 50 56 52Z') +
    eyes('M41 43Q47 36 53 43Q47 47 41 43M62 42Q68 35 74 42Q67 46 62 42', 48, 42, 68, 41) +
    line(hair, 3.5, 'M40 38 45 35 53 37M63 36 70 34 74 36') +
    path(pen, 'M45 54H72Q60 70 45 54') +
    path(cream, 'M50 55H69Q60 62 50 55') +
    path('#ded3bb', 'M37 57Q39 49 55 48L60 51 64 48Q73 47 77 55L69 56 60 53Q52 57 37 57M43 61 55 68 46 66ZM64 64 72 59 68 65Z') +
    line(lip, 1.6, 'M58 43 63 49 59 51') +
    line(navy, 4, 'M28 32 38 65') +
    path(blue, 'M21 37Q20 6 49 6Q77 4 81 31Z', 2) +
    path('#72cfff', 'M26 28Q28 10 55 8L42 15 37 25Z') +
    path(navy, 'M19 33 82 27V34L22 40ZM45 19 72 17 74 33 46 35Z') +
    path('#ffdd99', 'M49 22 69 21 70 28 50 30Z')
}

function abara() {
  const skin = '#ad674a', hair = '#25202b', plum = '#c85daa', shade = '#733534'
  return jacket('regular', plum, shade) +
    path(plum, 'M10 76 13 69 24 65 28 71 17 86ZM75 70 79 66 88 71 90 77 85 84Z', 2) +
    path(hair, 'M24 46Q11 39 21 29Q15 16 31 15Q34 3 46 9Q57 0 66 12Q80 8 80 23Q90 30 79 41L63 55Z', 2) +
    path('#534055', 'M22 25Q22 17 33 18Q34 9 44 12Q37 12 38 21Q30 18 22 25M49 15Q57 4 64 17Q58 12 55 22Z') +
    path(skin, 'M32 45 35 27 73 27 74 47Q73 65 58 70Q46 70 34 56C21 59 20 36 32 45Z', 2) +
    path(shade, 'M32 46 35 34H73V38L42 39Q35 57 53 68L34 55C24 58 20 38 32 46M54 46 63 52 54 54Z') +
    path('#e39262', 'M39 49 50 49 43 54ZM64 48 73 45 71 51Z') +
    eyes('M38 45Q44 37 52 45Q45 50 38 45M61 44Q66 37 72 43Q68 49 61 44', 46, 44, 66, 43) +
    line(hair, 2.7, 'M38 39Q45 35 51 38M61 37Q68 34 72 38') +
    line(pen, 1.7, 'M58 46 61 51 57 53') +
    path(pen, 'M43 54Q57 59 68 54Q56 74 43 54') +
    path(cream, 'M46 56Q57 59 65 56L62 60Q55 62 49 59Z') +
    path(plum, 'M22 31Q51 23 79 26L78 35Q52 32 25 41Z', 2) +
    path('#ff9fca', 'M36 31 51 28H70L45 31Z')
}

function lindqvist() {
  const skin = '#ffc695', hair = '#a85028'
  return jacket('regular', cream, hair) +
    // A pair of rubber eyecups just inside the bottom of the print.
    line(pen, 3, 'M34 66 42 91H52L68 67') +
    path(pen, 'M36 96 38 84H45V89H48V84H55L57 98H43Z') +
    path('#697983', 'M38 86H45V90H38ZM48 86H55V90H48Z') +
    path(hair, 'M27 31 73 27 76 53Q78 68 65 75L58 78 54 75 52 77 36 67 31 56C21 54 21 39 28 42Z', 2) +
    path(skin, 'M34 33H72L74 49 67 54 56 51 45 54 36 47Z') +
    path('#ea8652', 'M35 35 71 31 72 37 43 40 40 50 34 46ZM53 46 63 52 54 54ZM31 53 28 47ZM39 57 49 69 42 65ZM68 63 61 73 68 69Z') +
    eyes('M40 46Q46 39 52 46Q46 51 40 46M61 45Q66 38 72 44Q68 50 61 45', 47, 45, 66, 44) +
    line(hair, 2.8, 'M39 40Q43 37 51 40M61 38Q66 35 71 38') +
    line(lip, 1.9, 'M57 46 61 52 57 53') +
    path(lip, 'M44 56Q57 61 68 55Q57 74 44 56') +
    path(cream, 'M47 58Q56 61 66 57Q58 66 47 58') +
    path(cream, 'M26 30 30 15Q32 8 45 6Q72 3 74 28Z', 2) +
    path('#ffdd99', 'M29 25Q31 10 47 8L41 14 40 24Z') +
    path(cream, 'M23 27Q46 19 77 22V34Q51 32 24 40Z', 2) +
    line('#e6b97e', 2, 'M28 29 29 36M34 27 35 34M40 26 41 33M46 25 47 32M70 25V31') +
    path(navy, 'M53 25 65 24V31L54 32Z')
}

// Same luma weights as the breach press. Save the signal plate for the
// roster marks, even on Reyes. The two rays inks go dark like the park.
function grey(hex: string) {
  const c = parseInt(hex.slice(1), 16)
  const value = .29 * (c >> 16) + .59 * ((c >> 8) & 255) + .12 * (c & 255)
  const step = Math.max(0, Math.round((value - 28) / 15)).toString(16)
  return '#' + step.repeat(3)
}

const aid = dot(signal, 82, 81, 16, 2, '#000') +
  path('#fff', 'M78 70H86V77H93V85H86V92H78V85H71V77H78Z')
const strike = path(signal, 'M10 17 17 10 91 82 84 91ZM10 83 84 9 91 17 18 91Z')

function portrait(bust: string, left = false, cool = false) {
  const image = left ? `<g transform="translate(100) scale(-1 1)">${bust}</g>` : bust
  const day = dot(cool ? teal : gold, 50, 50, 49) + path(cool ? mint : lemon, rays) + image
  const night = dot('#444', 50, 50, 49) + path('#666', rays) + image.replace(/#[a-f0-9]{6}/g, grey)
  return {
    day: svg(100, 100, day + rim(navy, 2.4)),
    night: svg(100, 100, night + rim('#bbb', 2.4)),
    hit: svg(100, 100, night + rim(signal, 5) + aid),
    lost: svg(100, 100, night + rim('#bbb', 2.4) + '<circle cx="50" cy="50" r="50" fill="#000" opacity=".5"/>' + strike),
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

export const detail = Object.assign(Object.values(roster), roster)

// Keep the shield and portrait round as the name field grows. The root
// uses the host's CSS pixels, with the centre of the field at 50% + 50.
export const stationFrame =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="116" aria-hidden="true" stroke-linejoin="round">' +
  `<rect width="100%" height="116" rx="12" fill="${cream}" stroke="${navy}" stroke-width="5"/>` +
  path(sea, 'M1 12Q1 1 12 1H88L44 115H12Q1 115 1 104Z', 2.5) +
  path(gold, 'M12 3H18L3 42V27ZM72 3H79L37 113H30Z') +
  '<svg x="50%" y="17" width="100" height="42">' +
  path(navy, 'M0 10H100L97 14H3ZM7 22H93L90 26H10Z') +
  path(gold, 'M3 16H97L94 20H6Z') +
  path(glass, 'M34 6 50 2 66 6V17Q66 30 50 38Q34 30 34 17Z', 2.5) +
  path(navy, 'M50 4 64 8V17Q64 29 50 36Z') +
  path(gold, 'M50 8 53 16H62L55 21 57 29 50 24 43 29 45 21 38 16H47Z') +
  '</svg></svg>'
