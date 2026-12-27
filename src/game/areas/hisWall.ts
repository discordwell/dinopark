/**
 * The nurse's wall (R400): the animals he drew hang on it, and beside the last of them a frame with nothing in it, for a picture he takes himself. He looks at his island as he likes,
 * takes it, writes one line of his own under it or none, and hangs it; then there is another empty frame. Nobody asks for one, nobody counts them, and nothing is said of it. What
 * hangs goes with his game (app/gameSave.ts).
 */
import type { Hung } from '../app/gameSave.ts'
import { esc } from '../builder/panels.ts'

export const SAY_WALL = { take: 'Take it', away: 'Put the camera away', words: 'In your own words, or none', hang: 'Hang it up', again: 'Take another', down: 'Take it down', sure: 'Throw it away?', full: 'This browser has no room for another picture. One of the others would have to come down.' } as const
/** The most letters under a picture. */
const LINE = 64
/** The print, pixels across; a picture is so much wider than it is high. */
export const PRINT = { wide: 560, shape: 1.6 } as const

export const WALL_CSS = `
.his-wall{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 16px;padding:6px 4px 10px}
.his-wall figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:7px}
.his-wall .fr{width:100%;box-sizing:border-box;aspect-ratio:1.6;padding:7px;background:#fffdf4;border:2px solid #123849;border-radius:3px;box-shadow:2px 4px 0 #0326333a;display:flex;align-items:center;justify-content:center;overflow:hidden}
.his-wall .fr img{width:100%;height:100%;object-fit:cover}.his-wall .drawn .fr{background:radial-gradient(circle at 50% 62%,#fffbe2 0,#ffe89a 34%,#d6edb0 72%)}.his-wall .drawn .fr img{object-fit:contain}
.his-wall button.fr{cursor:pointer}.his-wall button.fr:hover{border-color:#ffb928;background:#fffdf4}
.his-wall .none{background:#e9e0c2;box-shadow:inset 0 2px 9px #12384933,2px 4px 0 #0326333a;border-style:solid}.his-wall .none:hover{background:#f3ebd0}
.his-wall figcaption{font:italic 600 14.5px/1.3 Georgia,serif;text-align:center;min-height:19px;overflow-wrap:anywhere}
.his-wall .big{grid-column:1/-1}.his-wall .big .fr{max-width:560px}.his-wall .two{display:flex;gap:8px}
`
/** What hangs there, in its order, and the empty frame. `drawn`: the animals he drew that are here, with their pictures; `shows`: the one he looks at from near; `frame`: there is one for him yet. */
export function wallHtml(drawn: readonly { readonly name: string; readonly picture: string | null }[], hung: readonly Hung[], shows: number | null, sure: boolean, frame: boolean): string {
  const one = shows === null ? undefined : hung[shows]
  if (one) return `<div class="his-wall"><figure class="big"><button class="fr" data-b="wallOne" data-v=""><img src="${esc(one.url)}" alt=""></button><figcaption>${esc(one.says)}</figcaption><div class="two"><button data-b="wallDown" data-v="${shows}" class="${sure ? 'sure' : ''}">${esc(sure ? SAY_WALL.sure : SAY_WALL.down)}</button></div></figure></div>`
  return `<div class="his-wall">${drawn.map((d) => `<figure class="drawn"><div class="fr">${d.picture ? `<img src="${d.picture}" alt="">` : ''}</div><figcaption>${esc(d.name)}</figcaption></figure>`).join('')}` +
    `${hung.map((h, i) => `<figure><button class="fr" data-b="wallOne" data-v="${i}" aria-label="${esc(h.says) || 'A picture'}"><img src="${esc(h.url)}" alt=""></button><figcaption>${esc(h.says)}</figcaption></figure>`).join('')}` +
    `${frame ? '<figure><button class="fr none" data-b="wallFrame" aria-label="An empty frame"></button><figcaption></figcaption></figure>' : ''}</div>`
}

