/**
 * The end of a night (R370; a playtester, of the card there was: "a little box on black, it looks like a program's message after that walk"). The last thing he saw goes on over the whole window, the design
 * model's picture (src/assets/looks/brochure/ui/nightEnd.ts) in the night's own hard pixels with its rain, and comes slowly out of the dark; then the words, cardView.ts's, one after another; and some
 * seconds after the last of them the one button. Enter, Space, Escape or a click brings what is still to come at once, and presses nothing by it. With reduced motion all of it is there from the
 * first and the rain hangs still. Loaded by the card itself, when a night has ended.
 */
import type { CardView } from '../../contract/view.ts'
import { NIGHT_TYPE, writesInDots } from '../horror/dotType.ts'
import { detail } from '../../assets/looks/brochure/ui/detail.ts'
import { NIGHT_END_CSS, NIGHT_END_TIMES, nightEndPicture, type NightEndKind } from '../../assets/looks/brochure/ui/nightEnd.ts'

type Ended = Extract<CardView, { readonly card: 'ending' }>

/** As the night is drawn (NIGHT_PRINT): so many rows, each colour in so many steps, sown over a four by four square. */
const ROWS = 200, STEPS = 31, SOWN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const
const RAIN = { drops: 90, falls: 210, long: [5, 11], ink: '176,204,210', most: 0.34, frames: 24 } as const
const LINE_SECONDS = 1.3

const BASE_CSS = `
.night-end.card{position:absolute;inset:0;width:auto;max-width:none;height:auto;max-height:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;transform:none;background:#000;color:#b9c4bd;overflow:hidden;container:night-end/size;animation:none}
.night-end .scene{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.night-end .words{position:absolute}
.night-end ul{list-style:none;margin:0;padding:0}
.night-end .face svg{display:block;width:100%;height:100%}
.night-end .words>*,.night-end li{opacity:0}
.night-end ul{opacity:1!important}
.night-end button{visibility:hidden}
.night-end .come{opacity:1}
.night-end button.come{visibility:visible}
@media (prefers-reduced-motion:no-preference){.night-end .words>*,.night-end li{transition:opacity ${LINE_SECONDS}s ease-in}}
`

export const kindOf = (view: Pick<Ended, 'there' | 'out' | 'ending'>): NightEndKind => (view.there !== undefined ? 'town' : view.out === 'town' ? 'gate' : view.ending === 'contain' ? 'held' : 'pad')

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e }

export function showNightEnd(host: HTMLElement, view: Ended, button: HTMLButtonElement): () => void {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  const style = make('style')
  writesInDots()
  style.textContent = `.night-end{--dots:${NIGHT_TYPE}}${BASE_CSS}${NIGHT_END_CSS}`
  const section = make('section', 'card night-end'), scene = make('canvas', 'scene'), words = make('div', 'words')
  section.dataset.card = 'ending'
  section.dataset.kind = kindOf(view)
  scene.setAttribute('aria-hidden', 'true')
  /** What comes together, one after another. */
  const turns: HTMLElement[][] = []
  const title = make('h1', '', view.title), lines = make('ul', 'lines')
  turns.push([title], ...view.lines.map((l) => { const li = make('li', '', l); lines.append(li); return [li] }))
  words.append(title, lines)
  if (view.deaths.length > 0) {
    const head = make('h2', '', 'The dead'), dead = make('ul', 'deaths')
    view.deaths.forEach((line, i) => {
      const li = make('li', '', line), face = view.faces?.[i], picture = face == null ? undefined : detail[face]?.night
      if (picture !== undefined) { const at = make('i', 'face'); at.innerHTML = picture; li.prepend(at) }
      dead.append(li)
      turns.push(i === 0 ? [head, li] : [li])
    })
    words.append(head, dead)
  }
  for (const [name, text] of [['living', view.living], ['score', view.score ?? undefined]] as const) if (text !== undefined) { const p = make('p', name, text); words.append(p); turns.push([p]) }
  words.append(button)
  section.append(scene, words)
  host.append(style, section)

  const T = NIGHT_END_TIMES, waits: number[] = []
  let done = false
  const last = (): void => {
    if (done) return
    done = true
    button.classList.add('come')
    button.focus({ preventScroll: true })
  }
  const all = (): void => { for (const w of waits) clearTimeout(w); turns.flat().forEach((e) => e.classList.add('come')); last() }
  if (still) all()
  else {
    turns.forEach((turn, i) => waits.push(window.setTimeout(() => turn.forEach((e) => e.classList.add('come')), (T.first + i * T.each) * 1000)))
    waits.push(window.setTimeout(last, (T.first + (turns.length - 1) * T.each + T.button) * 1000))
    scene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.picture * 1000, easing: 'ease-in-out', fill: 'both' })
  }
  const sooner = (e: Event): void => {
    if (done || (e instanceof KeyboardEvent && !['Enter', ' ', 'Escape'].includes(e.key))) return
    e.preventDefault()
    e.stopPropagation()
    all()
  }
  window.addEventListener('keydown', sooner, true)
  section.addEventListener('pointerdown', sooner)

  const stop = paint(scene, nightEndPicture(kindOf(view), view.there ?? []), still)
  return () => {
    for (const w of waits) clearTimeout(w)
    window.removeEventListener('keydown', sooner, true)
    stop()
    section.remove()
    style.remove()
  }
}

