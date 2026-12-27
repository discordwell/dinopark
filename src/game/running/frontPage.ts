/**
 * The first page of the town's paper (R411): the page as it will be printed, with the names to choose from under it and a line to write, laid open by a press on the
 * assistant's words and never by itself; the same page to look at once it hangs at the gate; and small, pinned to the Ministry's letter. Its picture is one of the
 * animal as it stands in its pen that moment.
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { PAGE_MAX, type FirstPage } from '../../core/running/firstPage.ts'
import type { Run } from '../../core/running/state.ts'
import { penById } from '../../core/frontback/park.ts'
import { PAGE, underIt } from '../../core/view/pageWords.ts'
import { createPanel, esc, lettersOf, roomFor } from '../builder/panels.ts'
import { px } from '../front/words.ts'

/** The picture on it, in pixels of the page. */
export const PAGE_PRINT = { width: 316, height: 214 }

const CSS = `
.fpage{background:#fbf6e6;color:#1d2a30;border:1px solid #cdbf98;padding:9px 11px 10px;box-shadow:2px 3px 0 #03263333;display:flex;flex-direction:column;gap:5px}
.fpage .mast{display:flex;flex-direction:column;align-items:center;border-bottom:3px double #1d2a30;padding-bottom:4px}
.fpage .mast b{font:700 25px/1.05 Georgia,'Times New Roman',serif}
.fpage .mast i{font:400 11px/1.3 Georgia,serif}
.fpage .shot{display:block;width:100%;aspect-ratio:316/214;object-fit:cover;background:#cfe0b6;filter:saturate(.8) contrast(1.04)}
.fpage .under{font:700 17px/1.22 Georgia,serif;text-align:center;min-height:21px;overflow-wrap:anywhere}
.run-page{z-index:4;width:352px;box-sizing:border-box;padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px}
.run-page[hidden]{display:none!important}
/* Room for the letters that are left, which come up under the field. */
.run-page .names{display:flex;flex-wrap:wrap;gap:4px;margin-top:17px}
.run-page .names button{font-size:12.5px;padding:3px 9px}
.run-page .names button.on{background:var(--gold)}
.run-page input{font:700 16px/1.2 Georgia,serif;text-align:center;box-sizing:border-box;width:100%;border:1.5px dashed #8a7c55;border-radius:4px;background:#fffdf4;color:#1d2a30;padding:4px 6px}
.run-page .do{display:flex;gap:6px;justify-content:flex-end}
.run-page .do button{min-height:32px;padding:0 14px}
.run-page .do .go{background:var(--gold);border-color:var(--ink)}
.run-card .pinned{position:relative;width:168px;margin:2px auto 10px;transform:rotate(-2.5deg)}
.run-card .pinned::before{content:'';position:absolute;z-index:1;left:50%;top:-6px;width:13px;height:13px;margin-left:-6px;border-radius:50%;background:#ed4034;box-shadow:inset -2px -2px 0 #ae3537,1px 2px 0 #0326334d}
.run-card .pinned .fpage{padding:6px 7px 7px;gap:3px}.run-card .pinned .mast b{font-size:14px}.run-card .pinned .mast i{font-size:7px}.run-card .pinned .under{font-size:10.5px;min-height:0}
`

/** The page itself. `under`: what stands below the picture, as html. */
const sheet = (day: number, photo: string | null, under: string): string =>
  `<div class="fpage"><div class="mast"><b>${esc(PAGE.head)}</b><i>${esc(PAGE.small(day))}</i></div>${photo ? `<img class="shot" src="${photo}" alt="">` : '<div class="shot"></div>'}<div class="under">${under}</div></div>`
export const printedPage = (page: FirstPage, photo: string | null): string => sheet(page.printed ?? page.on + 1, photo, esc(underIt(page)))

