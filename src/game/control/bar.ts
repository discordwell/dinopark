/**
 * The control screen's own furniture: along the bottom a card for each unit, the switch between darts and rounds, the one
 * button that sends the guests out; at the top what is out, and what it has cost so far. All of it answers on the press.
 */
import { COMFORT } from '../../core/view/comfort.ts'
import { ARMS_DOES, ARMS_SMALL, ARMS_WORD, CREW_CALLS, CREW_DOES, CREW_WORD, EVACUATE, EVACUATE_DOES, EVACUATE_SMALL, GUARDS, HURT_WORD, LAB_CREW, LEAVE_REST } from '../../core/view/controlWords.ts'
import { CONTROL_TICKS, HELI, ticks } from '../../core/data/control.ts'
import { wouldFollow } from '../../core/control/crew.ts'
import { billNow, type EscapeResult } from '../../core/control/result.ts'
import { about, armed, loose, nobodyLeft, type Beast, type Escape, type Fate, type Unit } from '../../core/control/state.ts'
import { clipSeconds, framesOf, type FigureName, type Figures } from './figures.ts'
import { LOOK, type Tint } from './look.ts'

/** The picture the park's cameras have of each animal that is out: pixels at 720 high. It stands in the bar, between the units and the orders: over the map it lay where the animals went (isle-2). */
const INSET = { w: 124, h: 74 } as const

