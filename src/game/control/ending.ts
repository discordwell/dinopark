/**
 * The closing card of an escape: whom it was about, why, who was hurt, whose fault each death was, what it cost. It ends the control screen, where it stands till he goes back (it had stood three seconds: whoever let
 * time run never saw it, 2026-12-30), and the day's page opens the same card again from the line in the bar and from the Threat window.
 */
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import type { EscapeResult, Ended } from '../../core/control/result.ts'
import type { Fate } from '../../core/control/state.ts'
import { BILL, WILD } from '../../core/data/control.ts'
import { weightOf } from '../../core/running/weight.ts'
import { GUESTS_AWAY, LEAVE_REST, TEAM_WORD } from '../../core/view/controlWords.ts'
import { deathLines } from '../../core/view/deathLines.ts'
import { CAUSE_IS, COUNT_WORD, asHead } from '../../core/view/outWords.ts'
import { askMark } from '../bar/ask.ts'
import { esc } from '../builder/panels.ts'
import { words } from '../front/words.ts'
import { GONE_PATH, LOOK } from './look.ts'

export const svg = (body: string, box = '0 0 24 24'): string => `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
/** Somebody who lies there; a guard; and an animal's end: home, dead, or out by the gate. */
export const DEAD = svg('<circle cx="4.5" cy="16" r="2.5" fill="currentColor" stroke="none"/><path d="M8.5 17.5h12M10 13.5l5 4"/>'), GUARD = svg('<circle cx="12" cy="6" r="3" fill="currentColor" stroke="none"/><path d="M6 21v-5a6 6 0 0 1 12 0v5M9 15l6 3"/>')
const HOME = svg('<path d="M3 20V8M9 20V8M15 20V8M21 20V8M1 11h22M1 16h22"/>'), LOST = svg('<path d="M5 5l14 14M19 5L5 19"/>')
const FATE_ICON: Readonly<Record<Fate, string>> = { home: HOME, carried: HOME, shot: HOME, dead: LOST, gone: svg(`<path d="${GONE_PATH}"/>`) }

export const ENDING_CSS = `
.ctl-bill{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;min-width:calc(430px*var(--u));max-width:94%;box-sizing:border-box;display:flex;flex-direction:column;gap:calc(15px*var(--u));align-items:stretch;padding:calc(20px*var(--u)) calc(30px*var(--u)) calc(24px*var(--u));background:${LOOK.panel};border:1px solid ${LOOK.edge};border-top:calc(4px*var(--u)) solid ${LOOK.asleep};box-shadow:0 calc(18px*var(--u)) calc(60px*var(--u)) rgba(0,0,0,.7);pointer-events:none}
.ctl-bill.lost{border-top-color:${LOOK.out}}
.ctl-bill div{display:flex;gap:calc(26px*var(--u));align-items:center;justify-content:center;font-size:calc(22px*var(--u))}
.ctl-bill div span{display:flex;gap:calc(8px*var(--u));align-items:center}
.ctl-bill svg{height:calc(28px*var(--u));width:calc(28px*var(--u))}
.ctl-bill canvas{width:calc(230px*var(--u));height:calc(132px*var(--u))}
.ctl-bill .drawn svg{width:calc(170px*var(--u));height:calc(124px*var(--u))}
.ctl-bill .a{flex-direction:column;gap:calc(4px*var(--u));font-size:calc(19px*var(--u))}
.ctl-bill .why{margin-top:calc(-7px*var(--u));font:600 calc(17px*var(--u))/1.25 ${LOOK.font};letter-spacing:0;text-transform:none;color:${LOOK.line}}
.ctl-bill .cut{border-top:1px solid ${LOOK.panelLine};padding-top:calc(15px*var(--u))}
.ctl-bill .ctl-deaths{flex-direction:column;gap:calc(9px*var(--u))}
.ctl-bill .ctl-deaths p{margin:0;font:600 calc(17px*var(--u))/1.25 ${LOOK.font};letter-spacing:0;text-transform:none;color:${LOOK.people}}
.ctl-bill .paid{display:grid;grid-template-columns:auto auto;gap:calc(6px*var(--u)) calc(34px*var(--u));align-items:baseline;font:600 calc(17px*var(--u))/1.2 ${LOOK.font};letter-spacing:0;text-transform:none;color:${LOOK.line};font-variant-numeric:tabular-nums}
.ctl-bill .paid span{display:block}.ctl-bill .paid span:nth-of-type(2n){justify-self:end}.ctl-bill .paid .only{grid-column:1/3;justify-self:center}
.ctl-bill .paid strong{grid-column:1/3;margin-top:calc(4px*var(--u))}
.ctl-bill .b-ask.b-ask.b-ask{position:absolute;right:calc(6px*var(--u));top:calc(4px*var(--u));scale:var(--u);transform-origin:100% 0;color:${LOOK.line};pointer-events:auto}.ctl-bill .b-ask.b-ask.b-ask:hover{background:none;color:#fff}
.ctl-bill strong{font-size:calc(30px*var(--u));font-variant-numeric:tabular-nums;color:${LOOK.line};text-align:center}
.ctl-bill strong.away{margin-top:calc(-6px*var(--u));font-size:calc(22px*var(--u));letter-spacing:0;text-transform:none;color:${LOOK.out}}.ctl-bill strong.away.good{color:${LOOK.gate}}
.ctl-bill .back{align-self:center;pointer-events:auto;padding:calc(12px*var(--u)) calc(26px*var(--u));border:0;background:${LOOK.asleep};color:${LOOK.panel};font:700 calc(16px*var(--u))/1.1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.ctl-shade{position:absolute;inset:0;background:rgba(4,6,7,.76);pointer-events:none}
.ending{position:absolute;inset:0;z-index:30;background:rgba(4,7,8,.42);color:${LOOK.line};font:700 14px/1 ${LOOK.font};letter-spacing:.06em;text-transform:uppercase;user-select:none;-webkit-user-select:none}
.ending[hidden]{display:none}
`

const money = (m: number): string => (m < 0.995 ? '−$' + Math.round(m * 100) * 10 + 'K' : '−$' + m.toFixed(1) + 'M')
const make = (tag: string, cls: string, html = ''): HTMLElement => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el }
/** What the bill is made of, each with its share, as it was reckoned (core/control/result.ts `resultOf`, crew.ts). */
export function sharesOf(r: Pick<EscapeResult, 'went' | 'menHurt' | 'animals'>): readonly (readonly [what: string, m: number])[] {
  const went = (kind: 'team' | 'keepers'): number => r.went?.filter((w) => w.kind === kind).length ?? 0
  return ([
    ['Guards', went('team') * BILL.team], ['Keepers', went('keepers') * BILL.keepers], ['Hospital', r.menHurt * BILL.manHurt],
    ['Vet', r.animals.reduce((n, a) => n + (a.hurt && a.fate !== 'gone' && a.species ? WILD[a.species].vetM : 0), 0)], ['Fine', r.animals.filter((a) => a.fate === 'gone').length * BILL.away],
  ] as const).filter(([, m]) => m > 0)
}
/** $M: less than this is nothing spent. */
const LEAST = 0.005
export interface EndingBy {
  /** An animal's picture, by its place in the result. */
  face(i: number): HTMLElement
  /** A team by the building it answers from, as its card had it. */
  team(building: number | undefined): string
}
/** What the card says, put into it. */
export function fillEnding(card: HTMLElement, r: EscapeResult, by: EndingBy, told: Ended['told'] | null): void {
  const animals = make('div', ''), whys = [...new Set(r.animals.flatMap((a) => a.why ?? []))]
  r.animals.forEach((a, i) => {
    const box = make('span', 'a'), lost = a.fate === 'dead' || a.fate === 'gone', name = make('span', '', FATE_ICON[a.fate])
    name.append(a.name)
    box.append(by.face(i), name)
    box.style.color = lost ? LOOK.out : LOOK.asleep
    animals.append(box)
  })
  const people = make('div', '', `<span style="color:${r.killed ? LOOK.people : LOOK.dim}">${DEAD}${r.killed} ${COUNT_WORD.dead}</span>${r.menHurt ? `<span style="color:${LOOK.crew}">${GUARD}${r.menHurt} ${COUNT_WORD.men(r.menHurt)}</span>` : ''}`)
  // Whose fault each was; those that were alike in one line, with how many they were, for the lines are to add up to the number over them.
  const says = deathLines(r.deaths ?? [], (pen) => r.animals.find((a) => a.pen === pen)?.name ?? '', by.team), lines = make('div', 'ctl-deaths'), weighs = weightOf((r.deaths ?? []).map((d) => d.fault))
  for (const { text } of says) { const p = document.createElement('p'); p.textContent = text; lines.append(p) }
  const paid = sharesOf(r)
  card.innerHTML = askMark('after-an-escape')
  people.classList.add('cut')
  // What the bill is made of, where there is one ("$0" under the dead, and none of four could say of what, 2027-01-02), each with its own share: "-$100K" alone, and neither of two players could say for what; and over "Guards, Keepers" it was one sum for both (2026-12-31).
  const costs = make('div', 'paid', (paid.length > 1 ? paid : []).map(([what, m]) => `<span>${what}</span><span>${money(m)}</span>`).join('') + `${paid.length === 1 ? `<span class="only">${paid[0]![0]}</span>` : ''}<strong>${money(r.billM)}</strong>`)
  costs.classList.add('cut')
  card.classList.toggle('lost', r.killed > 0 || r.animals.some((a) => a.fate === 'dead' || a.fate === 'gone'))
  card.append(animals, ...(whys.length ? [make('div', 'why', whys.map((w) => esc(asHead(CAUSE_IS[w]))).join(', '))] : []), people, ...(says.length ? [lines] : []), ...(r.billM < LEAST ? [] : [costs]), ...(r.killed ? [make('strong', 'away', GUESTS_AWAY(weighs.share, weighs.months))] : told ? [make('strong', 'away good', GUESTS_AWAY(-told.share, told.months))] : []), make('button', 'back', LEAVE_REST))
}

export interface EndingCard {
  open(of: Ended): void
  close(): void
  isOpen(): boolean
  dispose(): void
}
/** The card over the day's page, opened again. A press anywhere but on its "?" shuts it, and Escape. */
export function createEnding(overlay: HTMLElement, shut: () => void = () => {}): EndingCard {
  const style = document.createElement('style'), page = make('div', 'ending'), card = make('div', 'ctl-bill')
  style.textContent = ENDING_CSS
  page.hidden = true
  page.append(card)
  overlay.append(style, page)
  const close = (): void => { if (page.hidden) return; page.hidden = true; shut() }
  const onDown = (e: PointerEvent): void => { e.stopPropagation(); if (!(e.target instanceof Element && e.target.closest('.b-ask'))) close() }
  const onKey = (e: KeyboardEvent): void => { if (page.hidden || e.repeat || (e.code !== 'Escape' && e.code !== 'Enter')) return; e.preventDefault(); e.stopImmediatePropagation(); close() }
  page.addEventListener('pointerdown', onDown)
  window.addEventListener('keydown', onKey, { capture: true })
  return {
    open({ result, told }) {
      page.style.setProperty('--u', String(Math.max(0.6, Math.min(innerWidth / 1280, innerHeight / 760)) * words()))
      fillEnding(card, result, { face: (i) => make('div', 'drawn', (result.animals[i]?.species && glyph({ tool: 'pen', species: result.animals[i].species })) || ''), team: () => TEAM_WORD }, told)
      page.hidden = false
    },
    close, isOpen: () => !page.hidden,
    dispose() { window.removeEventListener('keydown', onKey, { capture: true }); page.remove(); style.remove() },
  }
}
