/**
 * Unit `park-screens`. The builder's and the console's panels in plain DOM: one stylesheet, a panel
 * that sets its HTML only when it changes (so buttons survive redraws), and the overlay's pointer
 * rule. The panels hold the edges of the window; the park is the picture.
 */
import { px } from '../front/words.ts'
import { small } from '../../core/view/gardenView.ts'
import { UNDO } from '../../core/view/noWords.ts'
import { isPressed, whenFree } from './press.ts'
import { takesNames } from './typedNames.ts'
import type { StaffView } from '../../contract/view.ts'
import { detail, stationFrame } from '../../assets/looks/brochure/ui/detail.ts'

/** Escapes text for innerHTML. */
export const esc = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch)

/** Money in millions as the panels print it. */
export const money = (m: number): string => `${m < 0 ? '-' : ''}$${Math.abs(m).toFixed(1)}M`

/** A signed change in millions: +$4.2M, -$1.0M. */
export const moneyDelta = (m: number): string => `${m < 0 ? '-' : '+'}$${Math.abs(m).toFixed(1)}M`
/** On the button that takes back what was just paid: the same sum as stood beside it before. "Undo +$0.1M" it said of a hedge for $50K (player e, 2026-12-30). */
export const undoes = (m: number): string => (Math.abs(m) < 5e-4 ? 'Undo' : UNDO(`${m < 0 ? '-' : '+'}${small(Math.abs(m))}`))

/**
 * One stylesheet for both screens. Wide windows dock the panels at the edges; a short or narrow
 * window (a phone, 960 by 540) turns them into drawers over the park, closed until asked for.
 */
/** R37: a member's face (Astra's day print) at the given size; the roster index keys the print. */
export const staffFace = (staff: StaffView): string => `<span class="dp-face" aria-hidden="true">${detail[staff.member]?.day ?? ''}</span>`

/**
 * R37: a line that names a member, face first. `data-named` marks the one place a name may show
 * before the break (tools/first-half-check.ts reads it).
 */
export const namedLine = (staff: StaffView | null, html: string, tag = 'div', attrs = '', cls = ''): string =>
  staff
    ? `<${tag} class="dp-named ${cls}" data-named="${esc(staff.name)}" ${attrs}>${staffFace(staff)}<span>${html}</span></${tag}>`
    : `<${tag} class="${cls}" ${attrs}>${html}</${tag}>`

/** R37: the card a click on a security station opens: Astra's frame, the face at 96 px and the name. */
export const staffCard = (staff: StaffView): string =>
  `<div class="dp-staff" data-named="${esc(staff.name)}">${stationFrame}${staffFace(staff)}<strong>${esc(staff.name)}</strong></div>`

