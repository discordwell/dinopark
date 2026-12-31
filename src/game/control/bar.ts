/**
 * The control screen's own furniture: along the bottom a card for each team, the switch between darts and live rounds, the button that
 * clears a part of the park; at the top who has died and what it has cost. All of it answers on the press, and has a key.
 */
import { cardLine, type Waits } from '../../core/view/controlCard.ts'
import { ARMS_KEY, ARMS_SMALL, ARMS_WORD, CLEAR, TEAM_IS, TEAM_WORD, WILL } from '../../core/view/controlWords.ts'
import { COUNT_WORD } from '../../core/view/outWords.ts'
import { CLEAR as CLEARS, ticks } from '../../core/data/control.ts'
import type { EscapeResult } from '../../core/control/result.ts'
import type { Told } from '../../core/running/weight.ts'
import { armed, nobodyLeft, type Arms, type Escape } from '../../core/control/state.ts'
import { BAR, barSize } from './barSize.ts'
import type { FigureName, Figures } from './figures.ts'
import { DEAD, ENDING_CSS, GUARD, fillEnding, svg } from './ending.ts'
import { LOOK, clockOf, saidIn, type Tint } from './look.ts'

export const CSS = `${ENDING_CSS}
.ctl{position:absolute;inset:0;overflow:hidden;background:${LOOK.glass};color:${LOOK.line};font:700 14px/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;user-select:none;-webkit-user-select:none;touch-action:none;cursor:default}
.ctl canvas{display:block}
.ctl-map{position:absolute;inset:0;width:100%;height:100%}
.ctl-glass{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.17) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 46%,transparent 58%,rgba(0,0,0,.5) 100%);box-shadow:inset 0 0 90px rgba(120,190,205,.07)}
.ctl-bar{position:absolute;left:0;right:0;bottom:0;height:calc(${BAR.high}px*var(--u));display:flex;align-items:stretch;gap:calc(${BAR.gap}px*var(--u));padding:calc(${BAR.over}px*var(--u)) calc(${BAR.pad}px*var(--u));box-sizing:border-box;background:linear-gradient(${LOOK.panel}f2,${LOOK.panel});border-top:1px solid ${LOOK.panelLine}}
/* No width here comes from what is written: see barSize.ts. */
.ctl-card,.ctl-arms,.ctl-clear{box-sizing:border-box;flex:0 0 auto;background:${LOOK.key}}
.ctl-card{position:relative;display:flex;align-items:stretch;gap:calc(9px*var(--u));width:calc(var(--card)*var(--u));padding:calc(${BAR.card.free}px*var(--u)) calc(9px*var(--u));border:1px solid ${LOOK.panelLine};cursor:grab;font-size:calc(14px*var(--u));color:${LOOK.crew}}
.ctl-card *{pointer-events:none}
.ctl-card canvas{flex:0 0 auto;align-self:center;width:calc(66px*var(--u));height:calc(66px*var(--u));margin-left:calc(-3px*var(--u))}
.ctl-card>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column}
.ctl-card b{display:flex;align-items:center;gap:calc(6px*var(--u));height:calc(${BAR.card.name}px*var(--u));white-space:nowrap}
.ctl-card i{display:flex;margin-left:auto;color:inherit}
.ctl-card i s{display:flex;text-decoration:none;margin-left:calc(-1.5px*var(--u))}
.ctl-card i svg{width:calc(10px*var(--u));height:calc(12px*var(--u));fill:currentColor}
.ctl-card i s.d svg{fill:none;stroke:${LOOK.out};stroke-width:1.2}
.ctl-card p{flex:1 1 0;min-height:0;margin:0;display:flex;align-items:flex-end;overflow:hidden;font:600 calc(13px*var(--u))/calc(${BAR.card.line}px*var(--u)) ${LOOK.font};letter-spacing:0;text-transform:none;overflow-wrap:anywhere}
.ctl-card em{display:flex;align-items:center;gap:calc(5px*var(--u));height:calc(${BAR.card.number}px*var(--u));font:800 calc(20px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap}
.ctl-card em svg{width:calc(16px*var(--u));height:calc(16px*var(--u));fill:currentColor}
.ctl-card>span{position:absolute;right:calc(9px*var(--u));bottom:calc(10px*var(--u));color:${LOOK.asleep}}
.ctl-card>span svg{display:block;width:calc(38px*var(--u));height:calc(13px*var(--u))}
.ctl-card.lethal>span{color:${LOOK.out}}
.ctl-card q{quotes:none;display:inline-block;min-width:calc(17px*var(--u));padding:calc(2px*var(--u)) 0;text-align:center;letter-spacing:0;color:${LOOK.onCrew};background:${LOOK.crew}}
.ctl-card.on q{color:${LOOK.crew};background:${LOOK.onCrew}}
.ctl-card.off q{background:${LOOK.dim}}
.ctl-card:hover{border-color:${LOOK.crew}}
.ctl-card.on{background:${LOOK.crew};color:${LOOK.onCrew};border-color:${LOOK.crew};cursor:grabbing}
.ctl-card.on canvas{background:${LOOK.onCrew}}
.ctl-card.on>span,.ctl-card.on i s.d svg{color:${LOOK.onCrew};stroke:${LOOK.onCrew}}
.ctl-card.off{color:${LOOK.dim};cursor:default;border-color:${LOOK.panelLine}}
.ctl-card.off canvas{opacity:.4}
.ctl-arms{display:flex;border:1px solid ${LOOK.panelLine}}
.ctl-arms button{padding:0 0 calc(5px*var(--u));border:0;background:none;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(4px*var(--u));box-sizing:border-box;width:calc(${BAR.gun}px*var(--u));font-size:calc(16px*var(--u));color:#b9c6c9}
.ctl-arms svg{width:calc(56px*var(--u));height:calc(17px*var(--u))}
.ctl-arms button.on.stun{background:#15323b;color:#a9e2f2;box-shadow:inset 0 calc(-4px*var(--u)) ${LOOK.asleep}}
.ctl-arms button.on.lethal{background:#3b120e;color:#ffb1a8;box-shadow:inset 0 calc(-4px*var(--u)) ${LOOK.out}}
.ctl-arms button:hover:not(.on){color:#fff}
.ctl-arms b{font:600 calc(13px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none;white-space:nowrap}
.ctl-arms em{display:flex;align-items:center;gap:calc(4px*var(--u));height:calc(16px*var(--u));font:800 calc(15px*var(--u))/1 ${LOOK.font};letter-spacing:0;text-transform:none}
.ctl-arms em svg{width:calc(14px*var(--u));height:calc(14px*var(--u));fill:currentColor}
.ctl-arms.off button{cursor:default;background:none!important;box-shadow:none!important;color:${LOOK.dim}!important}
.ctl-key{position:relative;display:flex}
.ctl-key>kbd{position:absolute;left:50%;top:calc(-21px*var(--u));transform:translateX(-50%);padding:calc(3px*var(--u)) calc(9px*var(--u));border:1px solid ${LOOK.panelLine};background:${LOOK.panel};color:${LOOK.line};font:700 calc(13px*var(--u))/1 ${LOOK.font};letter-spacing:.04em;text-transform:none;pointer-events:none}
.ctl-clear{position:relative;display:flex;align-items:center;gap:calc(12px*var(--u));width:calc(${BAR.clear}px*var(--u));padding:0 calc(16px*var(--u));border:1px solid ${LOOK.gate};color:${LOOK.gate};font:700 calc(16px*var(--u))/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;text-align:left;cursor:pointer;overflow:hidden}
.ctl-clear>svg{flex:0 0 auto;width:calc(30px*var(--u));height:calc(34px*var(--u))}
.ctl-clear b{display:block;margin-top:calc(6px*var(--u));font:600 calc(13px*var(--u))/1.15 ${LOOK.font};letter-spacing:0;text-transform:none;overflow-wrap:anywhere}
.ctl-clear:hover{background:#12241b}
.ctl-clear.waits{color:${LOOK.dim};border-color:${LOOK.panelLine}}
.ctl-clear.queued{color:${LOOK.gate};border-color:${LOOK.gate}}
.ctl-clear.no{animation:ctl-no .32s}@keyframes ctl-no{25%{translate:-5px}50%{translate:5px}75%{translate:-3px}}
.ctl-clear u{position:absolute;left:0;bottom:0;height:calc(4px*var(--u));background:${LOOK.gate}}
.ctl-room{flex:1 1 0;min-width:0;pointer-events:none}
.ctl-call{position:absolute;right:0;bottom:calc(100% + 28px*var(--u));width:calc(300px*var(--u));box-sizing:border-box;padding:calc(8px*var(--u)) calc(11px*var(--u));background:${LOOK.key};border:1px solid ${LOOK.gate};color:${LOOK.gate};font:600 calc(14px*var(--u))/1.32 ${LOOK.font};letter-spacing:0;text-transform:none;text-align:left;white-space:normal;pointer-events:none;z-index:3}
.ctl-sum{position:absolute;right:calc(22px*var(--u));top:calc(18px*var(--u));display:flex;align-items:center;gap:calc(18px*var(--u));height:calc(44px*var(--u));padding:0 calc(14px*var(--u));background:rgba(9,13,14,.82);font-size:calc(18px*var(--u));font-variant-numeric:tabular-nums;pointer-events:none}
.ctl-sum span{display:flex;align-items:center;gap:calc(7px*var(--u))}
.ctl-sum svg{height:calc(24px*var(--u));width:calc(24px*var(--u))}
.ctl-sum .dead{color:${LOOK.people};font-size:calc(24px*var(--u))}
.ctl-sum .hurt{color:${LOOK.crew}}
`