export const CSS = `
.ctl{position:absolute;inset:0;overflow:hidden;background:${LOOK.glass};color:${LOOK.line};font:700 14px/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;user-select:none;-webkit-user-select:none;touch-action:none;cursor:default}
.ctl canvas{display:block}
.ctl-map{position:absolute;inset:0;width:100%;height:100%}
.ctl-glass{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.17) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 46%,transparent 58%,rgba(0,0,0,.5) 100%);box-shadow:inset 0 0 90px rgba(120,190,205,.07)}
.ctl-bar{position:absolute;left:0;right:0;bottom:0;height:calc(92px*var(--u));display:flex;align-items:stretch;gap:calc(8px*var(--u));padding:calc(9px*var(--u)) calc(14px*var(--u));box-sizing:border-box;background:linear-gradient(${LOOK.panel}e6,${LOOK.panel});border-top:1px solid ${LOOK.panelLine}}
.ctl-card{position:relative;display:flex;align-items:center;gap:calc(6px*var(--u));padding:0 calc(14px*var(--u)) 0 calc(4px*var(--u));min-width:calc(150px*var(--u));background:#0f1618;border:1px solid ${LOOK.panelLine};cursor:grab;font-size:calc(14px*var(--u));color:${LOOK.crew};flex:0 0 auto}
.ctl-card canvas{width:calc(66px*var(--u));height:calc(66px*var(--u));pointer-events:none}
.ctl-card b{display:block;pointer-events:none}
/* More than three units: smaller, so that the cameras keep their place. */
.ctl-bar.many .ctl-card{min-width:0;padding-right:calc(9px*var(--u));gap:calc(2px*var(--u))}
.ctl-bar.many .ctl-card canvas{width:calc(46px*var(--u));height:calc(46px*var(--u))}
.ctl-card i{display:flex;gap:calc(4px*var(--u));margin-top:calc(8px*var(--u));pointer-events:none}
.ctl-card i s{width:calc(8px*var(--u));height:calc(8px*var(--u));background:${LOOK.crew};border-radius:50%}
.ctl-card i s.d{background:none;box-shadow:inset 0 0 0 1.5px ${LOOK.out}}
.ctl-card i u{display:block;width:calc(74px*var(--u));height:calc(5px*var(--u));background:#3a2a08}
.ctl-card i b{margin:calc(-5px*var(--u)) 0 0 calc(4px*var(--u));font-variant-numeric:tabular-nums;text-transform:none}
.ctl-card i u em{display:block;height:100%;background:${LOOK.crew}}
.ctl-card q{quotes:none;display:inline-block;min-width:calc(17px*var(--u));padding:calc(2px*var(--u)) 0;margin-left:calc(2px*var(--u));text-align:center;letter-spacing:0;color:#140c00;background:${LOOK.crew}}
.ctl-card.on q{color:${LOOK.crew};background:#140c00}
.ctl-card.off q{background:${LOOK.dim}}
.ctl-card:hover{border-color:${LOOK.crew}}
.ctl-card.on{background:${LOOK.crew};color:#140c00;border-color:${LOOK.crew};cursor:grabbing}
.ctl-card.on i s{background:#140c00}
.ctl-card.off{color:${LOOK.dim};cursor:default;border-color:${LOOK.panelLine};opacity:.55}
.ctl-card.off i s{background:${LOOK.dim}}
/* On the road to us: its seconds are to be read. */
.ctl-card.off.comes{opacity:.9}
.ctl-card.off.comes i b{color:${LOOK.crew}}
.ctl-arms{display:flex;border:1px solid ${LOOK.panelLine};background:#0f1618;padding:0;flex:0 0 auto;cursor:pointer;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit}
.ctl-arms span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(8px*var(--u));width:calc(104px*var(--u));font-size:calc(14px*var(--u));color:${LOOK.dim}}
.ctl-arms svg{width:calc(56px*var(--u));height:calc(20px*var(--u))}
.ctl-arms span.on.stun{background:#15323b;color:#a9e2f2;box-shadow:inset 0 calc(-4px*var(--u)) #8fc7d8}
.ctl-arms span.on.lethal{background:#3b120e;color:#ffb1a8;box-shadow:inset 0 calc(-4px*var(--u)) ${LOOK.out}}
.ctl-arms span:not(.on){color:#b9c6c9}.ctl-arms:hover span:not(.on){color:#fff}
.ctl-arms b{font:600 calc(11.5px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap;margin-top:calc(-4px*var(--u))}
.ctl-arms.off{cursor:default}.ctl-arms.off span{background:none!important;box-shadow:none!important;color:${LOOK.dim}!important}
.ctl-evac{display:flex;align-items:center;gap:calc(12px*var(--u));padding:0 calc(18px*var(--u));border:1px solid ${LOOK.line};background:#0f1618;color:${LOOK.line};font:700 calc(15px*var(--u))/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;cursor:pointer;flex:0 0 auto}
.ctl-evac svg{width:calc(30px*var(--u));height:calc(34px*var(--u))}
.ctl-evac:hover{background:#1c2629}
.ctl-evac b{display:block;margin-top:calc(5px*var(--u));font:600 calc(12px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap}
.ctl-bar [data-tip]{position:relative}
.ctl-bar [data-tip]:hover::after{content:attr(data-tip) '.';position:absolute;left:0;bottom:calc(100% + 10px);width:230px;box-sizing:border-box;padding:7px 10px;background:#0f1618;border:1px solid ${LOOK.line};color:${LOOK.line};font:600 13px/1.35 system-ui,sans-serif;letter-spacing:0;text-transform:none;text-align:left;pointer-events:none;z-index:4}
/* The crew on the radio, over its own card; what the card says pointed at takes its place. */
.ctl-call{position:absolute;left:0;bottom:calc(100% + 10px);width:max(100%,calc(172px*var(--u)));box-sizing:border-box;padding:calc(6px*var(--u)) calc(9px*var(--u));background:#0f1618;border:1px solid ${LOOK.crew};color:${LOOK.crew};font:600 calc(13px*var(--u))/1.32 system-ui,sans-serif;letter-spacing:0;text-transform:none;text-align:left;pointer-events:none;z-index:3}
.ctl-call::after{content:'';position:absolute;left:calc(24px*var(--u));top:100%;border:calc(6px*var(--u)) solid transparent;border-top-color:${LOOK.crew};border-bottom:0}
.ctl-card:not(.on):hover .ctl-call{visibility:hidden}
.ctl-bar .ctl-card.on:has(.ctl-call)[data-tip]:hover::after{content:none}
.ctl-bar .ctl-arms [data-tip]:hover::after,.ctl-bar .ctl-evac[data-tip]:hover::after,.ctl-bar .ctl-leave[data-tip]:hover::after{left:auto;right:0}
.ctl-leave{position:absolute;right:calc(14px*var(--u));bottom:calc(100% + 12px*var(--u));padding:calc(11px*var(--u)) calc(18px*var(--u));border:0;background:${LOOK.asleep};color:#0b1012;font:700 calc(16px*var(--u))/1.1 ${LOOK.font};cursor:pointer}
.ctl-leave[hidden]{display:none}
.ctl-evac.on{background:${LOOK.people};color:#0b1012;cursor:default}
.ctl-out{flex:1 1 0;min-width:0;display:flex;justify-content:center;gap:calc(6px*var(--u));pointer-events:none}
.ctl-beast{position:relative;flex:0 1 calc(${INSET.w}px*var(--u));min-width:0;overflow:hidden;background:#050708;border:1px solid ${LOOK.out};border-left-width:calc(4px*var(--u));color:${LOOK.out};font-size:calc(12px*var(--u))}
.ctl-beast canvas{width:100%;height:100%;object-fit:cover}
.ctl-beast span{position:absolute;left:calc(6px*var(--u));bottom:calc(5px*var(--u))}
.ctl-beast span+span{left:auto;right:calc(7px*var(--u));bottom:calc(4px*var(--u))}
.ctl-beast svg{display:block;width:calc(20px*var(--u));height:calc(17px*var(--u))}
.ctl-beast.calm{border-color:${LOOK.asleep};color:${LOOK.asleep}}
.ctl-beast.over{border-color:${LOOK.dim};color:${LOOK.dim}}
.ctl-sum{position:absolute;right:calc(16px*var(--u));top:calc(14px*var(--u));display:flex;align-items:center;gap:calc(16px*var(--u));height:calc(40px*var(--u));padding:0 calc(14px*var(--u));background:rgba(9,13,14,.82);font-size:calc(18px*var(--u));font-variant-numeric:tabular-nums;pointer-events:none}
.ctl-sum span{display:flex;align-items:center;gap:calc(6px*var(--u))}
.ctl-sum svg{height:calc(22px*var(--u));width:calc(22px*var(--u))}
.ctl-sum .hurt{color:${LOOK.out}}
.ctl-bill{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;flex-direction:column;gap:calc(14px*var(--u));align-items:center;padding:calc(24px*var(--u)) calc(38px*var(--u));background:rgba(7,10,11,.94);border:1px solid ${LOOK.panelLine};pointer-events:none}
.ctl-bill div{display:flex;gap:calc(26px*var(--u));align-items:center;font-size:calc(22px*var(--u))}
.ctl-bill div span{display:flex;gap:calc(8px*var(--u));align-items:center}
.ctl-bill svg{height:calc(28px*var(--u));width:calc(28px*var(--u))}
.ctl-bill canvas{width:calc(110px*var(--u));height:calc(88px*var(--u))}
.ctl-bill .a{flex-direction:column;gap:calc(4px*var(--u));font-size:calc(15px*var(--u))}
.ctl-bill strong{font-size:calc(34px*var(--u));font-variant-numeric:tabular-nums;color:${LOOK.line}}
`