export const PANEL_CSS = `
.dp-panel,.dp-tip,.dp-labels,.dp-turn,.dp-pen{--stock:#fff5d5;--ink:#123849;--sea:#136372;--gold:#ffb928;--alert:#ed4034;--leaf:#148363;--orange:#ff793a;--paving:#ffe2ad;--rule:rgba(18,56,73,.16);--dim:rgba(18,56,73,.62)}
.dp-panel[hidden]{display:none!important}
.dp-panel{position:absolute;pointer-events:auto;background:var(--stock);color:var(--ink);font:13px/1.35 var(--b-type);border-radius:var(--b-round-key);box-sizing:border-box;border:2px solid var(--ink);box-shadow:3px 4px 0 rgba(6,60,68,.34)}
.dp-panel h3{margin:10px 0 4px;font-size:12px;font-weight:700;color:var(--sea)}
.dp-panel button,.dp-panel select{font:inherit;color:var(--ink);background:var(--b-paper);border:1.5px solid var(--rule);border-radius:var(--b-round-key);cursor:pointer}
.dp-panel button{padding:4px 8px;font-weight:700}
.dp-panel button:hover:not(:disabled){border-color:var(--gold)}
.dp-panel button:disabled{opacity:.45;cursor:default}
.as-is{display:inline-grid;align-items:center}.as-is>span{grid-area:1/1}.as-is>span+span{visibility:hidden}
.dp-panel button.on{background:var(--gold);color:var(--ink);border-color:var(--ink)}
.dp-panel button.go{background:var(--gold);color:var(--ink);border-color:var(--ink);font-size:16px;box-shadow:0 0 0 0 rgba(255,185,40,.7);animation:dp-next 1.8s ease-in-out infinite}
@keyframes dp-next{50%{box-shadow:0 0 0 6px rgba(255,185,40,0)}}
.dp-panel button.go:disabled,.dp-panel button.go.shut{background:var(--stock);color:var(--ink);border-color:var(--rule);box-shadow:none;animation:none}
.dp-panel button.go .lacks{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin:-4px 8px -4px -4px;border-radius:50%;background:rgba(255,185,40,.35);vertical-align:middle}
.dp-panel button.go .lacks .ic{width:20px;height:20px}
.dp-panel button.go:not(.shut) .lacks{background:var(--ink);color:var(--gold);font-size:11px;padding-left:2px;box-sizing:border-box}
.dp-panel .warn{color:#c0461b}
.dp-panel .bad{color:var(--alert)}
.dp-panel .ok{color:var(--leaf)}
.dp-panel .dim{color:var(--dim)}
.dp-panel table{border-collapse:collapse;width:100%}
.dp-panel td{padding:1px 4px;vertical-align:top}
.dp-panel td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.dp-panel details>summary{cursor:pointer;color:var(--sea);font-size:12px;font-weight:700;margin:10px 0 4px;list-style-position:inside}
.dp-head{display:flex;align-items:center;gap:6px;padding:8px 10px 0;cursor:pointer}
.dp-head b{flex:1;font-size:16px;font-weight:700}
.dp-head button.fold{padding:0 8px;line-height:22px;background:none;border-color:transparent;color:var(--dim)}
.dp-body{padding:2px 10px 10px;overflow:auto}
.dp-panel.folded .dp-body{display:none}
.dp-panel.folded{width:auto!important}
.dp-panel.folded .dp-head b{flex:none}
.dp-panel.folded .dp-head{padding-bottom:8px}

.dp-top{top:8px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 560px);padding:8px 14px;display:flex;flex-direction:column;gap:6px;align-items:center}
.dp-top .row{display:flex;gap:6px 14px;align-items:center;justify-content:center;flex-wrap:wrap}
.dp-top .round{font-weight:700;font-style:italic;font-size:22px;line-height:1.05;color:var(--sea)}
.dp-top .purpose{color:var(--dim)}
.dp-top .money b{font-size:14px}
.dp-top .fig{white-space:nowrap;font-size:14px;font-variant-numeric:tabular-nums}
.dp-top .fig b{font-size:14px}
/* Money keeps one width as it grows a digit, so the button beside it stays put. */
.dp-top .fig b.m{display:inline-block;min-width:7.2ch;text-align:right}
/* What moved a number hangs under it, so the bar never changes width and its button never moves under the pointer (first-timer, 2026-12-17). */
.dp-top .fig{position:relative}
.dp-top .fig small{position:absolute;left:50%;top:calc(100% + 10px);transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:700;background:var(--stock);border:1.5px solid var(--ink);border-radius:var(--b-round-key);padding:0 6px;box-shadow:1px 2px 0 rgba(6,60,68,.34)}
.dp-top .fig small.up{color:var(--leaf)}
.dp-top .fig small.down{color:var(--alert)}
.dp-panel button.ghost{background:none;border-color:transparent;color:var(--dim)}
.dp-tool button{display:block;width:100%;margin-top:4px;text-align:left}
.dp-top .todo{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:640px}
.dp-top .todo span{background:var(--paving);color:var(--ink);border-radius:var(--b-round-key);padding:1px 8px;font-size:12px}
.dp-top .todo span.ready{background:#d6efc0;color:var(--leaf)}
.dp-top button.go{padding:6px 14px}

.dp-left{top:8px;left:8px;width:228px;max-height:calc(100% - 64px);display:flex;flex-direction:column}
.dp-right{top:8px;right:8px;width:272px;max-height:calc(100% - 64px);display:flex;flex-direction:column}
.dp-group{margin-top:6px}
.dp-group>button.gh{display:flex;width:100%;align-items:center;gap:6px;background:none;border:0;border-top:1.5px solid var(--rule);border-radius:0;padding:7px 2px;color:var(--ink);font-size:16px;font-weight:700;text-align:left}
.dp-group>button.gh span{flex:1}
.dp-group>button.gh .ic{width:24px;height:24px;flex:none}
.dp-group>button.gh i{font-style:normal;font-weight:400;font-size:13px;color:var(--dim)}
.dp-group.hint>button.gh{background:rgba(255,185,40,.3);border-radius:var(--b-round-key);animation:dp-hint 1.6s ease-in-out infinite}
.dp-group.hint>button.gh span::after{content:" \\25CF";color:var(--orange)}
@keyframes dp-hint{50%{background:rgba(255,185,40,.62)}}
.dp-console{padding:10px;width:250px}
.dp-console button{margin-top:6px;padding:6px 10px}
.dp-console .pair{display:flex;gap:4px}
.dp-console .pair button{flex:1;text-align:center}
.dp-tiles{display:flex;flex-direction:column;gap:3px}
.dp-tile{display:flex;width:100%;gap:8px;align-items:center;text-align:left;padding:3px 8px 3px 5px;min-height:32px}
.dp-tile .ic{width:28px;height:28px;flex:none;display:block}
.dp-tile .nm{flex:1;min-width:0;font-size:13px;display:flex;flex-direction:column;gap:1px}
.dp-tile .nm>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-tile .sub{display:flex;align-items:center;gap:6px}
.dp-tile .sub .pr{margin-left:auto}
.dp-tile.wanted{background:rgba(255,185,40,.45);animation:dp-hint 1.6s ease-in-out infinite}
/* A pen's two pips: gold for the wonder it draws, red for the fear it brings (awe and menace, 0 to 10). */
.dp-tile .mt{display:flex;gap:4px;margin-top:2px}
.dp-tile .mt i{display:block;height:4px;border-radius:2px;background:var(--rule)}
.dp-tile .mt i>b{display:block;height:100%;border-radius:2px}
.dp-tile .mt .aw>b{background:var(--gold)}
.dp-tile .mt .me>b{background:var(--alert)}
.dp-tile .pr{font-size:13px;font-weight:600;color:var(--dim);white-space:nowrap;font-variant-numeric:tabular-nums}
.dp-tile.on .pr{color:var(--ink)}
.dp-tile.poor .pr{color:var(--alert)}
.dp-tile:disabled .pr{color:var(--dim)}
.dp-tool{margin-top:8px;border-top:1.5px solid var(--rule);padding-top:8px}
.dp-tool .t{font-weight:700;font-size:16px}
.dp-tool p{margin:4px 0;color:var(--dim)}
.dp-tool select{width:100%;margin:4px 0;padding:3px}
.dp-gauge{height:8px;background:var(--rule);border-radius:var(--b-round-key);overflow:hidden;margin:4px 0}
.dp-gauge>div{height:100%;background:var(--orange)}
.dp-gauge.ok>div{background:var(--leaf)}
.dp-big{font-size:22px;font-weight:700;font-style:italic;font-variant-numeric:tabular-nums}
.dp-chips{display:flex;gap:4px;margin:6px 0}
.dp-body button.more{display:block;margin:2px 0 0 auto;min-width:9.5em;text-align:right;background:none;border-color:transparent;color:var(--dim);text-decoration:underline;padding:2px 0}
.dp-chips>div{flex:1;background:var(--b-paper);border:1px solid var(--rule);border-radius:var(--b-round-key);padding:4px 6px}
.dp-chips small{display:block;color:var(--dim);font-size:11px;font-weight:700}
.dp-chips b{font-size:14px;font-variant-numeric:tabular-nums}
.dp-cause{display:flex;gap:8px;margin:4px 0}
.dp-cause span{flex:1}
.dp-cause b{white-space:nowrap;color:var(--leaf);font-variant-numeric:tabular-nums}
.dp-stops td button{padding:0 6px;line-height:18px}
.dp-stops td.tags{font-size:11px;color:var(--dim);max-width:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-bar{height:6px;background:var(--rule);border-radius:var(--b-round-key);overflow:hidden;width:160px}
.dp-bar>div{height:100%;background:var(--gold)}
.dp-tip{position:absolute;left:0;top:0;pointer-events:none;background:var(--stock);color:var(--ink);font:13px/1.35 var(--b-type);font-variant-numeric:tabular-nums;padding:5px 9px;border-radius:var(--b-round-key);max-width:260px;border:2px solid var(--ink);border-left:6px solid var(--gold);box-shadow:2px 3px 0 rgba(6,60,68,.34)}
.dp-tip.bad{border-left-color:var(--alert)}
.dp-tip .bad{color:var(--alert)}
.dp-tip .dim{color:var(--dim)}
.dp-tip .up{color:var(--leaf)}
.dp-tip .down{color:var(--alert)}
.dp-nw{white-space:nowrap}
.dp-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.dp-label{position:absolute;left:0;top:0;white-space:nowrap;font:700 12px var(--b-type);border-radius:var(--b-round-key);padding:1px 7px}
.dp-label.stop,.dp-label.day{background:var(--gold);color:var(--ink);border:1.5px solid var(--ink);box-shadow:1px 2px 0 rgba(6,60,68,.34)}
.dp-label.stop small{font-weight:600;opacity:.8}
.dp-label.pen{background:var(--stock);color:var(--ink);border:2px solid var(--ink);box-shadow:1px 2px 0 rgba(6,60,68,.34)}
.dp-label.place{background:var(--ink);color:var(--stock);border:1.5px solid var(--stock);box-shadow:1px 2px 0 rgba(6,60,68,.34)}
/* R39: a defect the near seat found, mended: a wrench on the glow's purple, on the fence. */
.dp-label.mend{width:24px;height:24px;padding:0;border-radius:50%;box-sizing:border-box;background:#8b3dff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M14.5 3.5a5 5 0 0 0-4.7 6.6L3.6 16.3a2 2 0 0 0 2.8 2.8l6.2-6.2a5 5 0 0 0 6.6-4.7l-3 3-2.8-.7-.7-2.8z' fill='%23fff5d5'/%3E%3C/svg%3E") center/16px no-repeat;border:2px solid #fff5d5;box-shadow:0 0 0 2px #8b3dff,1px 2px 0 2px rgba(6,60,68,.34)}
.dp-mended{display:flex;align-items:center;gap:5px;color:#6a2bd1;font-weight:600}
.dp-mended i{display:block;width:16px;height:16px;border-radius:50%;background:#8b3dff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M14.5 3.5a5 5 0 0 0-4.7 6.6L3.6 16.3a2 2 0 0 0 2.8 2.8l6.2-6.2a5 5 0 0 0 6.6-4.7l-3 3-2.8-.7-.7-2.8z' fill='%23fff5d5'/%3E%3C/svg%3E") center/11px no-repeat}
.dp-label.alarm,.dp-label.need{background:var(--alert);color:#fff;border:1.5px solid var(--ink)}

@container page (max-width:1100px) or (max-height:620px){
  .dp-panel{font-size:12px}
  .dp-left,.dp-right{width:248px;max-height:calc(100% - 16px);z-index:3}
  /* Between the folded drawers' headings (Build, Numbers), never under them. */
  .dp-top{max-width:calc(100% - 300px);padding:5px 6px;gap:3px}
  /* One row at 960 wide (the coordinator, round eight): the names and the goal sit a size smaller. */
  .dp-top .row{gap:3px 8px;flex-wrap:nowrap}
  .dp-top .fig .dim{font-size:12px}
  .dp-top button.go{font-size:14px;padding:4px 10px}
  /* What moved a number stays a colour on the number, not words: the bar keeps one line. */
  .dp-top .fig small{display:none}
  .dp-top .round{font-size:17px;white-space:nowrap}
  .dp-top .dp-bar{width:60px}
  .dp-top .purpose,.dp-top .fig{white-space:nowrap}
  .dp-top .todo{display:none}
  .dp-top.open .todo{display:flex}
}
/* R36: the arrival's beat. The panels step back so the animal has the screen; a click anywhere ends it. */
.dp-top .emblem{display:block;flex:none;width:24px;height:24px}
.dp-top .emblem svg{display:block;width:100%;height:100%}
.dp-panel,.dp-tip,.dp-labels{transition:opacity .4s}
/* R37: a member's face beside their name (Astra's prints, ui/detail.ts: 40 px beside a name, 96 in the open card). */
.dp-face{display:inline-block;flex:none;width:40px;height:40px;vertical-align:middle}
.dp-face svg{display:block;width:100%;height:100%}
.dp-named{display:flex;align-items:center;gap:8px}
.dp-staff{position:absolute;left:0;top:0;width:264px;height:116px;color:var(--ink);filter:drop-shadow(3px 4px 0 rgba(18,56,73,.35));pointer-events:auto;--stock:#fff5d5;--ink:#123849}
.dp-staff>svg{position:absolute;inset:0}
.dp-staff .dp-face{position:absolute;left:10px;top:10px;width:96px;height:96px}
.dp-staff strong{position:absolute;left:110px;right:10px;top:62px;text-align:center;font:700 22px/32px var(--b-type)}
.dp-staff::before{content:'';position:absolute;right:100%;top:70px;border:12px solid transparent;border-right:18px solid var(--ink)}
.dp-beat .dp-staff,.dp-beat .dp-pen{opacity:0}
.dp-tip .warn{color:#c0461b}
/* A pen's card, opened by a click on the pen with nothing in hand: its animal, number, wonder and fear, and hunger. */
.dp-pen{display:flex;gap:10px;align-items:center;background:var(--stock);color:var(--ink);font:14px/1.35 var(--b-type);border:2px solid var(--ink);border-left-width:7px;border-radius:var(--b-round-key);padding:8px 12px 8px 8px;white-space:nowrap;box-shadow:3px 4px 0 rgba(6,60,68,.34);pointer-events:auto;cursor:pointer}
.dp-pen .ic{width:48px;height:48px;flex:none}
.dp-pen .warn{display:block;margin-top:4px;color:#c0461b;font-size:13px}
.dp-pen .mt{display:flex;gap:5px;margin-top:5px}
.dp-pen .mt i{display:block;width:52px;height:5px;border-radius:var(--b-round-key);background:var(--rule)}
.dp-pen .mt i>b{display:block;height:100%;border-radius:var(--b-round-key)}
.dp-pen .mt small{display:block;font-size:10px;color:var(--dim);line-height:1.3}
.dp-ring{display:inline-block;width:11px;height:11px;border-radius:50%;vertical-align:-1px;margin-right:4px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.dp-esc{display:flex;align-items:center;gap:2px;font-size:12px;margin-top:3px}
.dp-esc small{margin-left:6px}
.dp-moment{text-align:center;padding:6px 4px 8px;border-bottom:1px solid rgba(0,0,0,.1);margin-bottom:6px}
.dp-moment small{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--dim)}
.dp-moment b{display:block;font-size:28px;line-height:1.1;color:var(--leaf)}
.dp-moment p{margin:4px 0 0;font-size:12px}
.dp-legend{display:flex;gap:14px;padding:2px 8px 2px 41px;font-size:11px;color:var(--dim);line-height:1}
.dp-legend span{display:flex;align-items:center;gap:5px}
.dp-legend i{display:block;width:18px;height:4px;border-radius:2px}
.dp-legend .aw i{background:var(--gold)}
.dp-legend .me i{background:var(--alert)}
.dp-pen .mt .aw b{background:var(--gold)}
.dp-pen .mt .me b{background:var(--alert)}
.dp-beat .dp-panel{opacity:.2}
.dp-beat .dp-tip,.dp-beat .dp-labels{opacity:0}
.dp-unmarked{-webkit-user-select:none;user-select:none}.dp-unmarked input{-webkit-user-select:text;user-select:text}
.dp-beat .dp-advisor{opacity:0;transition:opacity .3s}
.dp-full{position:fixed;z-index:9;background:var(--b-tip);color:var(--b-tip-ink);border-radius:var(--b-round-key);padding:4px 9px;font:600 12.5px/1.3 var(--b-type);pointer-events:none}.dp-full[hidden]{display:none}
.dp-turn{display:none}
@container page (orientation:portrait) and (max-width:600px){
  .dp-turn{display:flex;position:fixed;inset:0;z-index:20;align-items:center;justify-content:center;text-align:center;background:var(--ink);color:var(--stock);font:700 18px/1.4 var(--b-type);pointer-events:auto}
}
@media (pointer:coarse){
  .dp-panel button,.dp-panel select{min-height:40px}
  .dp-tile{min-height:48px}
  .dp-stops td button{min-width:40px}
  .dp-head button.fold{min-height:36px;min-width:44px}
}
`

