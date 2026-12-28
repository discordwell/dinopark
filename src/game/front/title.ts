/**
 * The title (R336). A first visit opens on the first morning's meadow, alive, with the game's name over it: it asks nothing, takes no click, and is gone
 * with the first, which is already play. Whoever comes back sees his own zoo or island behind a plate at its gate: where it stands, one button to
 * go on, and his other games, a new one and the settings. The clock waits under either (stopped.ts). Who has been through the night sees the plate
 * somewhere else (monitor.ts), and nothing here says so.
 */
import { name, plate, plateRoom } from '../../assets/looks/brochure/ui/title.ts'
import { esc } from '../builder/panels.ts'
import { ago } from './ago.ts'
import { morning } from './morning.ts'
import { TITLE_WORDS as W } from './titleWords.ts'
import { stop, wait } from './stopped.ts'

export const plateStyle = `
.name{position:absolute;left:50%;top:52%;width:min(700px,86cqw,90cqh);transform:translate(-50%,-50%);pointer-events:none!important;filter:drop-shadow(0 10px 0 rgb(3 38 51 / .18));animation:name-comes .7s cubic-bezier(.2,1.3,.5,1) both;transition:opacity .45s,transform .45s}
.name svg{display:block;width:100%;height:auto}
.name.gone{opacity:0;transform:translate(-50%,-64%) scale(1.03)}
@keyframes name-comes{from{opacity:0;transform:translate(-50%,-46%) scale(.94)}}
.plate-back{position:absolute;inset:0;pointer-events:auto;overflow:hidden;transition:opacity .5s}
.plate-back .pic{position:absolute;inset:-24px;background:#2b5d5c center/cover;filter:blur(7px) saturate(.9);transition:opacity .7s}
.plate-back .pic.gone{opacity:0}
.plate-back .edge{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgb(3 38 51 / 0) 34%,rgb(3 38 51 / .5) 100%)}
.plate-back.gone{opacity:0;pointer-events:none}
.plate{position:absolute;left:50%;top:50%;width:min(560px,96cqw,calc(94cqh * 560 / 520));aspect-ratio:560/520;transform:translate(-50%,-50%);container:plate / inline-size;color:#123849;animation:plate-comes .6s cubic-bezier(.2,1.2,.5,1) both}
@keyframes plate-comes{from{opacity:0;transform:translate(-50%,-47%)}}
.plate>svg{position:absolute;inset:0;width:100%;height:100%}
.plate .in{position:absolute;left:${(plateRoom.x / 5.6).toFixed(2)}%;top:${(plateRoom.y / 5.2).toFixed(2)}%;width:${(plateRoom.w / 5.6).toFixed(2)}%;height:${(plateRoom.h / 5.2).toFixed(2)}%;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:1.7cqw;font:700 2.75cqw/1.3 system-ui,sans-serif;text-align:center}
.plate .in p{margin:0;font:700 4.5cqw/1.2 Georgia,serif}
/* Where there is room beside it, it stands to the right of what he comes back to: the road in and the first pens are at the left, on the island too. */
@container page (min-width:1000px){.plate-back .plate{left:min(calc(100% - 300px),73%)}}
.plate .in small{display:block;font:600 2.9cqw/1.35 system-ui,sans-serif;color:#45616a;margin-top:.4cqw}
.plate button{font:700 2.9cqw/1.2 system-ui,sans-serif;color:#123849;background:#fffaea;border:.42cqw solid #123849;border-radius:1.8cqw;padding:1.35cqw 1.4cqw;cursor:pointer;box-shadow:.3cqw .55cqw 0 rgb(3 38 51 / .3)}
.plate button:hover{background:#ffe9b0}
.plate button.go{font-size:4.1cqw;padding:1.7cqw;background:#ffb928}
.plate button.go:hover{background:#ffcf5e}
.plate button:active{translate:0 .3cqw;box-shadow:none}
.plate button:focus-visible{outline:.5cqw solid #0a7b8c;outline-offset:.4cqw}
.plate .more{display:flex;gap:1.6cqw}
.plate .more button{flex:1}
@container plate (max-width:420px){.plate .in,.plate button{font-size:3.4cqw}.plate .in small{font-size:3cqw}.plate .in p{font-size:4.4cqw}}
html.fronted .overlay:not(.front),html.fronted .corner,html.fronted .help{opacity:0;pointer-events:none!important}
html.fronted .overlay:not(.front) *{pointer-events:none!important}
.overlay,.corner{transition:opacity .5s}
`

