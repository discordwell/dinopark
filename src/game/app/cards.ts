/** Unit `shell`. The cards: demo day, the IPO bell and the bridge card, the ending. Plain DOM panels. */
import type { CardView } from '../../contract/view.ts'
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

/** A card with one button: continue on demo day and the IPO; play again at the ending, which takes no input. */
export const mountCard: MountCard = (host) => {
  const panel = element('section', 'panel card')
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
        if (view.gaps.length) parts.push(element('h2', '', 'The board names two gaps'), list('gaps', view.gaps))
        button.textContent = view.button
        button.onclick = () => host.act({ act: 'ipo', input: { kind: 'continue' } })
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
    dispose: () => panel.remove(),
  }
}