/** The first click into a name in here marks all of it, so that what is typed takes its place (zoo-2: "Bramblke"). */
export function marksWhole(el: HTMLElement): void {
  let fresh: HTMLInputElement | null = null, came: HTMLInputElement | null = null
  el.addEventListener('focusin', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return
    fresh = e.target
    fresh.select()
  })
  // The press that brought the focus puts the cursor somewhere as it is let go.
  el.addEventListener('click', (e) => {
    // The second click of a double one too, which marks a single word: "The Big One" became "The Big Snowdrop" (day-3).
    if (fresh && e.target === fresh) came = fresh
    else if (e.detail < 2 || e.target !== came) came = null
    came?.select()
    fresh = null
  })
}

/**
 * Adds a panel to the overlay; `html` is set only when it changes, so buttons survive redraws. While somebody writes in a field of it, it waits until he has left it: a statue's card was drawn
 * anew with each guest who stopped to look, and the words for its plate went nowhere (playtest day-4, 2026-12-26).
 */
export function createPanel(overlay: HTMLElement, className: string, onAction: (action: string, data: DOMStringMap, el: HTMLElement) => void) {
  const el = document.createElement('div')
  el.className = `dp-panel ${className}`
  overlay.append(el)
  el.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (target && el.contains(target) && !(target instanceof HTMLSelectElement)) onAction(target.dataset.action ?? '', target.dataset, target)
  })
  el.addEventListener('change', (e) => {
    const target = e.target as HTMLElement
    if (target instanceof HTMLSelectElement && target.dataset.action) onAction(target.dataset.action, { ...target.dataset, value: target.value }, target)
  })
  let html = '', waits: string | null = null
  const written = (): boolean => { const on = document.activeElement; return on instanceof HTMLInputElement && on.type === 'text' && el.contains(on) }
  el.addEventListener('focusout', () => setTimeout(() => { if (waits !== null && !written()) panel.set(waits) }))
  const panel = {
    el,
    /** Whether it changed anything. */
    set(next: string): boolean {
      if (isPressed(el)) { whenFree(el, () => void panel.set(next)); return false }
      if (next === html) { waits = null; return false }
      if (written()) { waits = next; return false }
      waits = null
      html = next
      // A list that scrolls (`data-scrolls`, its name) stays where it was: the next clicks had painted other crates (day-2, 2026-12-24).
      const was = new Map([...el.querySelectorAll<HTMLElement>('[data-scrolls]')].map((l) => [l.dataset.scrolls, l.scrollTop]))
      el.innerHTML = next
      for (const l of el.querySelectorAll<HTMLElement>('[data-scrolls]')) l.scrollTop = was.get(l.dataset.scrolls) ?? 0
      return true
    },
    dispose: () => el.remove(),
  }
  return panel
}

