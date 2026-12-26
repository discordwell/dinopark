/**
 * The title for who has been through the night (R336): the same plate over the same zoo, seen where it always was, on the monitor on its desk, in the
 * room with the red band (control/turn.ts), with that room's sounds, once a click has let the page be heard. Nothing is said about it. Going on, he leans in until
 * the glass fills the view, and what is on it is his again. Fetched for nobody else.
 */
import type { Photo } from '../app/gameSave.ts'
import { TURN_CSS, createTurn } from '../control/turn.ts'
import { createSoundPlayer } from '../sound/sound.ts'
import type { Stage } from '../../gfx/stage.ts'
import { plateOf, plateStyle, type Before, type Choice } from './title.ts'

const CSS = `
.mon{position:absolute;inset:0;overflow:hidden;background:#0c1d1b}
.mon .pic{position:absolute;inset:0;background:#24423c center/cover;filter:saturate(.75) brightness(.8)}
.mon .lines{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgb(4 14 12 / .3) 0 1px,transparent 1px 4px),radial-gradient(ellipse at 50% 50%,transparent 52%,rgb(0 0 0 / .55) 100%)}
.mon .plate{pointer-events:auto;animation:none;width:min(820px,calc(94cqh * 560 / 520))}
.mon-room{position:fixed;inset:0;z-index:20;overflow:hidden}
`
/** Seconds he takes to lean in. */
const LEANS = 1.1

export function monitorOn(stage: Stage, before: Before, photo: Photo | null, chosen: (choice: Choice) => void): { readonly gone: Promise<void> } {
  const holder = Object.assign(document.createElement('div'), { className: 'mon-room' }), glass = Object.assign(document.createElement('div'), { className: 'mon' }), other = document.createElement('div')
  const pic = Object.assign(document.createElement('div'), { className: 'pic' }), style = Object.assign(document.createElement('style'), { textContent: CSS + TURN_CSS + plateStyle })
  if (photo) pic.style.backgroundImage = `url(${photo.seen})`
  let leaning = 0, on = false, done!: () => void
  const gone = new Promise<void>((settle) => { done = settle })
  const plate = plateOf(before, (c) => { if (c === 'on') on = true; else chosen(c) })
  // It is laid out as a page is, for its own glass.
  const sized = Object.assign(document.createElement('div'), { className: 'sized' })
  sized.append(plate)
  glass.append(pic, sized, Object.assign(document.createElement('div'), { className: 'lines' }))
  other.style.cssText = 'position:absolute;inset:0;background:#0b1214'
  document.head.append(style)
  document.body.append(holder)
  const turn = createTurn(holder, glass, other), canvas = stage.renderer.domElement
  const player = createSoundPlayer()
  let last = performance.now(), t = 0, raf = 0
  stage.setPrint({ fit: (w, h) => { stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); stage.renderer.setSize(w, h); turn.fit(w, h) }, render: () => turn.sit(stage.renderer, 1 - leaning, t) })
  const frame = (now: number): void => {
    // Never back, as in runGame.ts: a frame can bear the time from before a long opening.
    const seconds = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    t += seconds
    if (on) leaning = Math.min(1, leaning + seconds / LEANS)
    player.play([], null, { kind: 'room', animals: [] })
    stage.render()
    if (leaning < 1) { raf = requestAnimationFrame(frame); return }
    // The glass fills the view, and the picture on it stays until his game is there.
    cancelAnimationFrame(raf)
    stage.setPrint(null)
    turn.dispose()
    player.dispose()
    holder.replaceChildren(glass)
    plate.remove()
    done()
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { holder.remove(); style.remove() }, 250)))
  }
  canvas.style.visibility = ''
  raf = requestAnimationFrame(frame)
  plate.querySelector<HTMLButtonElement>('.go')?.focus({ preventScroll: true })
  return { gone }
}