export const ICON = {
  dead: DEAD, man: GUARD,
  clear: svg('<path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor"/><path d="M17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14"/>'),
  stun: svg('<path d="M2 8h9M24 8h-13" /><rect x="22" y="5" width="16" height="6" fill="currentColor"/><path d="M38 8h8M46 4v8l6-4z" fill="currentColor"/>', '0 0 54 16'),
  lethal: svg('<path d="M10 4h22c8 0 12 2 14 4-2 2-6 4-14 4H10z" fill="currentColor"/><path d="M5 4v8" stroke-width="3"/>', '0 0 54 16'),
} as const
/** One of a team, head and shoulders; and a clock with so many seconds to go, as beside the numbers on the map. */
const MAN = '<svg viewBox="0 0 10 12"><circle cx="5" cy="3.2" r="2.6"/><path d="M.6 12V9.6a4.4 3.4 0 0 1 8.8 0V12z"/></svg>'
const clock = (seconds: number): string => {
  const a = Math.PI * 2 * Math.min(0.999, clockOf(seconds)), x = 8 + 5 * Math.sin(a), y = 8 - 5 * Math.cos(a)
  return `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8V3A5 5 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z"/></svg>`
}

/** A number of seconds with its clock, as mark-up; nothing where there is none. */
const secondsOf = (seconds: number | null): string => (seconds === null ? '' : `${clock(seconds)}${saidIn(seconds)}`)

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

