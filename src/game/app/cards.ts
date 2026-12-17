/** Unit `shell`. The cards: demo day, the IPO bell and the bridge card, the ending. Plain DOM panels. */
import type { CardView } from '../../contract/view.ts'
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
  host.overlay.append(panel)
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
    panel.replaceChildren(...parts, button)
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
      backdrop?.remove()
    },
  }
}