/** Whether what is typed would run past the end of a name box. */
export const isFull = (box: { readonly value: string; readonly maxLength: number; readonly selectionStart: number | null; readonly selectionEnd: number | null }, typed: string): boolean =>
  box.maxLength > 0 && box.value.length - ((box.selectionEnd ?? 0) - (box.selectionStart ?? 0)) + typed.length > box.maxLength
/** A box for a line of his own (a plate, the first page): it takes `most` letters, and he can write past them, for nothing he writes is cut off; what is too long is not used till it fits (D313). */
export const roomFor = (most: number): string => `maxlength="${most + 80}" data-most="${most}"`
/** The letters of a line as it will stand there. */
export const lettersOf = (text: string): number => text.replace(/\s+/g, ' ').trim().length
/**
 * What a box of so many letters says with `left` of them to come: one for a line of his own from the first on (day-7, D313: "cut off after 43 letters without a word"), a long name
 * from the last ten on (day-5, D185); a short one nothing.
 */
export const boxSays = (most: number, left: number): string | null => {
  if (most < 20 || (left > 10 && most < 40)) return null
  const n = Math.abs(left), letters = `${n} ${n === 1 ? 'letter' : 'letters'}`
  return left > 0 ? `${letters} left` : left < 0 ? `${letters} too many` : `${most} letters at most`
}
/** Under a name box that takes no more letters, why: SUPERGRAPE came out as SUPERGRA without a word (breeds-2, and the zoo's gondola board). */
function tellsFull(overlay: HTMLElement): () => void {
  const note = Object.assign(document.createElement('div'), { className: 'dp-full', hidden: true })
  overlay.append(note)
  let gone = 0
  const hide = (): void => { note.hidden = true }
  const say = (box: HTMLInputElement, text: string): void => {
    const at = box.getBoundingClientRect()
    note.textContent = text
    note.style.left = px(at.left)
    note.style.top = px(at.bottom + 4)
    note.hidden = false
    clearTimeout(gone)
  }
  const onInput = (e: InputEvent): void => {
    const box = e.target
    if (!(box instanceof HTMLInputElement) || !e.data || !isFull(box, e.data)) return
    say(box, boxSays(box.maxLength, 0) ?? `${box.maxLength} letters at most`)
    gone = window.setTimeout(hide, 3500)
  }
  const onTyped = (e: Event): void => {
    const box = e.target
    if (!(box instanceof HTMLInputElement) || box.maxLength <= 0) return
    const most = Number(box.dataset.most) || box.maxLength, text = box.value === '' ? null : boxSays(most, most - box.value.length)
    if (text) say(box, text)
    else if (most >= 20) hide()
  }
  overlay.addEventListener('beforeinput', onInput)
  overlay.addEventListener('input', onTyped)
  overlay.addEventListener('focusout', hide)
  return () => { clearTimeout(gone); overlay.removeEventListener('beforeinput', onInput); overlay.removeEventListener('input', onTyped); overlay.removeEventListener('focusout', hide); note.remove() }
}

