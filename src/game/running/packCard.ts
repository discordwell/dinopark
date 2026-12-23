/**
 * What goes with him (R329): the closing year's list, opened from the strip. Each animal with how its pen looks and its statues,
 * or that it has neither yet; a click on one goes to it, where both can still be made. It draws core's packingOf and decides
 * nothing.
 */
import { px } from '../front/words.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import type { Packing } from '../../core/frontback/packing.ts'
import { PACK_WORDS } from '../../core/view/runWords.ts'
import { createPanel, esc } from '../builder/panels.ts'
import { PEN_SWATCHES } from './animalCard.ts'
import { GARDEN_ICON } from './gardenIcons.ts'

const CSS = `
.run-pack{left:50%;transform:translateX(-50%);width:430px;padding:10px 12px 12px;display:flex;flex-direction:column;gap:7px;z-index:3}
.run-pack[hidden]{display:none!important}
.run-pack .head{display:flex;align-items:center;gap:8px;font:700 17px Georgia,serif}
.run-pack .head span{flex:1}
.run-pack .head button{padding:0 8px;height:26px}
.run-pack .list{display:flex;flex-direction:column;gap:4px;max-height:min(440px,calc(100cqh - 350px));overflow:auto}
.run-pack .list button{display:grid;grid-template-columns:30px 88px 1fr auto;align-items:center;gap:8px;text-align:left;padding:4px 9px 4px 5px}
.run-pack .list svg{width:28px;height:23px;display:block}
.run-pack .list b{font-size:14px;overflow:hidden;text-overflow:ellipsis}
.run-pack .list i{display:flex;gap:4px;align-items:center;font:600 12px system-ui,sans-serif;color:#45616a}
.run-pack .list i u{width:18px;height:18px;border-radius:50%;border:1.5px solid #123849}
.run-pack .rest{font-size:13px;line-height:1.35;color:#45616a}
`

export interface PackCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  /** `top`: pixels from the window's top; null: it cannot be open now. */
  frame(packing: Packing | null, top: number): void
  dispose(): void
}

/** `look`: an animal of the list was clicked. */
export function createPackCard(overlay: HTMLElement, look: (pen: number) => void): PackCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false
  const panel = createPanel(overlay, 'run-pack', (action, data) => {
    if (action === 'x') open = false
    else if (action === 'look') { open = false; look(Number(data.pen)) }
  })
  const { el } = panel
  el.hidden = true
  return {
    el,
    toggle() { open = !open },
    close() { open = false },
    frame(p, top) {
      if (!p) open = false
      el.hidden = !open
      if (!p || !open) return
      el.style.top = px(top)
      const rows = p.animals.map((a) => {
        const swatches = a.look ? `<i>${PEN_SWATCHES.map(([of, inks]) => `<u style="background:${inks[a.look![of]] ?? inks[0]}"></u>`).join('')}</i>` : `<i>${esc(PACK_WORDS.plain)}</i>`
        return `<button data-action="look" data-pen="${a.pen}">${glyph({ tool: 'pen', species: a.species }) ?? '<span></span>'}<b>${esc(a.name)}</b>${swatches}<i>${a.casts.length ? `${GARDEN_ICON.statue}${a.casts.length > 1 ? a.casts.length : ''}` : esc(PACK_WORDS.noStatue)}</i></button>`
      }).join('')
      panel.set(`<div class="head"><span>${esc(PACK_WORDS.title)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><div class="list">${rows}</div><div class="rest">${esc(PACK_WORDS.rest(p.gondola, p.drawings))}</div>`)
    },
    dispose() {
      panel.dispose()
      style.remove()
    },
  }
}
