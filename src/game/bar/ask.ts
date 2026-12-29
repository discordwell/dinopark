/**
 * The small "?" of a window: it opens the handbook at one article (front/handbookPage.ts). It stands at the head of the windows that raise a question they do not answer, and nowhere
 * else: on no tile, and on nothing that is up while an animal is loose. A press on it is heard by the bar's page (bar.ts), wherever the window stands.
 */
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { HANDBOOK_WORDS as W } from '../front/handbookWords.ts'

export const askMark = (article: ArticleId): string => `<button type="button" class="b-ask" data-article="${article}" data-tip="${W.title}" aria-label="${W.title}"><i>?</i></button>`

/** Puts it into the head of a window that is written anew as it changes, before the key that shuts it; it stays till the head is written again. */
export function askIn(head: Element | null, article: ArticleId | null): void {
  const shuts = head?.lastElementChild, has = shuts?.previousElementSibling
  if (!shuts || !article) return
  if (has instanceof HTMLElement && has.classList.contains('b-ask')) { if (has.dataset.article !== article) has.dataset.article = article } else shuts.insertAdjacentHTML('beforebegin', askMark(article))
}

export const ASK_CSS = `
.b-ask.b-ask.b-ask{flex:none;width:30px;height:36px;min-height:0;margin:0;padding:0;display:grid;place-items:center;border:0;border-radius:0;background:none;box-shadow:none;color:inherit;cursor:pointer}
.b-ask i{display:grid;place-items:center;box-sizing:border-box;width:19px;height:19px;border:1.5px solid currentColor;border-radius:50%;font:700 13px/1 var(--b-type);font-style:normal}
.b-ask.b-ask.b-ask:hover{background:var(--b-head-over)}
/* In a frame of window.ts the grip stands before the keys, by their order. */
[data-win] :is(.top,.head,.h)>.b-ask{order:2}
/* On the pages of breeding, whose own key keeps to the right edge. */
.breed .b-ask.b-ask.b-ask{margin-left:auto}.breed .b-ask+.x{margin-left:0}
/* Beside a button of a window's, for what that one does. */
[data-win] .b-with{grid-column:1/-1;display:flex}[data-win] .b-with>button:first-child{flex:1;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left}
/* On the edge of a tray, after its pages. */
.b-pages .b-ask.b-ask.b-ask{height:26px;background:var(--b-sunk);box-shadow:inset 0 0 0 .5px var(--b-edge);color:var(--b-dim)}.b-pages .b-ask.b-ask.b-ask:hover{color:var(--b-ink)}
`
