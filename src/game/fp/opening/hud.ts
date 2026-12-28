/**
 * Unit `fp-view`. The opening scene's marks on the HUD (R41, R51): while it plays the breach's panels
 * stand aside (R35: its one instruction is the help line's); a plain bar shows how far the door is
 * shut while use is held at it; the frame goes red when the raptor catches you and fades as the scene
 * starts again at the grab. Drawn from `FirstPersonView.opening`; it holds no rules.
 */
import type { FirstPersonView } from '../../../contract/view.ts'
import { WAKE_LINES } from '../../../core/data/look.ts'

const CSS = `
.fp-hud.opening>.panel:not(.map),.fp-hud.opening>.cross,.fp-hud.opening>.near{display:none!important}
.fp-hud .opening-door{position:absolute;left:50%;top:62%;width:220px;height:10px;margin-left:-110px;border:2px solid rgba(232,238,240,.85);border-radius:2px;background:rgba(0,0,0,.5)}
.fp-hud .opening-door div{height:100%;background:#e8eef0}
.fp-hud .opening-caught{position:absolute;inset:0;background:#8a0a04}
`

export interface OpeningHud {
  /** Draws the opening's marks for `view`; true while the map is held up to the eye. */
  draw(view: FirstPersonView): boolean
}

export function createOpeningHud(root: HTMLElement): OpeningHud {
  const marks = document.createElement('div')
  marks.innerHTML = `<style>${CSS}</style><div class="opening-caught" hidden></div><div class="wake opening-wake" hidden></div><div class="opening-door" hidden><div></div></div>`
  root.append(...marks.childNodes)
  const caught = root.querySelector<HTMLElement>('.opening-caught')!
  const wake = root.querySelector<HTMLElement>('.opening-wake')!
  const door = root.querySelector<HTMLElement>('.opening-door')!
  const fill = door.firstElementChild as HTMLElement
  return {
    draw(view) {
      const o = view.opening
      root.classList.toggle('opening', o !== null)
      root.classList.toggle('raised', o?.mapRaised === true)
      door.hidden = o?.doorShut == null
      if (o?.doorShut != null) fill.style.width = `${Math.round(o.doorShut * 100)}%`
      caught.hidden = !o || o.caught <= 0 || o.unsaid === true
      if (o && o.caught > 0) caught.style.opacity = (0.75 * o.caught).toFixed(2)
      // R119: the tunnel's catch says where you start again, through its red and only then.
      wake.hidden = caught.hidden
      wake.textContent = WAKE_LINES.caught
      return o?.mapRaised === true
    },
  }
}
