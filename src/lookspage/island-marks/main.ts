/// <reference types="vite/client" />
import {
  animalHead, headIcon, hunterFace, rexWish, settingIcon, buildIcon, settingPin, landIcon, ridingIcon, wheelZoom,
} from '../../assets/looks/brochure/island/index.ts'
import { coatInk } from '../../assets/looks/brochure/coats.ts'
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { councilSeal, seal } from '../../assets/looks/brochure/ui/letters.ts'
import { mammothIcon } from '../../assets/looks/brochure/ui/mammoth.ts'
import { kinds, views, type View } from './views.ts'
import './proof.css'

const search = new URLSearchParams(location.search)
const view = (search.get('view') ?? 'heads') as View
const paper = document.querySelector('main')!
const tins = Object.keys(coatInk)
const art = (px: number, s: string, w = px) => `<i style="width:${w}px;height:${px}px">${s}</i>`
const label = (s: string) => `<span class="caption">${s}</span>`
const panel = (s: string, cls = '') => `<div class="panel ${cls}">${s}</div>`
const title = (s: string) => `<h2 class="caption">${s}</h2>`
const both = (a: string, b: string) => `<section><article>${a}</article><article>${b}</article></section>`
const compare = () => both(title('On screen'), title('New print'))
const tinRow = (first: string) => `<div class="tins caption"><b>${first}</b><b>Natural</b>` +
  Object.entries(coatInk).map(([k, c]) => `<b><em style="background:${c}"></em>${k}</b>`).join('') + '</div>'

document.querySelector('header')!.innerHTML = '<strong>Caldera <span> / Island prints</span></strong>' +
  Object.entries(views).map(([k, v]) => `<a href="?view=${k}" aria-current="${k === view}">${v}</a>`).join('') +
  '<button>Hide captions</button>'
const toggle = document.querySelector('button')!
toggle.onclick = () => {
  toggle.textContent = document.body.classList.toggle('blind') ? 'Show captions' : 'Hide captions'
}
if (search.has('blind')) toggle.click()
document.body.classList.add(view)
let cost = { calls: 0, triangles: 0 }

function heads() {
  return '<div class="key">' + label('Crate or lot · 32 px') + label('Hunter’s ladder · 20 px') + '</div>' +
    '<div class="plate">' + tinRow('On screen') +
    kinds.map((kind) => `<div class="species">${label(kind)}` +
      [headIcon(kind), animalHead(kind), ...tins.map((c) => animalHead(kind, c))].map((s) =>
        `<div class="pair">${panel(art(32, s))}${panel(art(20, s), 'rung')}</div>`).join('') + '</div>').join('') + '</div>'
}

function visitors() {
  const target = settingIcon('hunt', true)
  const speaker = (s: string) => '<div class="speaker">' + art(52, s) + art(40, s) + art(34, s) + '</div>'
  const ladder = (s: string, old = false) => panel(art(34, s) +
    (['velociraptor', 'dilophosaurus', 'triceratops', 'tyrannosaurus'] as const).map((k, i) =>
      `<div class="step ${i === 0 ? 'on' : ''}">${art(20, old ? headIcon(k) : animalHead(k))}$${[5, 10, 20, 40][i]}M</div>`).join(''), 'quest')
  const letter = (s: string) => panel(art(42, seal('investors')) +
    label('The investors · 117 of 200 guests in beds a month by month 20') + art(30, s), 'letter')
  const council = (s: string) => panel(s + label('Island council · 0 of 30 guests in beds a month by month 5'), 'letter')
  return compare() + title('Speaker at 52 and 40 px · Ladder at 34 px') +
    both(speaker(target), speaker(hunterFace)) +
    both(ladder(target, true), ladder(hunterFace)) +
    title('At the speaker’s shoulder') +
    both(art(52, advisor.neutral) + panel(label('He’ll start smaller. Set a zone to Hunt and give him a raptor.'), 'say'),
      art(52, hunterFace) + panel(label('Man, I sure would pay a lot of money to mount one of those big ol’ T-Rex heads on my lodge.'), 'say')) +
    title('The investors’ request · 30 px') + both(letter(headIcon('tyrannosaurus')), letter(rexWish)) +
    both(panel(art(32, headIcon('tyrannosaurus')) + label('Tyrannosaurus')), panel(art(32, animalHead('tyrannosaurus')) + label('Tyrannosaurus'))) +
    title('Council wax · 42 px') + both(council('<i class="wax"></i>'), council(art(42, councilSeal())))
}