export interface Bar {
  readonly root: HTMLElement
  /** By the team's number among the units; the keepers have none. */
  readonly cards: ReadonlyMap<number, HTMLElement>
  readonly arms: Readonly<Record<Arms, HTMLElement>>
  readonly clear: HTMLElement
  /** `arms`: which of the two is lit. */
  /** `near`: by whom those stand whom CLEAR would send away next; null: by none of them; 'nobody': there is no guest left to be sent; 'leaving': all in danger are on their way. `harmless`: what is out hurts nobody. `queued`: he has pressed it, and it goes as soon as it can. `unsent`: what it is worth to send each team that waits. `stops`: seconds till the animal is stopped with each of the two guns. */
  sync(e: Escape, chosen: number | null, arms: Arms, near: { readonly by: string; readonly harmless?: true } | 'nobody' | 'leaving' | null, queued: boolean, unsent: ReadonlyMap<number, Waits>, stops: Readonly<Record<Arms, number | null>>): void
  /** CLEAR was pressed and can do nothing now: why stands on it, and it shakes. */
  refused(): void
  /** What is called over the button that clears; null: nobody calls. */
  calls(says: string | null): void
  /** Sized for a window so wide, `u` pixels to one of 720 high (barSize.ts). */
  fit(width: number, u: number): void
  /** The whole of it in pictures, once it is over. */
  bill(r: EscapeResult, told: Told | null): void
  /** The bill put away: the player has read it. */
  billRead(): void
}