const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
/** Out by the gate, for good: on the camera's picture, on the bill, and over the gate itself while one makes for it. */
export const GONE_PATH = 'M3 12h15M13 6l6 6-6 6M22 4v16'
export const ICON = {
  /** Someone lying down. */
  hurt: svg('<circle cx="4.5" cy="15" r="2.5" fill="currentColor" stroke="none"/><path d="M8.5 16.5h12M10 12.5l5 4"/><path d="M18 3v7M14.5 6.5h7" stroke-width="2.6"/>'),
  man: svg('<circle cx="4.5" cy="15" r="2.5" fill="currentColor" stroke="none"/><path d="M8.5 16.5h12M10 12.5l5 4M2 11.6h5"/><path d="M18 3v7M14.5 6.5h7" stroke-width="2.6"/>'),
  door: svg('<path d="M12 3H4v18h8M10 12h11M17 8l4 4-4 4"/>'),
  eye: svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>'),
  lost: svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM4 21L20 3"/>'),
  sleep: svg('<path d="M5 6h8l-8 10h8M16 3h5l-5 6h5"/>'),
  home: svg('<path d="M3 20V8M9 20V8M15 20V8M21 20V8M1 11h22M1 16h22"/>'),
  /** On its way in. */
  led: svg('<path d="M1 12h9M7 8l4 4-4 4M15 20V6M21 20V6M13 10h10M13 15h10"/>'),
  dead: svg('<path d="M5 5l14 14M19 5L5 19"/>'),
  gone: svg(`<path d="${GONE_PATH}"/>`),
  dart: svg('<path d="M2 8h9M24 8h-13" /><rect x="22" y="5" width="16" height="6" fill="currentColor"/><path d="M38 8h8M46 4v8l6-4z" fill="currentColor"/>', '0 0 54 16'),
  round: svg('<path d="M10 4h22c8 0 12 2 14 4-2 2-6 4-14 4H10z" fill="currentColor"/><path d="M5 4v8" stroke-width="3"/>', '0 0 54 16'),
} as const
/** A team by the door it comes out of. */
const TEAM_OF: Readonly<Record<string, string>> = { lab: LAB_CREW, control: GUARDS }
/** The cards from the left. */
const ORDER: readonly Unit['kind'][] = ['keepers', 'team', 'helicopter']
const FATE_ICON: Readonly<Record<Fate, string>> = { home: ICON.home, carried: ICON.home, shot: ICON.home, dead: ICON.dead, gone: ICON.gone }