const CSS = `
.his-view>*:not(.his-camera){visibility:hidden!important}
.his-camera{position:absolute;inset:0;z-index:20;pointer-events:none;color:#123849;font:600 15px system-ui,sans-serif}.his-camera[hidden]{display:none}
.his-camera .sight{position:absolute;left:50%;top:46%;translate:-50% -50%;width:min(74vw,calc((100vh - 170px)*1.6));aspect-ratio:1.6;box-sizing:border-box;border:3px solid #fffdf4;box-shadow:0 0 0 200vmax #03263380;border-radius:2px}
.his-camera .bar{position:absolute;left:50%;bottom:22px;translate:-50% 0;display:flex;gap:10px;pointer-events:auto}
.his-camera button{font:700 16px system-ui;color:#123849;background:#fffaea;border:2px solid #123849;border-radius:9px;padding:9px 16px;cursor:pointer}.his-camera button.go{background:#ffb928}.his-camera button:hover{background:#fff}.his-camera button.go:hover{background:#ffcb5c}
.his-camera .print{position:absolute;left:50%;top:46%;translate:-50% -50%;width:min(600px,calc(100vw - 60px));box-sizing:border-box;padding:14px 14px 16px;background:#fffdf4;border-radius:4px;box-shadow:0 0 0 200vmax #03263399,3px 7px 0 #03263355;pointer-events:auto}
.his-camera .print[hidden]{display:none}.his-camera .print img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover}
.his-camera .print input{width:100%;box-sizing:border-box;margin:12px 0 0;font:italic 600 18px/1.35 Georgia,serif;color:#123849;background:none;border:0;border-bottom:1.5px solid #12384944;padding:3px 2px;text-align:center;outline-offset:3px}
.his-camera .print .two{display:flex;justify-content:center;gap:10px;margin-top:13px}.his-camera .no{margin-top:9px;text-align:center;color:#a5302c}
`
export interface HisCamera {
  on(): boolean
  open(): void
  /** Holds up a print of a picture he has taken elsewhere, from the front seat of a ride of his (frontSeat.ts), to be hung or thrown away. */
  holds(url: string): void
  /** Takes the picture, or hangs the print. */
  press(): void
  shut(): void
  dispose(): void
}
/** `take`: what the page shows in this box of it, as a data address; `hang`: false where there is no room for it; `done`: put away, with a picture hung or without. */
export function createHisCamera(overlay: HTMLElement, on: { take(box: DOMRect): string; hang(url: string, says: string): boolean; done(hung: boolean): void }): HisCamera {
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), el = Object.assign(document.createElement('div'), { className: 'his-camera' })
  el.hidden = true
  el.innerHTML = `<div class="sight"></div><div class="bar"><button data-c="away">${esc(SAY_WALL.away)}</button><button class="go" data-c="take">${esc(SAY_WALL.take)}</button></div><div class="print" hidden><img alt=""><input maxlength="${LINE}" placeholder="${esc(SAY_WALL.words)}" aria-label="${esc(SAY_WALL.words)}" spellcheck="false"><div class="two"><button data-c="again">${esc(SAY_WALL.again)}</button><button class="go" data-c="hang">${esc(SAY_WALL.hang)}</button></div><div class="no"></div></div>`
  overlay.append(style, el)
  const [sight, bar, print] = ['.sight', '.bar', '.print'].map((s) => el.querySelector<HTMLElement>(s)!) as [HTMLElement, HTMLElement, HTMLElement], img = el.querySelector('img')!, input = el.querySelector('input')!, no = el.querySelector<HTMLElement>('.no')!
  let url: string | null = null
  const show = (to: string | null): void => {
    url = to
    sight.style.visibility = bar.style.visibility = to === null ? '' : 'hidden'
    print.hidden = to === null
    no.textContent = ''
    if (to !== null) { img.src = to; input.value = ''; input.focus() }
  }
  const shut = (hung = false): void => { if (el.hidden) return; show(null); el.hidden = true; overlay.classList.remove('his-view'); on.done(hung) }
  const hang = (): void => { if (url !== null) { if (on.hang(url, input.value.trim())) shut(true); else no.textContent = SAY_WALL.full } }
  el.addEventListener('click', (e) => {
    const c = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-c]')?.dataset.c : undefined
    if (c === 'away') shut()
    else if (c === 'take') show(on.take(sight.getBoundingClientRect()))
    else if (c === 'again') show(null)
    else if (c === 'hang') hang()
  })
  el.addEventListener('keydown', (e) => { if (e.target !== input) return; e.stopPropagation(); if (e.key === 'Enter') hang(); if (e.key === 'Escape') show(null) })
  for (const node of [bar, print]) for (const kind of ['pointerdown', 'wheel'] as const) node.addEventListener(kind, (e) => e.stopPropagation())
  return {
    on: () => !el.hidden,
    open() { show(null); el.hidden = false; overlay.classList.add('his-view') },
    holds(url) { el.hidden = false; overlay.classList.add('his-view'); show(url) },
    press() { if (url === null) show(on.take(sight.getBoundingClientRect())) },
    shut: () => shut(),
    dispose() { overlay.classList.remove('his-view'); style.remove(); el.remove() },
  }
}
