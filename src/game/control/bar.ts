/**
 * The control screen's own furniture: along the bottom a card for each team, the switch between darts and live rounds, the button that
 * clears a part of the park; at the top who has died and what it has cost. All of it answers on the press, and has a key.
 */
import { ARMS_KEY, ARMS_SMALL, ARMS_WORD, CLEAR, COUNT_WORD, GUESTS_AWAY, LEAVE_REST, REACH_IN, TEAM_IS, TEAM_WORD } from '../../core/view/controlWords.ts'
import { deathLines } from '../../core/view/deathLines.ts'
import { CLEAR as CLEARS, CONTROL_TICKS, ticks } from '../../core/data/control.ts'
import { arrives } from '../../core/control/forecast.ts'
import type { EscapeResult } from '../../core/control/result.ts'
import { weightOf } from '../../core/running/weight.ts'
import { armed, loose, nobodyLeft, type Arms, type Escape, type Fate, type Unit } from '../../core/control/state.ts'
import { askMark } from '../bar/ask.ts'
import { esc } from '../builder/panels.ts'
import type { FigureName, Figures } from './figures.ts'
import { GONE_PATH, LOOK, clockOf, saidIn, type Tint } from './look.ts'

export const CSS = `
.ctl{position:absolute;inset:0;overflow:hidden;background:${LOOK.glass};color:${LOOK.line};font:700 14px/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;user-select:none;-webkit-user-select:none;touch-action:none;cursor:default}
.ctl canvas{display:block}
.ctl-map{position:absolute;inset:0;width:100%;height:100%}
.ctl-glass{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.17) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 46%,transparent 58%,rgba(0,0,0,.5) 100%);box-shadow:inset 0 0 90px rgba(120,190,205,.07)}
.ctl-bar{position:absolute;left:0;right:0;bottom:0;height:calc(92px*var(--u));display:flex;align-items:stretch;gap:calc(8px*var(--u));padding:calc(9px*var(--u)) calc(14px*var(--u));box-sizing:border-box;background:linear-gradient(${LOOK.panel}e6,${LOOK.panel});border-top:1px solid ${LOOK.panelLine}}
.ctl-card{position:relative;display:flex;align-items:center;gap:calc(6px*var(--u));padding:0 calc(14px*var(--u)) 0 calc(4px*var(--u));min-width:calc(184px*var(--u));background:#0f1618;border:1px solid ${LOOK.panelLine};cursor:grab;font-size:calc(14px*var(--u));color:${LOOK.crew};flex:0 0 auto}
.ctl-card canvas{width:calc(66px*var(--u));height:calc(66px*var(--u));pointer-events:none}
/* Four teams: their trucks smaller, so that all of the bar has its place. */
.ctl-bar.many .ctl-card{min-width:0;padding-right:calc(9px*var(--u));gap:calc(2px*var(--u))}
.ctl-bar.many .ctl-card canvas{width:calc(50px*var(--u));height:calc(50px*var(--u))}
.ctl-bar.many .ctl-arms button{width:calc(94px*var(--u))}
.ctl-card b{display:block;pointer-events:none}
.ctl-card i{display:flex;align-items:center;gap:calc(4px*var(--u));height:calc(18px*var(--u));margin:calc(4px*var(--u)) 0 calc(12px*var(--u));font-style:normal;pointer-events:none}
.ctl-card i s{display:flex;text-decoration:none;margin-right:calc(-1.5px*var(--u))}
.ctl-card i s svg{width:calc(10px*var(--u));height:calc(12px*var(--u));fill:currentColor}
.ctl-card i s.d svg{fill:none;stroke:${LOOK.out};stroke-width:1.2}
.ctl-card i em{display:flex;align-items:center;gap:calc(4px*var(--u));font:800 calc(17px*var(--u))/1 ${LOOK.font};letter-spacing:0;margin-left:calc(6px*var(--u));text-transform:none;white-space:nowrap}
.ctl-card i em small{font-size:calc(11.5px*var(--u))}
.ctl-card i em svg{width:calc(14px*var(--u));height:calc(14px*var(--u));fill:currentColor}
.ctl-card>span svg{position:absolute;right:calc(9px*var(--u));bottom:calc(9px*var(--u));width:calc(34px*var(--u));height:calc(12px*var(--u));color:${LOOK.asleep}}
.ctl-card.lethal>span svg{color:${LOOK.out}}
.ctl-card q{quotes:none;display:inline-block;min-width:calc(17px*var(--u));padding:calc(2px*var(--u)) 0;margin-left:calc(2px*var(--u));text-align:center;letter-spacing:0;color:#140c00;background:${LOOK.crew}}
.ctl-card.on q{color:${LOOK.crew};background:#140c00}
.ctl-card.off q{background:${LOOK.dim}}
.ctl-card:hover{border-color:${LOOK.crew}}
.ctl-card.on{background:${LOOK.crew};color:#140c00;border-color:${LOOK.crew};cursor:grabbing}
.ctl-card.on svg{color:#140c00}
.ctl-card.off{color:${LOOK.dim};cursor:default;border-color:${LOOK.panelLine};opacity:.55}.ctl-arms{display:flex;border:1px solid ${LOOK.panelLine};background:#0f1618;flex:0 0 auto}
.ctl-arms button{padding:0;border:0;background:none;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(8px*var(--u));width:calc(108px*var(--u));font-size:calc(15px*var(--u));color:#b9c6c9}
.ctl-arms svg{width:calc(56px*var(--u));height:calc(20px*var(--u))}
.ctl-arms button.on.stun{background:#15323b;color:#a9e2f2;box-shadow:inset 0 calc(-4px*var(--u)) ${LOOK.asleep}}
.ctl-arms button.on.lethal{background:#3b120e;color:#ffb1a8;box-shadow:inset 0 calc(-4px*var(--u)) ${LOOK.out}}
.ctl-arms button:hover:not(.on){color:#fff}
.ctl-arms b{font:600 calc(11.5px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap;margin-top:calc(-4px*var(--u))}
.ctl-arms.off button{cursor:default;background:none!important;box-shadow:none!important;color:${LOOK.dim}!important}
.ctl-key{position:relative;display:flex}
.ctl-key>kbd{position:absolute;left:50%;top:calc(-19px*var(--u));transform:translateX(-50%);padding:calc(3px*var(--u)) calc(8px*var(--u));border:1px solid ${LOOK.panelLine};background:${LOOK.panel};color:${LOOK.line};font:700 calc(11.5px*var(--u))/1 ${LOOK.font};letter-spacing:.04em;text-transform:none;pointer-events:none}
.ctl-card>kbd{position:absolute;left:calc(5px*var(--u));top:calc(5px*var(--u));color:inherit;opacity:.75;font:700 calc(11.5px*var(--u))/1 ${LOOK.font}}
.ctl-clear{position:relative;display:flex;align-items:center;gap:calc(12px*var(--u));padding:0 calc(18px*var(--u));border:1px solid ${LOOK.gate};background:#0f1618;color:${LOOK.gate};font:700 calc(15px*var(--u))/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;text-align:left;cursor:pointer;overflow:hidden;min-width:calc(232px*var(--u))}
.ctl-clear svg{width:calc(30px*var(--u));height:calc(34px*var(--u))}
.ctl-clear b{display:block;margin-top:calc(6px*var(--u));font:600 calc(12px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap}
.ctl-clear:hover{background:#12241b}
.ctl-clear.waits{color:${LOOK.dim};border-color:${LOOK.panelLine}}
.ctl-clear u{position:absolute;left:0;bottom:0;height:calc(4px*var(--u));background:${LOOK.gate}}
.ctl-room{flex:1 1 0;min-width:0;pointer-events:none}
.ctl-call{position:absolute;left:0;bottom:calc(100% + 12px*var(--u));width:max(100%,calc(210px*var(--u)));box-sizing:border-box;padding:calc(8px*var(--u)) calc(11px*var(--u));background:#0f1618;border:1px solid ${LOOK.crew};color:${LOOK.crew};font:600 calc(15px*var(--u))/1.32 system-ui,sans-serif;letter-spacing:0;text-transform:none;text-align:left;white-space:normal;pointer-events:none;z-index:3}
.ctl-key>.ctl-call{left:auto;right:0;bottom:calc(100% + 26px*var(--u));width:calc(300px*var(--u));border-color:${LOOK.gate};color:${LOOK.gate}}
.ctl-leave{position:absolute;right:calc(14px*var(--u));bottom:calc(100% + 26px*var(--u));padding:calc(11px*var(--u)) calc(18px*var(--u));border:0;background:${LOOK.asleep};color:#0b1012;font:700 calc(16px*var(--u))/1.1 ${LOOK.font};cursor:pointer}
.ctl-leave[hidden]{display:none}
.ctl-sum{position:absolute;right:calc(22px*var(--u));top:calc(18px*var(--u));display:flex;align-items:center;gap:calc(18px*var(--u));height:calc(44px*var(--u));padding:0 calc(14px*var(--u));background:rgba(9,13,14,.82);font-size:calc(18px*var(--u));font-variant-numeric:tabular-nums;pointer-events:none}
.ctl-sum span{display:flex;align-items:center;gap:calc(7px*var(--u))}
.ctl-sum svg{height:calc(24px*var(--u));width:calc(24px*var(--u))}
.ctl-sum .dead{color:${LOOK.people};font-size:calc(24px*var(--u))}
.ctl-sum .hurt{color:${LOOK.crew}}
.ctl-bill{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:max-content;max-width:94%;box-sizing:border-box;display:flex;flex-direction:column;gap:calc(16px*var(--u));align-items:center;padding:calc(24px*var(--u)) calc(38px*var(--u));background:rgba(7,10,11,.94);border:1px solid ${LOOK.panelLine};pointer-events:none}
.ctl-bill div{display:flex;gap:calc(26px*var(--u));align-items:center;font-size:calc(22px*var(--u))}
.ctl-bill div span{display:flex;gap:calc(8px*var(--u));align-items:center}
.ctl-bill svg{height:calc(28px*var(--u));width:calc(28px*var(--u))}
.ctl-bill canvas{width:calc(110px*var(--u));height:calc(88px*var(--u))}
.ctl-bill .a{flex-direction:column;gap:calc(6px*var(--u));font-size:calc(15px*var(--u))}
.ctl-bill .ctl-deaths{flex-direction:column;gap:calc(9px*var(--u))}
.ctl-bill .ctl-deaths p{margin:0;font:600 calc(17px*var(--u))/1.25 ${LOOK.font};letter-spacing:0;text-transform:none;color:${LOOK.people}}
.ctl-bill .b-ask.b-ask.b-ask{position:absolute;right:calc(6px*var(--u));top:calc(4px*var(--u));scale:var(--u);transform-origin:100% 0;color:${LOOK.line};pointer-events:auto}.ctl-bill .b-ask.b-ask.b-ask:hover{background:none;color:#fff}
.ctl-bill strong{font-size:calc(30px*var(--u));font-variant-numeric:tabular-nums;color:${LOOK.line}}
.ctl-bill strong.away{margin-top:calc(-6px*var(--u));font-size:calc(22px*var(--u));letter-spacing:0;text-transform:none;color:${LOOK.out}}
`

