/** Unit `shell`. The cards: demo day, the IPO bell and the bridge card, the ending. Plain DOM panels. */
import type { CardView } from '../../contract/view.ts'
import { cards, street } from '../../assets/looks/brochure/ui/cards.ts'
import { detail } from '../../assets/looks/brochure/ui/detail.ts'
import { hasPicture, showLastPicture } from '../builder/snapshot.ts'
import type { MountCard } from '../screens.ts'
import { NIGHT_OVER } from '../../core/view/help.ts'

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
 * The cards (demo day, the IPO bell, the ending) in the picked look's stock: cream panel, navy ink
 * and rule, the look's bold italic heading and its sea-green button, the same as the builder's panels
 * (src/game/builder/panels.ts). The ending too (round four: it kept the page's plain card).
 */
const CARD_CSS = `
.card[data-card]{--stock:#fff5d5;--ink:#123849;--sea:#136372;--gold:#ffb928;--alert:#ed4034;--dim:rgba(18,56,73,.62);
  background:var(--stock);color:var(--ink);border:2px solid var(--ink);border-radius:12px;box-shadow:4px 5px 0 rgba(6,60,68,.34);padding:22px 26px 20px;font:15px/1.45 system-ui,sans-serif;width:min(640px,92cqw)}
.card[data-card] h1{font-size:30px;font-weight:900;font-style:italic;line-height:1.05;color:var(--sea);margin:0 0 10px}
.card[data-card] h2{font-size:15px;font-weight:800;color:var(--sea);margin:12px 0 2px;text-transform:none;letter-spacing:0}
.card[data-card='demoDay'][data-outcome='failed'] h1,.card[data-card='ipo'][data-outcome='bridge'] h1,.card[data-card='ipo'][data-outcome='sold'] h1{color:var(--alert)}
.card[data-card] ul{list-style:none;padding:0;margin:0}
.card[data-card] ul li{margin:2px 0}
.card[data-card] ul.lines li:first-child{font-weight:700}
.card[data-card] p.score{font-weight:800;margin:12px 0 0}
.card[data-card='ipo'] details.why summary{cursor:pointer;color:var(--sea);font-weight:800;font-size:13px;margin-top:10px}
.card[data-card='ipo'] .gaps li{color:var(--ink)}
.card[data-card] button.primary{background:var(--sea);color:var(--stock);border:2px solid var(--ink);border-radius:8px;font-weight:800;font-size:16px;padding:8px 18px;box-shadow:2px 3px 0 rgba(6,60,68,.34);cursor:pointer}
.card .print{display:block;width:216px;max-width:100%;aspect-ratio:216/136;flex:none}
.card .print svg{display:block;width:100%;height:100%}
.card .beside{display:flex;gap:18px;align-items:flex-start}
.card .beside>.copy{flex:1;min-width:0}
/* 2026-12-24 (new-1: "a little fast and a little bright" after the roaring): it is still night when it comes, and it comes slowly out of the dark; the bright morning is behind its button. */
.card[data-card='ending']{--stock:#0a1318;--ink:#b9c4bd;--sea:#8fb0ac;border-color:#22323a;box-shadow:none;animation:night-card 2.6s ease 1.4s both}
.card[data-card='ending'] .print{filter:brightness(.36) saturate(.5)}
.card[data-card='ending'] .face{filter:brightness(.6) saturate(.6)}
.card[data-card='ending'] ul.deaths li{color:#d3a698}
.card[data-card='ending'] button.primary{background:#16262d;color:#cfd8cf;border-color:#33464e;box-shadow:none}
@keyframes night-card{from{opacity:0}to{opacity:1}}
@container page (max-width:620px){.card .beside{flex-direction:column}}
.card[data-card] button.primary:focus-visible{outline:3px solid var(--gold)}
`

/** Asks for pointer lock inside the click's gesture; a refusal leaves the view's own click-to-look in charge. */
const holdMouse = (canvas: HTMLCanvasElement): void => void Promise.resolve(canvas.requestPointerLock()).catch(() => {})

/** The ending card's button when the night hands the park back (round fourteen): the morning after, in the same park. */
export const TO_THE_MORNING = 'To the morning'
/** The help line under an ending card whose button is the morning (help.ts's line names NIGHT_OVER). */
export const READ_THEN_MORNING = `That was the night: read your fate, then press '${TO_THE_MORNING}'.`

/**
 * A card with one button: continue on demo day and the IPO; at the ending, the morning after (`morning`,
 * when the night came from the player's park), or else play again. The ending takes no input.
 */
export const mountCard = ((host, morning: (() => void) | null = null) => {
  const panel = element('section', 'panel card')
  // The player's own park behind the card, as they left it. With none (a night opened with no build before it,
  // as the test door opens one), the look's own sea at dusk, never an empty sky (round sixteen's morning play).
  const backdrop = hasPicture() ? element('canvas', 'card-backdrop') : element('div', 'card-backdrop')
  if (backdrop instanceof HTMLCanvasElement) showLastPicture(backdrop)
  backdrop.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78) saturate(.9);pointer-events:none' +
    (backdrop instanceof HTMLCanvasElement ? '' : ';background:radial-gradient(ellipse at 50% 35%,#1f6b78 0%,#123849 60%,#0a2430 100%)')
  host.overlay.append(backdrop)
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
        if (view.deaths.length) {
          const dead = list('deaths', view.deaths)
          // Edited by look, round twenty-three (2026-12-19, the brief's leftover: "the faces beside the named dead on
          // the ending card"): each named man's face from the night's row before his line (CardView.faces).
          dead.querySelectorAll('li').forEach((li, i) => {
            const face = view.faces?.[i]
            const picture = face == null ? undefined : detail[face]?.night
            if (picture === undefined) return
            const i_ = element('i', 'face')
            i_.innerHTML = picture
            i_.style.cssText = 'display:inline-block;width:2em;height:2em;vertical-align:middle;margin-right:.5em;border-radius:50%;overflow:hidden'
            i_.querySelector('svg')?.setAttribute('style', 'display:block;width:100%;height:100%')
            li.prepend(i_)
          })
          parts.push(element('h2', '', 'The dead'), dead)
        }
        if (view.living !== undefined) parts.push(element('p', 'living', view.living))
        if (view.score !== null) parts.push(element('p', 'score', view.score))
        button.textContent = morning ? TO_THE_MORNING : NIGHT_OVER
        button.onclick = morning ?? (() => location.reload())
        break
    }
    panel.dataset.card = view.card
    // Behind the ending's card is the night it came out of.
    if (view.card === 'ending') backdrop.style.cssText += ';filter:brightness(.07) saturate(.5);background:#010304'
    // Astra's print for the card (ui/cards.ts), beside the copy: how the round went, or how the night ended.
    const print = element('figure', 'print')
    print.innerHTML = view.card === 'demoDay' ? cards.demoDay[view.passed ? 'passed' : 'failed'] : view.card === 'ipo' ? cards.ipo[view.outcome] : view.there !== undefined ? street(view.there) : cards.ending[view.out ?? view.ending]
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
}) satisfies MountCard