/** A figure drawn into a small canvas of its own, its ground a little above the bottom. */
export function portrait(figures: Figures, name: FigureName, pose: string, tint: Tint, w: number, h: number, wide: number, face = { x: 1, y: -0.2 }, variant = 0): HTMLCanvasElement {
  const c = document.createElement('canvas')
  const d = Math.min(2, window.devicePixelRatio || 1) * 1.5
  c.width = Math.round(w * d)
  c.height = Math.round(h * d)
  const f = figures.get(name, pose, 0, face, tint, variant)
  const px = wide * d
  const k = c.getContext('2d')!
  k.imageSmoothingQuality = 'high'
  k.drawImage(f.sheet, f.x, f.y, f.side, f.side, c.width / 2 - px / 2, c.height / 2 - px * 0.52, px, px)
  return c
}
/** Faces the screen's right, a little toward the eye. */
const SIDE = { x: 1, y: -1 }

const money = (m: number): string => {
  if (m < 0.005) return '$0'
  return m < 0.995 ? '-$' + Math.round(m * 100) * 10 + 'K' : '-$' + m.toFixed(1) + 'M'
}

export interface Bar {
  readonly root: HTMLElement
  readonly cards: readonly HTMLElement[]
  readonly arms: HTMLElement
  readonly evacuate: HTMLElement
  /** There while nothing is loose (`calm`). */
  readonly leave: HTMLElement
  /** The bar's height in pixels, which the map keeps clear of. */
  height(): number
  sync(e: Escape, chosen: number | null): void
  /** What each unit calls over its card, by its number; null: nobody calls. */
  calls(says: ReadonlyMap<number, string> | null): void
  /** The cameras' pictures of what is out, `seconds` on. */
  roll(e: Escape, seconds: number): void
  /** The whole of it in pictures, once it is over. */
  bill(r: EscapeResult): void
}

/** What a unit calls the first time anybody sits here. */
export const callOf = (e: Escape, u: Unit, it: string): string =>
  u.kind === 'keepers' && wouldFollow(e) ? CREW_CALLS.feeds(it) : u.kind !== 'team' ? CREW_CALLS[u.kind](it) : CREW_CALLS[({ lab: 'lab', control: 'guards' } as const)[e.park.buildings.find((b) => b.id === u.building)?.kind as 'lab'] ?? 'station'](it)