const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
export const ICON = {
  /** Somebody who lies there. */
  dead: svg('<circle cx="4.5" cy="16" r="2.5" fill="currentColor" stroke="none"/><path d="M8.5 17.5h12M10 13.5l5 4"/>'),
  man: svg('<circle cx="12" cy="6" r="3" fill="currentColor" stroke="none"/><path d="M6 21v-5a6 6 0 0 1 12 0v5M9 15l6 3"/>'),
  clear: svg('<path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor"/><path d="M17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14"/>'),
  home: svg('<path d="M3 20V8M9 20V8M15 20V8M21 20V8M1 11h22M1 16h22"/>'),
  lost: svg('<path d="M5 5l14 14M19 5L5 19"/>'),
  gone: svg(`<path d="${GONE_PATH}"/>`),
  stun: svg('<path d="M2 8h9M24 8h-13" /><rect x="22" y="5" width="16" height="6" fill="currentColor"/><path d="M38 8h8M46 4v8l6-4z" fill="currentColor"/>', '0 0 54 16'),
  lethal: svg('<path d="M10 4h22c8 0 12 2 14 4-2 2-6 4-14 4H10z" fill="currentColor"/><path d="M5 4v8" stroke-width="3"/>', '0 0 54 16'),
} as const
const FATE_ICON: Readonly<Record<Fate, string>> = { home: ICON.home, carried: ICON.home, shot: ICON.home, dead: ICON.lost, gone: ICON.gone }
/** One of a team, head and shoulders; and a clock with so many seconds to go, as beside the numbers on the map. */
const MAN = '<svg viewBox="0 0 10 12"><circle cx="5" cy="3.2" r="2.6"/><path d="M.6 12V9.6a4.4 3.4 0 0 1 8.8 0V12z"/></svg>'
const clock = (seconds: number): string => {
  const a = Math.PI * 2 * Math.min(0.999, clockOf(seconds)), x = 8 + 5 * Math.sin(a), y = 8 - 5 * Math.cos(a)
  return `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8V3A5 5 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z"/></svg>`
}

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
  /** By the team's number among the units; the keepers have none. */
  readonly cards: ReadonlyMap<number, HTMLElement>
  readonly arms: Readonly<Record<Arms, HTMLElement>>
  readonly clear: HTMLElement
  /** There while nothing is loose. */
  readonly leave: HTMLElement
  /** `arms`: which of the two is lit. */
  /** `near`: by whom those stand whom CLEAR would send away next. */
  sync(e: Escape, chosen: number | null, arms: Arms, near: string | null): void
  /** What is called over a team's card, by its number, or over the button that clears; null: nobody calls. */
  calls(says: { readonly over: number | 'clear'; readonly text: string } | null): void
  /** The whole of it in pictures, once it is over. */
  bill(r: EscapeResult): void
  /** The bill put away: the player has read it. */
  billRead(): void
}