/** What a plate is told of the game it stands before. */
export interface Before {
  readonly where: string
  readonly guests: string | undefined
  readonly savedAt: number
  /** How many games there are, this one among them. */
  readonly games: number
}
export type Choice = 'on' | 'new' | 'games' | 'settings'

const root = (): HTMLElement => {
  const layer = Object.assign(document.createElement('div'), { className: 'overlay front' })
  layer.style.zIndex = '20'
  layer.append(Object.assign(document.createElement('style'), { textContent: plateStyle }))
  document.body.append(layer)
  return layer
}
/** Seconds a thing takes to go. */
const GOES = 0.5
const later = (seconds: number, fn: () => void): void => void setTimeout(fn, seconds * 1000)

/** Seconds the name stands, unless he presses something. */
export const NAME_STANDS = 4
/**
 * The name over the first morning, until the first click or key, which goes to the game as any other does, or until it has stood: the panels are there as soon as the mouse is moved, for that click to be aimed at one.
 * Gone by itself, it leaves the clock waiting for that first press, so that nobody who only looks loses a month.
 */
export function nameOver(): void {
  const layer = root(), goOn = stop(true), begins = wait(), el = Object.assign(document.createElement('div'), { className: 'name', innerHTML: name }), light = morning(), bare = document.documentElement.classList
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', 'Dinopark')
  layer.append(el)
  bare.add('fronted')
  let moved = 0, stands = true
  const panels = (): void => { bare.remove('fronted'); window.removeEventListener('pointermove', onMove) }
  const onMove = (e: PointerEvent): void => { if ((moved += Math.abs(e.movementX) + Math.abs(e.movementY)) > 12) panels() }
  window.addEventListener('pointermove', onMove)
  const away = (): void => {
    if (!stands) return
    stands = false
    el.classList.add('gone')
    light()
    panels()
    goOn()
    later(GOES, () => layer.remove())
  }
  later(NAME_STANDS, away)
  const first = (e: Event): void => {
    // The corner of the page is no play: the settings and the sound are there before anything is.
    if (e.target instanceof Element && e.target.closest('.corner,.set-back,.gm-back')) return
    if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift')) return
    for (const type of ['pointerdown', 'keydown'] as const) window.removeEventListener(type, first, { capture: true })
    away()
    begins()
  }
  for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, first, { capture: true })
}

/** The plate itself, with its words and buttons; whoever stands it somewhere hears what is chosen. */
export function plateOf(before: Before, chosen: (choice: Choice) => void): HTMLElement {
  const el = Object.assign(document.createElement('section'), { className: 'plate' })
  el.setAttribute('aria-label', 'Dinopark')
  el.innerHTML = `${plate}<div class="in"><p>${esc(before.where)}<small>${esc([before.guests, W.left(ago(Date.now() - before.savedAt))].filter(Boolean).join(' · '))}</small></p>
    <button class="go" data-c="on">${W.on}</button>
    <div class="more">${before.games > 1 ? `<button data-c="games">${W.others}</button>` : `<button data-c="games">${W.games}</button>`}<button data-c="new">${W.fresh}</button><button data-c="settings">${W.settings}</button></div></div>`
  el.addEventListener('click', (e) => { const c = (e.target as Element).closest<HTMLElement>('[data-c]')?.dataset.c; if (c) chosen(c as Choice) })
  return el
}

export interface PlateOver {
  /** What is behind it is on the page: its picture gives way to it. */
  ready(): void
  /** The plate goes, and the game with its panels is there. */
  away(): void
}
/** The plate over his own game: over its picture first, for it comes with the page, and over the game itself when that is there. */
export function plateOver(before: Before, seen: string | null, chosen: (choice: Choice) => void): PlateOver {
  const layer = root(), goOn = stop(true), back = Object.assign(document.createElement('div'), { className: 'plate-back' }), pic = Object.assign(document.createElement('div'), { className: 'pic' }), edge = Object.assign(document.createElement('div'), { className: 'edge' })
  if (seen) pic.style.backgroundImage = `url(${seen})`
  document.documentElement.classList.add('fronted')
  back.append(pic, edge, plateOf(before, chosen))
  layer.append(back)
  back.querySelector<HTMLButtonElement>('.go')!.focus({ preventScroll: true })
  return {
    ready: () => pic.classList.add('gone'),
    away() {
      back.classList.add('gone')
      document.documentElement.classList.remove('fronted')
      goOn()
      later(GOES, () => layer.remove())
    },
  }
}