function land() {
  function row(name: string, feeds: number, view: number, cover: number, coast = false, high = false, near = false, held = false) {
    function tip(old: boolean) {
      return panel(label(name + '  $4M') + '<div class="readings">' +
        art(18, old ? headIcon('gallimimus') : landIcon('feeds')) + feeds +
        (old ? label('View ×' + view.toFixed(2)) : art(18, landIcon('view', view), 48) + art(18, landIcon('cover', cover), 48)) +
        (coast ? art(18, old ? buildIcon('guestEscape', true) : landIcon('coast')) : '') +
        (high ? art(18, old ? mammothIcon : landIcon('high')) : '') +
        (near ? art(18, old ? buildIcon('resort') : landIcon('resortNear')) : '') +
        '</div>' + (held ? label('Click again to buy') : ''), 'tip' + (held ? ' on' : ''))
    }
    return both(tip(true), tip(false))
  }
  return compare() + title('Hover · 18 px high') +
    row('Forest', 48, 0.32, 12) + row('Beach', 16, 0.64, 0, true, false, true) +
    row('Grass', 80, 1, 4) + title('Land held for purchase') +
    row('Scrub', 32, 0.56, 6, false, false, true, true) + row('High land', 24, 1.44, 8, true, true, false, true) +
    title('From least to most · View on the left, cover on the right') +
    both(panel([0.32, 0.56, 0.8, 1, 1.44].map(v => art(18, landIcon('view', v), 48)).join('')),
      panel([0, 4, 6, 8, 12].map(v => art(18, landIcon('cover', v), 48)).join('')))
}

const mouse = `<svg viewBox="0 0 44 60" aria-hidden="true"><rect x="3" y="3" width="38" height="54" rx="19" fill="#fff5d5" stroke="#123849" stroke-width="3"/><path d="M22 3V24M3 24H41" stroke="#123849" stroke-width="2.5"/><rect x="18" y="9" width="8" height="12" rx="4" fill="#ffb928" stroke="#123849" stroke-width="2"/></svg>`
function tools() {
  const ride = (s: string) => `<div class="pins">${art(21, settingPin('roam'))}${art(21, s)}</div>` +
    panel(art(36, settingIcon('roam', true)) + label('Roam') + art(36, s), 'switch on')
  const build = (station: string, exit: string) => panel(art(32, station) + label('Station +3   $8M')) +
    panel(art(32, exit) + label('Guest escape +1   $6M'))
  const context = () => panel(art(32, buildIcon('stable')) + label('Stable')) +
    panel(art(32, buildIcon('guestEscape', true)) + label('Guest escape +1   $6M')) +
    panel(art(36, settingIcon('tours', true)) + label('Tours'), 'on')
  const roll = (s: string) => `<div class="corner">${art(60, s, 44)}</div>`
  return compare() + title('Riding · 21 px on the map and 36 px in the switch') +
    both(ride(buildIcon('stable')), ride(ridingIcon)) +
    title('Building inland · 32 px') + both(build(icons.station, buildIcon('track')), build(buildIcon('station'), buildIcon('guestEscape', false))) +
    title('Unchanged neighbours · Stable, boat stand and Tours') + both(context(), context()) +
    title('Zoom · 44 × 60 px at the bottom right') + both(roll(mouse), roll(wheelZoom)) +
    `<aside>${art(60, mouse, 44)}${art(60, wheelZoom, 44)}</aside>`
}

switch (view) {
  case 'heads': paper.innerHTML = heads(); break
  case 'visitors': paper.innerHTML = visitors(); break
  case 'land': paper.innerHTML = land(); break
  case 'tools': paper.innerHTML = tools(); break
  case 'map': {
    const before = search.has('before')
    paper.innerHTML = tinRow('On screen')
    const { mapSheet } = await import('./map.ts')
    cost = mapSheet(tins, before)
    if (!before) paper.insertAdjacentHTML('beforeend', '<div class="previous"></div>')
    break
  }
}
window.marksPrint = cost