/** `numbers`: a numeral for a team that has one like it, the same on its card and beside it on the map. `big`: it is the great one. */
export function createBar(e: Escape, figures: Figures, numbers: ReadonlyMap<number, string>, big = false): Bar {
  const root = document.createElement('div')
  const make = (cls: string, html = '', tag = 'div'): HTMLElement => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el }
  const bar = make(e.units.length > 4 ? 'ctl-bar many' : 'ctl-bar'), cards = new Map<number, HTMLElement>()
  const teams = e.units.filter((u) => u.kind === 'team').sort((p, q) => (numbers.get(p.id) ?? '').localeCompare(numbers.get(q.id) ?? ''))
  for (const u of teams) {
    const card = make('ctl-card')
    card.append(portrait(figures, 'truck', 'ride', 'crew', 66, 66, 78, SIDE), make('', `<b>${TEAM_WORD}${numbers.has(u.id) ? ` <q>${numbers.get(u.id)}</q>` : ''}</b><i></i>`), make('', '', 'span'))
    card.dataset.unit = String(u.id)
    bar.append(card)
    cards.set(u.id, card)
  }
  const keyed = (el: HTMLElement, key: string): HTMLElement => { const at = make('ctl-key'); at.append(el, make('', key, 'kbd')); return at }
  const arms = { stun: make('stun', '', 'button'), lethal: make('lethal', '', 'button') }, two = make('ctl-arms')
  for (const a of ['stun', 'lethal'] as const) { arms[a].innerHTML = `${ICON[a]}${ARMS_WORD[a]}<b>${ARMS_SMALL[a]}</b>`; two.append(keyed(arms[a], ARMS_KEY[a])) }
  const clear = make('ctl-clear', `${ICON.clear}<span>${CLEAR.says}<b>${CLEAR.small}</b></span><u></u>`, 'button'), clears = keyed(clear, CLEAR.key), waits = clear.querySelector('u')!, whom = clear.querySelector('b')!
  const leave = make('ctl-leave', LEAVE_REST, 'button')
  leave.hidden = true
  bar.append(make('ctl-room'), two, clears, leave)
  const sum = make('ctl-sum'), bill = make('ctl-bill')
  bill.style.display = 'none'
  root.append(sum, bar, bill)
  const was = new Map<number, string>()
  let sumWas = '', calledWas = ''
  /** What `--u` is for the page, and how much of it the bar has: with four teams, large words and a small window CLEAR stood outside the window (2026-12-29). It never grows back while the page is as it is. */
  let of = 0, share = 1
  const fits = (): void => {
    const u = Number(bar.closest<HTMLElement>('.ctl')?.style.getPropertyValue('--u'))
    if (!u || !bar.clientWidth) return
    if (u !== of) { of = u; share = 1; bar.style.removeProperty('--u') }
    if (bar.scrollWidth <= bar.clientWidth) return
    share *= (bar.clientWidth / bar.scrollWidth) * 0.98
    bar.style.setProperty('--u', String(u * share))
  }
  return {
    root, cards, arms, clear, leave,
    calls(says) {
      const key = says ? `${says.over}|${says.text}` : ''
      if (key === calledWas) return
      calledWas = key
      bar.querySelector('.ctl-call')?.remove()
      if (!says) return
      const call = make('ctl-call')
      call.textContent = says.text
      ;(says.over === 'clear' ? clears : cards.get(says.over))?.append(call)
    },
    sync(s, chosen, fires, near) {
      let anew = false
      for (const u of teams) {
        const card = cards.get(u.id)!, off = !armed(u), aimed = u.aim && 'beast' in u.aim ? s.beasts[u.aim.beast]! : null
        // On its way: when it can fire, the same number as over its truck; with nobody to go to, when it is here. The men who are hurt are empty.
        const goes = aimed && loose(aimed) && u.mode !== 'stand' ? aimed : null, left = off ? null : goes ? arrives(s, u, goes) : u.comesAt > s.tick ? (u.comesAt - s.tick) / CONTROL_TICKS : null
        const seconds = off ? (big ? TEAM_IS.gone : `${TEAM_IS.nobody} <small>${TEAM_IS.till}</small>`) : left === null ? '' : Number.isFinite(left) ? `<small>${esc(REACH_IN(goes?.name))}</small> ${clock(left)}${saidIn(left)}` : TEAM_IS.noWay
        const under = `${Array.from({ length: u.men }, (_, k) => `<s${k < u.down ? ' class="d"' : ''}>${MAN}</s>`).join('')}${seconds ? `<em>${seconds}</em>` : ''}`, key = `${off}|${chosen === u.id}|${u.arms}|${under}`
        if (was.get(u.id) === key) continue
        was.set(u.id, key)
        anew = true
        card.className = `ctl-card ${u.arms}${off ? ' off' : ''}${chosen === u.id ? ' on' : ''}`
        card.querySelector('i')!.innerHTML = under
        card.lastElementChild!.classList.contains('ctl-call') || (card.children[2]!.innerHTML = ICON[u.arms])
      }
      for (const a of ['stun', 'lethal'] as const) { arms[a].classList.toggle('on', fires === a); arms[a].setAttribute('aria-pressed', String(fires === a)) }
      two.classList.toggle('off', nobodyLeft(s))
      const wait = Math.max(0, s.callsAt - s.tick) / ticks(CLEARS.every)
      clear.classList.toggle('waits', wait > 0)
      const under = wait > 0 ? CLEAR.ready(Math.ceil(wait * CLEARS.every)) : near ? CLEAR.near(near) : CLEAR.small
      if (whom.textContent !== under) whom.textContent = under
      if (anew || Number(bar.closest<HTMLElement>('.ctl')?.style.getPropertyValue('--u')) !== of) fits()
      waits.style.width = `${Math.round((wait ? 1 - wait : 0) * 100)}%`
      const text = `${s.killed ? `<span class="dead">${ICON.dead}${s.killed} ${COUNT_WORD.dead}</span>` : ''}${s.menHurt ? `<span class="hurt">${ICON.man}${s.menHurt} ${COUNT_WORD.men(s.menHurt)}</span>` : ''}`
      if (text !== sumWas) { sum.innerHTML = sumWas = text; sum.style.visibility = text ? '' : 'hidden' }
    },
    billRead() { bill.remove() },
    bill(r) {
      if (bill.style.display !== 'none') return
      bill.style.display = ''
      sum.style.visibility = 'hidden'
      // Nothing is loose any more: what it all brings can be read, and the bill waits meanwhile.
      bill.insertAdjacentHTML('beforeend', askMark('after-an-escape'))
      const animals = make('')
      r.animals.forEach((a, i) => {
        const b = e.beasts[i]!, box = make('a', '', 'span'), lost = a.fate === 'dead' || a.fate === 'gone'
        box.append(portrait(figures, b.species, a.fate === 'dead' ? 'dead' : a.fate === 'carried' ? 'sleep' : 'stand', lost ? 'home' : 'asleep', 110, 88, 104, SIDE, figures.of(b.pen)), make('', FATE_ICON[a.fate], 'span'))
        box.lastElementChild!.append(a.name)
        box.style.color = lost ? LOOK.out : LOOK.asleep
        animals.append(box)
      })
      const people = make('', `<span style="color:${r.killed ? LOOK.people : LOOK.dim}">${ICON.dead}${r.killed} ${COUNT_WORD.dead}</span>${r.menHurt ? `<span style="color:${LOOK.crew}">${ICON.man}${r.menHurt} ${COUNT_WORD.men(r.menHurt)}</span>` : ''}`)
      // Whose fault each was; those that were alike in one line, with how many they were, for the lines are to add up to the number over them.
      const says = deathLines(r.deaths ?? [], (pen) => r.animals.find((a) => a.pen === pen)?.name ?? '', (building) => ((u) => (u ? `${TEAM_WORD}${numbers.has(u.id) ? ` ${numbers.get(u.id)}` : ''}` : ''))(teams.find((u) => u.building === building)))
      const lines = make('ctl-deaths'), weighs = weightOf((r.deaths ?? []).map((d) => d.fault))
      for (const { text } of says) { const p = document.createElement('p'); p.textContent = text; lines.append(p) }
      bill.append(animals, people, ...(says.length ? [lines] : []), make('', money(r.billM), 'strong'), ...(r.killed ? [make('away', GUESTS_AWAY(weighs.share, weighs.months), 'strong')] : []))
    },
  }
}