/** `numbers`: a numeral for a unit that has one like it, the same on its card and beside it on the map. */
export function createBar(e: Escape, figures: Figures, numbers: ReadonlyMap<number, string>): Bar {
  const root = document.createElement('div')
  const make = (cls: string, html = '', tag = 'div'): HTMLElement => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el }
  const bar = make(e.units.length > 3 ? 'ctl-bar many' : 'ctl-bar')
  const placed = [...e.units].sort((p, q) => ORDER.indexOf(p.kind) - ORDER.indexOf(q.kind) || (numbers.get(p.id) ?? '').localeCompare(numbers.get(q.id) ?? ''))
  const cards: HTMLElement[] = []
  for (const u of placed) {
    const card = make('ctl-card')
    const name: FigureName = u.kind === 'team' ? 'truck' : u.kind
    const words = make('', `<b>${u.kind === 'team' ? TEAM_OF[e.park.buildings.find((b) => b.id === u.building)?.kind ?? ''] ?? CREW_WORD.team : CREW_WORD[u.kind]}${numbers.has(u.id) ? ` <q>${numbers.get(u.id)}</q>` : ''}</b><i></i>`)
    card.append(portrait(figures, name, u.kind === 'team' ? 'ride' : u.kind === 'helicopter' ? 'post' : 'stand', 'crew', 66, 66, u.kind === 'helicopter' ? 100 : 72, SIDE), words)
    card.dataset.unit = String(u.id)
    card.dataset.tip = CREW_DOES[u.kind]
    bar.append(card)
    cards[u.id] = card
  }
  const arms = make('ctl-arms', `<span class="stun" data-tip="${ARMS_DOES.stun}">${ICON.dart}${ARMS_WORD.stun}<b></b></span><span class="lethal" data-tip="${ARMS_DOES.lethal}">${ICON.round}${ARMS_WORD.lethal}<b></b></span>`, 'button')
  arms.setAttribute('role', 'switch')
  const evacuate = make('ctl-evac', `${ICON.door}<span>${EVACUATE}<b></b></span>`, 'button'), left = evacuate.querySelector('b')!
  evacuate.dataset.tip = EVACUATE_DOES
  const out = make('ctl-out')
  const leave = make('ctl-leave', LEAVE_REST.says, 'button')
  leave.dataset.tip = LEAVE_REST.does
  leave.hidden = true
  bar.append(out, arms, evacuate)
  bar.append(leave)
  const beasts = e.beasts.map((b) => {
    const row = make('ctl-beast')
    const film = document.createElement('canvas')
    film.width = INSET.w * 2
    film.height = INSET.h * 2
    row.append(film, make('', '', 'span'), make('', '', 'span'))
    ;(row.children[1] as HTMLElement).textContent = b.name
    out.append(row)
    return { row, was: '', film, gone: 0, strode: 0 }
  })
  const sum = make('ctl-sum')
  const bill = make('ctl-bill')
  bill.hidden = true
  bill.style.display = 'none'
  root.append(sum, bar, bill)
  const was: string[] = []
  let sumWas = ''
  const stateOf = (b: Beast): string => (b.fate ? `over|${FATE_ICON[b.fate]}` : b.mood === 'follow' || b.mood === 'in' ? `calm|${ICON.led}` : !loose(b) || b.mood === 'slowed' ? `calm|${ICON.sleep}` : `|${b.seen ? ICON.eye : ICON.lost}`)
  return {
    root, cards, arms, evacuate, leave,
    height: () => bar.getBoundingClientRect().height || 92,
    calls(says) {
      for (const u of e.units) {
        const card = cards[u.id]!, text = says?.get(u.id) ?? '', on = card.querySelector('.ctl-call')
        if ((on?.textContent ?? '') === text) continue
        on?.remove()
        if (text) { const call = make('ctl-call'); call.textContent = text; card.append(call) }
      }
    },
    sync(s, chosen) {
      s.units.forEach((u, i) => {
        const off = u.grounded || !armed(u)
        // One on the road from another area fills as it comes near.
        const under = u.comesAt > 0 ? `<u><em style="width:${Math.round((25 * s.tick) / u.comesAt) * 4}%"></em></u><b>${Math.ceil((u.comesAt - s.tick) / CONTROL_TICKS)} s</b>` : u.kind === 'helicopter' ? `<u><em style="width:${Math.round((100 * (u.mode === 'fill' ? 1 - (u.until - s.tick) / ticks(HELI.fills) : u.fuel / ticks(HELI.fuel))) / 4) * 4}%"></em></u>` : Array.from({ length: u.men }, (_, k) => `<s${k < u.down ? ' class="d"' : ''}></s>`).join('')
        const key = `${off}|${chosen === u.id}|${under}`
        if (was[i] === key) return
        was[i] = key
        cards[i]!.classList.toggle('off', off)
        cards[i]!.classList.toggle('on', chosen === u.id)
        cards[i]!.classList.toggle('comes', u.comesAt > 0)
        cards[i]!.querySelector('i')!.innerHTML = under
      })
      arms.children[0]!.classList.toggle('on', s.arms === 'stun')
      arms.children[1]!.classList.toggle('on', s.arms === 'lethal')
      arms.setAttribute('aria-checked', String(s.arms === 'lethal'))
      const none = nobodyLeft(s)
      arms.classList.toggle('off', none)
      ;(['stun', 'lethal'] as const).forEach((k, i) => { const small = arms.children[i]!.querySelector('b')!, says = none ? (i ? ARMS_SMALL.nobody : '') : ARMS_SMALL[k]; if (small.textContent !== says) small.textContent = says })
      evacuate.classList.toggle('on', s.evacuated)
      // How many are still to get out, down to none: pressed, it seemed to do nothing for a while (breeds-3).
      const here = s.guests.filter(about).length, still = (s.evacuated ? EVACUATE_SMALL.left : EVACUATE_SMALL.asks)(here)
      if (left.textContent !== still) left.textContent = still
      s.beasts.forEach((b, i) => {
        const now = stateOf(b)
        if (beasts[i]!.was === now) return
        beasts[i]!.was = now
        const [cls, icon] = now.split('|') as [string, string]
        beasts[i]!.row.className = `ctl-beast ${cls}`
        beasts[i]!.row.children[2]!.innerHTML = icon
      })
      const text = `${s.guestsHurt ? `<span class="hurt">${ICON.hurt}${s.guestsHurt} ${HURT_WORD.guests}</span>` : ''}${s.menHurt ? `<span class="hurt">${ICON.man}${s.menHurt} ${HURT_WORD.men}</span>` : ''}<span>${money(billNow(s))}</span>`
      if (text !== sumWas) sum.innerHTML = sumWas = text
    },
    roll(s, seconds) {
      s.beasts.forEach((b, i) => film(beasts[i]!, b, figures, seconds, s.case.rain))
    },
    bill(r) {
      if (bill.style.display === 'none') {
        bill.hidden = false
        bill.style.display = ''
        const animals = make('')
        r.animals.forEach((a, i) => {
          const b = e.beasts[i]!
          const box = make('a', '', 'span')
          box.append(portrait(figures, b.species, a.fate === 'dead' ? 'dead' : 'stand', a.fate === 'dead' || a.fate === 'gone' ? 'home' : a.hurt ? 'out' : 'asleep', 110, 88, 104, SIDE, figures.of(b.pen)), make('', '', 'span'))
          box.lastElementChild!.innerHTML = `${FATE_ICON[a.fate]}`
          box.lastElementChild!.append(a.name)
          box.style.color = a.fate === 'dead' || a.fate === 'gone' ? LOOK.out : LOOK.asleep
          animals.append(box)
        })
        const people = make('', `<span style="color:${r.hurt ? LOOK.out : LOOK.dim}">${ICON.hurt}${r.hurt} ${HURT_WORD.guests}</span>${r.menHurt ? `<span style="color:${LOOK.out}">${ICON.man}${r.menHurt} ${HURT_WORD.men}</span>` : ''}`)
        bill.append(animals, people, make('', '', 'strong'))
      }
      // One sum, here, in the corner and in what the assistant says: it was counted up before the player, who read three (isle-1).
      bill.lastElementChild!.textContent = money(r.billM)
      sum.lastElementChild!.textContent = money(r.billM)
    },
  }
}

