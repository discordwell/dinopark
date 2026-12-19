import {
  settingIcon,
  settings,
  buildIcon,
  type Setting,
  type BuildIcon,
} from '../../assets/looks/brochure/island/icons.ts'
import { seal, wax } from '../../assets/looks/brochure/ui/letters.ts'
import { threatMeter } from '../../assets/looks/brochure/ui/zoo.ts'
import { headIcon, keep, rating, sign, type Count } from '../../assets/looks/brochure/island/sign.ts'
import { gold, line, path, cream } from '../../assets/looks/brochure/ui/print.ts'
import { type Terrain } from '../../assets/looks/brochure/island/land.ts'

const css = document.createElement('style')
css.textContent = `
body{width:1280px;height:800px;overflow:hidden;font:16px Arial,sans-serif;color:#123849;background:#20b9cc}
.slot {position:absolute;display:flex;align-items:center;justify-content:center}
.slot svg{width:100%;height:100%;overflow:visible}
.ticket,.build,.letter,.tab{background:#fff5d5;border:2px solid #123849;box-shadow:0 3px 0 #12384980;border-radius:8px}
.ticket{display:flex;gap:9px;align-items:center;padding:5px 12px;font-weight:bold;white-space:nowrap}
.money{font-size:23px;font-variant-numeric:tabular-nums}
.month {font-size:16px;border-left:2px solid #e5c788;margin-left:6px;padding:3px 0 0 15px}
.month div{height:5px;background:#d9c397;border-radius:4px;margin-top:4px}
.letter{display:flex;align-items:center;padding:4px 13px 4px 6px;gap:9px;font-size:17px}
.letter strong,h1,h2{font:bold 21px Georgia,serif}
.letter strong{font-size:18px}
h1,h2{margin:0;font-size:29px}h2{font-size:21px}
.build{display:flex;align-items:center;gap:5px;padding:6px 7px 6px 6px;height:54px;min-width:142px;white-space:nowrap;font-size:14px;line-height:19px}
.build em,.tab em{color:#087457;font-weight:bold;font-style:normal}
.build small,.tab small{font-size:14px}
.tab{display:flex;align-items:center;width:172px;gap:9px;padding-left:9px;height:56px;line-height:19px;font-size:15px}
.tab.on{background:#ffce4d}
.tab b{margin-right:7px}
.tag{font-size:14px;line-height:18px;text-align:center}
`
document.head.append(css)
export function put(x: number, y: number, w: number, h: number, art: string, layer = 5) {
  const el = document.createElement('div')
  el.className = 'slot'
  el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${layer}`
  el.innerHTML = art
  document.body.append(el)
  return el
}
const square = (s: number, art: string) => `<div style="width:${s}px;height:${s}px;flex:none">${art}</div>`
export const title = (x: number, y: number, word: string, large = false) =>
  put(x - 230, y - 16, 460, 32, `<h${large ? 1 : 2}>${word}</h${large ? 1 : 2}>`)
export const label = (x: number, y: number, word: string) =>
  put(x - 120, y - 10, 240, 20, `<div class="tag">${word}</div>`)
const council = wax(
  '#067d7a',
  path(gold, 'M18 49 26 41 36 44 45 40 63 49Z') +
    path(cream, 'M34 42V31L21 33 27 25 21 18 35 21 40 14 44 22 58 21 51 27 57 35 40 31V42Z') +
    line(cream, 3, 'M19 55H61M28 61H52'),
)
export function header(first: boolean) {
  const [party, mark, demand] = first
    ? ['Island council', council, '<b>0</b> of 30 guests in beds a month by month 4']
    : ['The investors', seal('investors'), '<b>117</b> of 200 guests in beds a month by month 20']
  put(305, 12, 670, 56, `<div class="letter">${square(42, mark!)}<strong>${party}</strong> ${demand}</div>`)
  put(
    1024,
    12,
    234,
    56,
    `<div class="ticket"><span class="money">$${first ? 41 : 63}M</span><div class="month">Month ${first ? 0 : 12}<div></div></div></div>`,
  )
  put(22, 12, 150, 56, threatMeter(0.3))
  if (first) {
    for (const [i, word] of ['Fig', 'Juno', 'Bramble'].entries()) {
      const kind = (['velociraptor', 'stegosaurus', 'diplodocus'] as const)[i]!
      put(410 + i * 156, 726, 148, 54, `<div class="build">${square(36, headIcon(kind))}<b>${word}</b></div>`)
    }
  } else buildRow(728, [0, 1, 2, 3, 4, 5, 6, 7], 157)
}
export const catalogue: [BuildIcon, string, number, number?][] = [
  ['resort', 'Resort', 12],
  ['station', 'Station', 8, 3],
  ['fence', 'Fence', 4, 2],
  ['moat', 'Moat', 10, 3],
  ['guestShelter', 'Guest shelter', 3, 1],
  ['guestEscape', 'Guest escape', 6, 1],
  ['armoury', 'Armoury', 11, 1],
  ['stable', 'Stable', 10],
  ['field', 'Field', 2],
  ['restaurant', 'Restaurant', 6],
  ['runway', 'Runway', 20],
  ['pen', 'Pen', 1],
  ['track', 'Track', 3],
  ['guestEscape', 'Guest escape', 6, 1],
]
export function buildRow(y: number, items: number[], step = 151) {
  for (const [i, item] of items.entries()) {
    const [key, word, price, n] = catalogue[item]!
    put(
      640 + (i - items.length / 2) * step,
      y,
      step,
      56,
      `<div class="build">${square(36, buildIcon(key, item !== 13))}<div><b>${word}</b><br>${n ? '<em>+' + n + '</em> &nbsp;' : ''}$${price}M</div></div>`,
    )
  }
}
export function useSwitch(x: number, y: number, on: Setting) {
  settings.forEach((k, i) => {
    const lit = on === k
    const p = lit ? '' : '−$' + (k === 'tours' ? 4 : 1) + 'M'
    put(
      x - 176 + (i % 2) * 180,
      y - 61 + Math.floor(i / 2) * 61,
      172,
      56,
      `<div class="tab${lit ? ' on' : ''}">${square(36, settingIcon(k, lit))}<div><b>${k[0]!.toUpperCase() + k.slice(1)}</b>${p}<br><small><em>+$${[0, 4, 1, 2][i]}M</em> a month</small></div></div>`,
    )
  })
}
export const prey = (n: number, delta = 1): Count => ({ kind: 'gallimimus', n, delta })
export const pack = (n: number, red = 0): Count => ({ kind: 'velociraptor', n, red, delta: 1 })
export function board(x: number, y: number, p: Count | null, r: Count | null, sec?: number, scale = 1) {
  for (const s of sign(p, r, sec)) put(x + s.x * scale, y + s.y * scale, s.w * scale, s.h * scale, s.art)
}
export const samples: [Terrain, Count | null, Count | null, string][] = [
  ['grass', prey(12), null, 'Twelve growing'],
  ['scrub', prey(8, -1), null, 'Falling'],
  ['forest', prey(7, -1), pack(6, 3), 'Six raptors, three red'],
  ['beach', prey(20), pack(5), 'Five rows'],
  ['grass', prey(10), pack(6, 2), 'Keep off'],
  ['high', { kind: 'triceratops', n: 4, delta: 1 }, { kind: 'tyrannosaurus', n: 1, delta: 0 }, 'Keep set'],
]
export function samplesOnPaper() {
  title(640, 63, 'The zone sign', true)
  samples.forEach(([_, p, r, caption], i) => {
    const x = 250 + 390 * (i % 3),
      y = 166 + 209 * Math.floor(i / 3)
    board(x, y, p, r, [5, 4, 2, 7, 4, 6][i])
    if (i >= 4) put(x - 78, y + 50, 156, 28, keep(i === 4 ? null : 3, i === 4 ? 8 : 4))
    label(x, y + 108, caption)
  })
  title(640, 535, 'Security')
  for (const [i, n] of [0, 2, 5, 8, 10, 5].entries()) {
    const x = 190 + i * 180
    put(x - 28, 576, 56, 14, rating(n, i === 5))
    put(x - 56, 620, 112, 28, rating(n, i === 5))
  }
  for (const [i, k] of (['gallimimus', 'velociraptor', 'triceratops', 'tyrannosaurus'] as const).entries()) {
    put(316 + 181 * i, 698, 30, 30, headIcon(k))
    label(331 + 181 * i, 754, ['Gallimimus', 'Velociraptor', 'Triceratops', 'T. rex'][i]!)
  }
}