/** The picture in the night's own rows, filling the canvas's place, and the rain over it. */
function paint(scene: HTMLCanvasElement, svg: string, still: boolean): () => void {
  const picture = new Image(), out = scene.getContext('2d')!
  let base: HTMLCanvasElement | null = null, frame = 0, was = 0, gone = false
  const drops = Array.from({ length: RAIN.drops }, (_, i) => { const r = (n: number): number => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }; return { x: r(1), y: r(2), near: 0.45 + 0.55 * r(3) } })
  const draw = (seconds: number): void => {
    if (base === null) return
    const { width: w, height: h } = scene
    out.drawImage(base, 0, 0)
    for (const d of drops) {
      const long = RAIN.long[0] + (RAIN.long[1] - RAIN.long[0]) * d.near, y = ((d.y * (h + 40) + seconds * RAIN.falls * d.near) % (h + 40)) - 20, x = (((d.x * (w + 30) - y * 0.07) % (w + 30)) + w + 30) % (w + 30) - 15
      out.fillStyle = `rgba(${RAIN.ink},${(RAIN.most * d.near).toFixed(2)})`
      for (let k = 0; k < long; k++) out.fillRect(Math.round(x - k * 0.07), Math.round(y + k), 1, 1)
    }
  }
  const lay = (): void => {
    const box = scene.getBoundingClientRect()
    if (!picture.complete || picture.naturalWidth === 0 || box.width < 2 || box.height < 2) return
    const w = Math.max(60, Math.round((ROWS * box.width) / box.height)), h = ROWS
    if (base !== null && scene.width === w && scene.height === h) return
    Object.assign(scene, { width: w, height: h })
    base = document.createElement('canvas')
    Object.assign(base, { width: w, height: h })
    const c = base.getContext('2d')!, k = Math.max(w / 1600, h / 1000)
    c.imageSmoothingQuality = 'high'
    c.drawImage(picture, (w - 1600 * k) / 2, (h - 1000 * k) / 2, 1600 * k, 1000 * k)
    const bits = c.getImageData(0, 0, w, h)
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) for (let q = 0; q < 3; q++) bits.data[i + q] = (Math.floor((bits.data[i + q]! / 255) * STEPS + (SOWN[(x & 3) + 4 * (y & 3)]! + 0.5) / 16) / STEPS) * 255
    c.putImageData(bits, 0, 0)
    draw(0)
  }
  picture.onload = lay
  picture.width = 1600
  picture.height = 1000
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const sized = new ResizeObserver(lay)
  sized.observe(scene)
  const go = (now: number): void => {
    if (gone) return
    frame = requestAnimationFrame(go)
    if (now - was < 1000 / RAIN.frames) return
    was = now
    draw(now / 1000)
  }
  if (!still) frame = requestAnimationFrame(go)
  return () => { gone = true; cancelAnimationFrame(frame); sized.disconnect() }
}