/**
 * What the nearest camera has of an animal: its own body as it goes, the ground passing under it; and when nothing sees
 * it, snow. The far side of the glass, so it is dark, coarse and a little behind.
 */
function film(at: { readonly film: HTMLCanvasElement; gone: number; strode: number }, b: Beast, figures: Figures, seconds: number, wet: boolean): void {
  const k = at.film.getContext('2d')!
  const w = at.film.width, h = at.film.height
  at.gone = Math.max(0, Math.min(1, at.gone + (b.seen ? -seconds * 5 : seconds * 3)))
  at.strode += b.pace * seconds
  k.fillStyle = '#0a1012'
  k.fillRect(0, 0, w, h)
  const right = b.face.x - b.face.y >= 0 ? 1 : -1
  const down = h * 0.74
  // The ground: marks going by, nearer ones faster.
  for (let r = 0; r < 5; r++) {
    const y = down - 16 + r * r * 5.2, gap = 46 + r * 26
    k.fillStyle = `rgba(120,150,150,${0.1 + r * 0.05})`
    for (let x = -((at.strode * (9 + r * 5) * right) % gap) - gap; x < w + gap; x += gap) k.fillRect(x + r * 13, y, 12 + r * 6, 1.5 + r * 0.5)
  }
  // Something upright behind it goes by too.
  k.fillStyle = 'rgba(95,125,120,.2)'
  for (let i = -1; i < 4; i++) { const x = i * 130 - ((at.strode * 6 * right) % 130); k.fillRect(x, down - 96, 5, 84); k.beginPath(); k.ellipse(x + 2, down - 100, 24, 20, 0, 0, 7); k.fill() }
  if (b.fate !== 'gone' && at.gone < 1) {
    const asleep = b.mood === 'asleep', moving = b.pace > 0.4
    const pose = b.fate === 'dead' ? 'dead' : asleep ? 'sleep' : b.mood === 'maul' ? 'eat' : moving ? 'run' : 'stand'
    const n = framesOf(b.species, pose)
    const frame = n <= 1 ? 0 : Math.floor(pose === 'eat' ? at.gone + performance.now() / 160 : (at.strode / (b.wild.run * clipSeconds(b.species, 'run') * (b.wild.large ? 1.1 : 0.85))) * n)
    const f = figures.get(b.species, pose, frame, { x: right, y: -right }, b.fate === 'dead' ? 'home' : asleep || b.mood === 'follow' || b.mood === 'slowed' || b.fate !== null ? 'asleep' : 'out', figures.of(b.pen))
    const wide = b.species === 'diplodocus' ? h * 1.35 : h * 1.08
    k.imageSmoothingEnabled = false
    k.drawImage(f.sheet, f.x, f.y, f.side, f.side, w / 2 - wide / 2, down - wide * f.foot + 4, wide, wide)
  }
  if (wet) { k.fillStyle = 'rgba(150,190,205,.22)'; for (let i = 0; i < 26; i++) k.fillRect(Math.random() * w, Math.random() * h, 1.5, 22) }
  if (at.gone > 0) {
    // Snow.
    k.fillStyle = `rgba(6,8,9,${0.75 * at.gone})`
    k.fillRect(0, 0, w, h)
    for (let i = 0; i < 520 * at.gone * (COMFORT.flash < 1 ? 0 : 1); i++) { k.fillStyle = `rgba(200,215,215,${0.08 + Math.random() * 0.3})`; k.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 2) }
  }
  k.fillStyle = 'rgba(0,0,0,.28)'
  for (let y = 0; y < h; y += 4) k.fillRect(0, y, w, 1.5)
  k.fillStyle = 'rgba(5,7,8,.7)'
  k.fillRect(0, h - 48, w, 48)
}