export interface FrontPage {
  readonly el: HTMLElement
  open(): void
  close(): void
  isOpen(): boolean
  /** An animal pressed on the map while it lies open. False: it is not asked for just now. */
  pick(pen: number): boolean
  /** The page that is out, small and with a pin in it; nothing where there is none. */
  pinned(run: Run): string
  /** The picture on it, as a data address; null where nobody is on it. */
  picture(run: Run): string | null
  frame(run: Run, left: number, top: number): void
  dispose(): void
}
export interface FrontPageHost {
  /** Says it to the paper. */
  print(pen: number, line: string): boolean
  /** A picture of an animal as it stands; null where none can be taken. */
  photo(pen: number): string | null
  play(what: 'open' | 'pick' | 'print'): void
}

export function createFrontPage(overlay: HTMLElement, host: FrontPageHost): FrontPage {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false, chosen: number | null = null, line = '', shot: { readonly pen: number; readonly url: string | null } | null = null
  /** One picture for each, till it is laid open anew. */
  const photoOf = (pen: number): string | null => { if (shot?.pen !== pen) shot = { pen, url: host.photo(pen) }; return shot.url }
  /** Of whoever is on it: as it stands, or drawn, once it lives here no more. */
  const pictured = (run: Run): string | null => {
    const of = run.page?.of
    if (!of) return null
    return (penById(run.park, of.pen)?.name === of.name ? photoOf(of.pen) : null) ?? `data:image/svg+xml,${encodeURIComponent(animalHead(of.species, null))}`
  }
  const choose = (pen: number): void => { if (chosen !== pen) { chosen = pen; host.play('pick') } }
  const send = (): void => {
    // Too long for the page: back into the line, at its end, and how many letters are too many is said again (D313).
    const box = lettersOf(line) > PAGE_MAX ? panel.el.querySelector('input') : null
    if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); box.dispatchEvent(new InputEvent('input', { bubbles: true })) }
    else if (chosen !== null && host.print(chosen, line)) { open = false; host.play('print') }
  }
  const panel = createPanel(overlay, 'run-page', (action, data) => {
    if (action === 'x') open = false
    else if (action === 'who') choose(Number(data.pen))
    else if (action === 'print') send()
  })
  panel.el.addEventListener('input', (e) => { if (e.target instanceof HTMLInputElement) line = e.target.value })
  panel.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.target.blur(); send() } })
  panel.el.hidden = true
  return {
    el: panel.el,
    open() { open = true; shot = null; host.play('open') },
    close() { open = false },
    isOpen: () => open,
    pick(pen) { if (!open) return false; choose(pen); return true },
    pinned(run) {
      const { page } = run
      return page?.printed !== undefined && page.of ? `<div class="pinned">${printedPage(page, pictured(run))}</div>` : ''
    },
    picture: pictured,
    frame(run, left, top) {
      const { page } = run
      if (!page || !run.park.pens.length) open = false
      panel.el.hidden = !open
      if (!open || !page) return
      panel.el.style.left = px(left)
      panel.el.style.top = px(top)
      if (page.printed !== undefined) {
        panel.set(`${printedPage(page, pictured(run))}<div class="do"><button data-action="x">OK</button></div>`)
        return
      }
      // What he has said already is there to be changed.
      if (chosen === null && page.of) { chosen = page.of.pen; line = page.of.line }
      if (chosen === null || !penById(run.park, chosen)) chosen = run.park.pens[0]!.id
      panel.set(sheet(page.on + 1, photoOf(chosen), `<input type="text" ${roomFor(PAGE_MAX)} value="${esc(line)}" placeholder="${esc(PAGE.yours)}" aria-label="${esc(PAGE.yours)}">`)
        + `<div class="names">${run.park.pens.map((p) => `<button class="${p.id === chosen ? 'on' : ''}" data-action="who" data-pen="${p.id}">${esc(p.name)}</button>`).join('')}</div>`
        + `<div class="do"><button data-action="x">${esc(PAGE.close)}</button><button class="go" data-action="print">${esc(PAGE.print)}</button></div>`)
    },
    dispose() { panel.el.remove(); style.remove() },
  }
}