/** Takes the overlay's pointer events off the canvas while a screen is up; panels take them back. */
export function mountOverlay(overlay: HTMLElement) {
  const style = document.createElement('style')
  style.textContent = PANEL_CSS
  overlay.append(style)
  const full = tellsFull(overlay), names = takesNames(overlay), quiet = (): void => { full(); names() }
  // A phone held upright is too narrow for the park: it asks to be turned (the screen works sideways).
  const turn = document.createElement('div')
  turn.className = 'dp-turn'
  turn.innerHTML = '<div><svg viewBox="0 0 64 48" width="96" height="72" aria-hidden="true"><rect x="6" y="8" width="18" height="32" rx="3" fill="none" stroke="#fff5d5" stroke-width="2.5"/><rect x="30" y="18" width="30" height="18" rx="3" fill="none" stroke="#ffb928" stroke-width="3"/><path d="M16 4c10-2 20 2 26 10" fill="none" stroke="#fff5d5" stroke-width="2.5"/><path d="M44 8l-1 7-6-2" fill="none" stroke="#fff5d5" stroke-width="2.5"/></svg><p>Turn your phone sideways.</p></div>'
  overlay.append(turn)
  const before = overlay.style.pointerEvents
  overlay.style.pointerEvents = 'none'
  // A pull of the map that began on somebody's words marked every word on the page blue (day-5, 2026-12-26).
  overlay.classList.add('dp-unmarked')
  return () => {
    quiet()
    style.remove()
    turn.remove()
    overlay.style.pointerEvents = before
    overlay.classList.remove('dp-unmarked')
  }
}
