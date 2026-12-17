/** Unit `shell`. The cards: demo day, the IPO bell and the bridge card, the ending. Plain DOM panels. */
import type { CardView } from '../../contract/view.ts'
import { cards } from '../../assets/looks/brochure/ui/cards.ts'
import { lastPicture } from '../builder/snapshot.ts'
import type { MountCard } from '../screens.ts'

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

const list = (className: string, items: readonly string[]): HTMLUListElement => {
  const ul = element('ul', className)
  ul.append(...items.map((item) => element('li', '', item)))
  return ul
}

/**
 * The first half's cards (demo day, the IPO bell) in the picked look's stock: cream panel, navy ink
 * and rule, the look's bold italic heading and its sea-green button, the same as the builder's panels
 * (src/game/builder/panels.ts). The ending keeps the page's plain card.
 */
const CARD_CSS = `
.card[data-card='demoDay'],.card[data-card='ipo']{--stock:#fff5d5;--ink:#123849;--sea:#136372;--gold:#ffb928;--alert:#ed4034;--dim:rgba(18,56,73,.62);
  background:var(--stock);color:var(--ink);border:2px solid var(--ink);border-radius:12px;box-shadow:4px 5px 0 rgba(6,60,68,.34);padding:22px 26px 20px;font:15px/1.45 system-ui,sans-serif;width:min(500px,90vw)}
.card[data-card='demoDay'] h1,.card[data-card='ipo'] h1{font-size:30px;font-weight:900;font-style:italic;line-height:1.05;color:var(--sea);margin:0 0 10px}
.card[data-card='demoDay'][data-outcome='failed'] h1,.card[data-card='ipo'][data-outcome='bridge'] h1,.card[data-card='ipo'][data-outcome='sold'] h1{color:var(--alert)}
.card[data-card='demoDay'] ul.lines,.card[data-card='ipo'] ul.lines{list-style:none;padding:0;margin:0}
.card[data-card='demoDay'] ul.lines li,.card[data-card='ipo'] ul.lines li{margin:2px 0}
.card[data-card='demoDay'] ul.lines li:first-child,.card[data-card='ipo'] ul.lines li:first-child{font-weight:700}
.card[data-card='ipo'] details.why summary{cursor:pointer;color:var(--sea);font-weight:800;font-size:13px;margin-top:10px}
.card[data-card='ipo'] .gaps li{color:var(--ink)}
.card[data-card='demoDay'] button.primary,.card[data-card='ipo'] button.primary{background:var(--sea);color:var(--stock);border:2px solid var(--ink);border-radius:8px;font-weight:800;font-size:16px;padding:8px 18px;box-shadow:2px 3px 0 rgba(6,60,68,.34)}
.card .print{display:block;width:216px;max-width:100%;aspect-ratio:216/136;flex:none}
.card .print svg{display:block;width:100%;height:100%}
.card .beside{display:flex;gap:18px;align-items:flex-start}
.card .beside>.copy{flex:1;min-width:0}
.card[data-card='demoDay'],.card[data-card='ipo']{width:min(640px,92vw)}
@media (max-width:620px){.card .beside{flex-direction:column}}
.card[data-card='demoDay'] button.primary:focus-visible,.card[data-card='ipo'] button.primary:focus-visible{outline:3px solid var(--gold)}
`

/** Asks for pointer lock inside the click's gesture; a refusal leaves the view's own click-to-look in charge. */
const holdMouse = (canvas: HTMLCanvasElement): void => void Promise.resolve(canvas.requestPointerLock()).catch(() => {})

/** A card with one button: continue on demo day and the IPO; play again at the ending, which takes no input. */
export const mountCard: MountCard = (host) => {
  const panel = element('section', 'panel card')
  // The player's own park behind the card, as they left it (none before the first build).
  const picture = lastPicture()
  const backdrop = picture ? element('img', 'card-backdrop') : null
  if (backdrop) {
    backdrop.src = picture!
    backdrop.alt = ''
    backdrop.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78) saturate(.9);pointer-events:none'
    host.overlay.append(backdrop)
  }
  const style = element('style', '')
  style.textContent = CARD_CSS
  host.overlay.append(style, panel)
  let shown = ''

  const render = (view: CardView): void => {
    const button = element('button', 'primary')
    const parts: HTMLElement[] = [element('h1', '', view.title), list('lines', view.lines)]
    switch (view.card) {
      case 'demoDay':
        panel.dataset.outcome = view.passed ? 'passed' : 'failed'
        button.textContent = view.button
        button.onclick = () => host.act({ act: 'demoDay', input: { kind: 'continue' } })
        break
      case 'ipo':
        panel.dataset.outcome = view.outcome
        if (view.gaps.length) {
          // The board's reasons, one click away (R35).
          const why = element('details', 'why')
          why.append(element('summary', '', 'Why'), list('gaps', view.gaps))
          parts.push(why)
        }
        button.textContent = view.button
        button.onclick = (e) => {
          // R41: the cut to first person. The click that leaves the card holds the mouse, so the player
          // is in the dome looking around at once, with no click to start between the card and the claw.
          if (view.outcome !== 'bridge' && e.pointerType !== 'touch') holdMouse(host.stage.renderer.domElement)
          host.act({ act: 'ipo', input: { kind: 'continue' } })
        }
        break
      case 'ending':
        panel.dataset.outcome = 'ending'
        if (view.deaths.length) parts.push(element('h2', '', 'The dead'), list('deaths', view.deaths))
        parts.push(element('p', 'score', view.score))
        button.textContent = 'Play again'
        button.onclick = () => location.reload()
        break
    }
    panel.dataset.card = view.card
    // Astra's print for the card (ui/cards.ts), beside the copy: how the round went, or how the night ended.
    const print = element('figure', 'print')
    print.innerHTML = view.card === 'demoDay' ? cards.demoDay[view.passed ? 'passed' : 'failed'] : view.card === 'ipo' ? cards.ipo[view.outcome] : cards.ending[view.ending]
    print.style.margin = '0'
    const copy = element('div', 'copy')
    copy.append(...parts, button)
    const beside = element('div', 'beside')
    beside.append(print, copy)
    panel.replaceChildren(beside)
    button.focus({ preventScroll: true })
  }

  return {
    draw(view) {
      const json = JSON.stringify(view)
      if (json === shown) return
      shown = json
      render(view)
    },
    dispose: () => {
      panel.remove()
      style.remove()
      backdrop?.remove()
    },
  }
}