/** `numbers`: a numeral for a team that has one like it, the same on its card and beside it on the map. `big`: it is the great one. */
export function createBar(e: Escape, figures: Figures, numbers: ReadonlyMap<number, string>, big = false): Bar {
  const root = document.createElement('div')
  const make = (cls: string, html = '', tag = 'div'): HTMLElement => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el }
  const bar = make('ctl-bar'), cards = new Map<number, HTMLElement>()
  const teams = e.units.filter((u) => u.kind === 'team').sort((p, q) => (numbers.get(p.id) ?? '').localeCompare(numbers.get(q.id) ?? ''))
  for (const u of teams) {
    const card = make('ctl-card')
    card.append(portrait(figures, 'truck', 'ride', 'crew', 66, 66, 78, SIDE), make('', `<b>${TEAM_WORD}${numbers.has(u.id) ? ` <q>${numbers.get(u.id)}</q>` : ''}<i></i></b><p></p><em></em>`), make('', '', 'span'))
    card.dataset.unit = String(u.id)
    bar.append(card)
    cards.set(u.id, card)
  }
  const keyed = (el: HTMLElement, key: string): HTMLElement => { const at = make('ctl-key'); at.append(el, make('', key, 'kbd')); return at }
  const arms = { stun: make('stun', '', 'button'), lethal: make('lethal', '', 'button') }, two = make('ctl-arms')
  for (const a of ['stun', 'lethal'] as const) { arms[a].innerHTML = `${ICON[a]}${ARMS_WORD[a]}<b>${ARMS_SMALL[a]}</b><em></em>`; two.append(keyed(arms[a], ARMS_KEY[a])) }
  const clear = make('ctl-clear', `${ICON.clear}<span>${CLEAR.says}<b>${CLEAR.small}</b></span><u></u>`, 'button'), clears = keyed(clear, CLEAR.key), waits = clear.querySelector('u')!, whom = clear.querySelector('b')!
  bar.append(make('ctl-room'), two, clears)
  const sum = make('ctl-sum'), bill = make('ctl-bill'), shade = make('ctl-shade')
  bill.style.display = shade.style.display = 'none'
  root.append(sum, bar, shade, bill)
  const was = new Map<number, string>()
  const gunWas: Record<Arms, string> = { stun: '', lethal: '' }
  let sumWas = ''
  return {
    root, cards, arms, clear,
    calls(says) {
      const call = clears.querySelector('.ctl-call')
      if (says === (call?.textContent ?? null)) return
      call?.remove()
      if (says === null) return
      const anew = make('ctl-call')
      anew.textContent = says
      clears.append(anew)
    },
    fit(width, u) {
      const size = barSize(width, u, teams.length)
      bar.style.setProperty('--u', String(size.u))
      bar.style.setProperty('--card', `${size.card}px`)
      for (const card of cards.values()) card.querySelector('canvas')!.style.display = size.card < BAR.card.truck ? 'none' : ''
    },
    sync(s, chosen, fires, near, queued, unsent, stops) {
      for (const u of teams) {
        const card = cards.get(u.id)!, off = !armed(u), line = off || s.over ? null : cardLine(s, u, unsent.get(u.id) ?? null)
        // The men who are hurt are empty.
        const men = Array.from({ length: u.men }, (_, k) => `<s${k < u.down ? ' class="d"' : ''}>${MAN}</s>`).join(''), says = off ? (big ? TEAM_IS.gone : `${TEAM_IS.nobody}, ${TEAM_IS.till}`) : line?.says ?? '', number = secondsOf(line?.seconds ?? null)
        const key = `${off}|${chosen === u.id}|${u.arms}|${men}|${says}|${number}`
        if (was.get(u.id) === key) continue
        was.set(u.id, key)
        card.className = `ctl-card ${u.arms}${off ? ' off' : ''}${chosen === u.id ? ' on' : ''}`
        card.querySelector('i')!.innerHTML = men
        card.querySelector('p')!.textContent = says
        card.querySelector('em')!.innerHTML = number
        card.querySelector('span')!.innerHTML = ICON[u.arms]
      }
      for (const a of ['stun', 'lethal'] as const) {
        arms[a].classList.toggle('on', fires === a)
        arms[a].setAttribute('aria-pressed', String(fires === a))
        // What each of the two would come to, before it is pressed.
        const number = secondsOf(stops[a]), says = number ? WILL[a] : ARMS_SMALL[a]
        if (gunWas[a] === says + number) continue
        gunWas[a] = says + number
        arms[a].querySelector('b')!.textContent = says
        arms[a].querySelector('em')!.innerHTML = number
      }
      two.classList.toggle('off', nobodyLeft(s))
      const wait = Math.max(0, s.callsAt - s.tick) / ticks(CLEARS.every)
      const idle = typeof near === 'string' || (near !== null && near.harmless === true)
      clear.classList.toggle('waits', (wait > 0 && !queued) || idle)
      clear.classList.toggle('queued', queued)
      const under = near === 'leaving' ? CLEAR.leaving : near === 'nobody' ? CLEAR.nobody : near?.harmless ? CLEAR.harmless(near.by) : wait > 0 ? (queued ? CLEAR.queued : CLEAR.ready)(Math.ceil(wait * CLEARS.every)) : near ? CLEAR.near(near.by) : CLEAR.small
      if (whom.textContent !== under) whom.textContent = under
      waits.style.width = `${Math.round((wait ? 1 - wait : 0) * 100)}%`
      const text = `${s.killed ? `<span class="dead">${ICON.dead}${s.killed} ${COUNT_WORD.dead}</span>` : ''}${s.menHurt ? `<span class="hurt">${ICON.man}${s.menHurt} ${COUNT_WORD.men(s.menHurt)}</span>` : ''}`
      if (text !== sumWas) { sum.innerHTML = sumWas = text; sum.style.visibility = text ? '' : 'hidden' }
    },
    refused() { clear.classList.remove('no'); void clear.offsetWidth; clear.classList.add('no') },
    billRead() { bill.remove(); shade.remove() },
    bill(r, told) {
      if (bill.style.display !== 'none') return
      bill.style.display = shade.style.display = ''
      sum.style.visibility = 'hidden'
      fillEnding(bill, r, {
        face(i) { const a = r.animals[i]!, b = e.beasts[i]!; return portrait(figures, b.species, a.fate === 'dead' ? 'dead' : 'stand', a.fate === 'dead' || a.fate === 'gone' ? 'home' : 'asleep', 230, 132, 262, SIDE, figures.of(b.pen)) },
        team: (building) => ((u) => (u ? `${TEAM_WORD}${numbers.has(u.id) ? ` ${numbers.get(u.id)}` : ''}` : ''))(teams.find((u) => u.building === building)),
      }, told)
    },
  }
}
