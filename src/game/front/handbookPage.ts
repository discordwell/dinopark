/**
 * The handbook as a page over the game, like the settings: the clock stands while it is open. Its articles at the left, with a field to search them; the one that is open at the right. It has
 * the look of the bar and its windows (src/game/bar/look.ts), and is fetched as it is opened first. What stands in it is core/view/handbook.ts's and nothing more: whatever else a game has to
 * add (`further`) is given to it by that game, and a page without any does not say that there could be.
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { HANDBOOK } from '../../core/view/handbook.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { bound, type Article, type Stage } from '../../core/view/handbookSays.ts'
import { look } from '../bar/look.ts'
import { esc } from '../builder/panels.ts'
import { keysPlain } from './keys.ts'
import { articleHtml, begins, found, wordsOf } from './handbookHtml.ts'
import { HANDBOOK_WORDS as W } from './handbookWords.ts'
import { shutsBeside } from './layer.ts'
import { stop } from './stopped.ts'

const CSS = `
.hb-back{position:absolute;inset:0;box-sizing:border-box;padding:14px;display:flex;align-items:center;justify-content:center;background:rgb(6 40 48 / .5);pointer-events:auto}
.hb{display:grid;grid-template:auto minmax(0,1fr) / 226px minmax(0,1fr);width:min(960px,100%);height:min(730px,100%);background:var(--b-paper);color:var(--b-ink);font:500 var(--b-size)/1.45 var(--b-type);border-radius:var(--b-round);box-shadow:var(--b-shade);overflow:hidden;animation:b-opens var(--b-comes)}
.hb button{font:inherit;color:inherit;border:0;cursor:pointer}
.hb header{grid-column:1/-1;display:flex;align-items:center;gap:12px;height:40px;padding-left:14px;background:var(--b-head);color:var(--b-head-ink);box-shadow:0 1px 0 var(--b-rule);z-index:1}
.hb h1{margin:0;font:700 var(--b-title)/1.2 var(--b-type)}
.hb header i{flex:1;height:10px;background:var(--b-hold)}
.hb header button{display:grid;place-items:center;width:40px;height:40px;padding:0;background:none}.hb header button:hover{background:var(--b-head-over)}.hb header svg{width:14px;height:14px}
.hb nav{display:flex;flex-direction:column;min-height:0;background:var(--b-sunk);box-shadow:inset -1px 0 0 var(--b-rule)}
.hb input{flex:none;box-sizing:border-box;height:32px;margin:10px 10px 8px;padding:0 10px;font:inherit;color:var(--b-ink);background:var(--b-paper);border:1px solid var(--b-edge);border-radius:var(--b-round-key);outline:0}
.hb input::placeholder{color:var(--b-dim);opacity:1}.hb input::-webkit-search-cancel-button{cursor:pointer}
.hb .list{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;padding-bottom:4px}
.hb .list h3{margin:9px 14px 2px;font:700 var(--b-small)/1.3 var(--b-type);color:var(--b-dim)}.hb .list h3:first-child{margin-top:0}
.hb .list button{display:block;width:100%;box-sizing:border-box;padding:2px 10px 3px 22px;background:none;font-weight:600;line-height:1.3;text-align:left}
.hb .list button:hover{background:var(--b-paper)}
.hb .list button.on{background:var(--b-on);color:var(--b-on-ink)}
.hb .list p{margin:4px 14px;color:var(--b-dim)}
.hb :is(button,input,a):focus-visible{outline:2px solid var(--b-good);outline-offset:-2px}
.hb .text{overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;padding:18px 26px 28px;outline:0;user-select:text;-webkit-user-select:text}
.hb h2{margin:0 0 10px;font:700 24px/1.2 var(--b-type)}
.hb .text :is(p,ul){max-width:620px;margin:0 0 12px}.hb ul{padding-left:18px}.hb li{margin-bottom:6px}
.hb a{color:inherit;font-weight:600;text-decoration:underline;text-decoration-thickness:1.5px;text-decoration-color:var(--b-out);text-underline-offset:3px}.hb a:hover{background:var(--b-sunk)}
.hb .t{overflow:auto hidden;scrollbar-width:thin;margin:0 0 14px}
.hb table{border-collapse:collapse;font-variant-numeric:tabular-nums;line-height:1.3}
.hb :is(th,td){padding:5px 20px 5px 0;text-align:left;vertical-align:middle;border-bottom:1px solid var(--b-rule)}.hb :is(th,td):last-child{padding-right:4px}
.hb th{vertical-align:bottom;font-weight:600;font-size:var(--b-small);color:var(--b-dim)}.hb td:first-child{font-weight:600}
.hb .n{text-align:right}
.hb td i{display:inline-flex;gap:2px;margin-right:8px;vertical-align:-7px}.hb td i :is(svg,img){width:28px;height:24px;display:block}.hb .drawn td{padding-top:3px;padding-bottom:3px}
.hb .st{color:color-mix(in srgb,var(--b-restless) 78%,var(--b-ink));letter-spacing:1px}
.hb mark{background:var(--b-face);color:var(--b-ink)}
@container page (max-width:820px){.hb{grid-template-columns:186px minmax(0,1fr)}.hb .text{padding:14px 16px 20px}.hb :is(th,td){padding-right:12px}.hb h2{font-size:20px}}
@container page (max-width:560px){.hb{grid-template:auto minmax(0,2fr) minmax(0,5fr) / 100%}}
@media (prefers-reduced-motion:reduce){.hb{animation:none}}
`

/** Where he left it: it opens there again. */
let last: string = HANDBOOK[0].articles[0].id
let open: ((at: string) => void) | null = null

/** `at`: the article to open; none, where he left it. `further`: what this game has to add. */
export async function openHandbook({ at, further }: { readonly at?: ArticleId | undefined; readonly further?: Promise<readonly Stage[]> | null | undefined } = {}): Promise<void> {
  if (open) return at && open(at)
  // What did not arrive is left out: the rest can be read all the same.
  const stages = further ? await further.catch(() => []) : [], parts = bound(HANDBOOK, stages), all: readonly Article[] = parts.flatMap((p) => p.articles)
  const picture = (name: string): string | null => (Object.hasOwn(FB_SPECIES, name) ? animalHead(name as SpeciesId) : stages.find((s) => s.pictures?.[name])?.pictures![name] ?? null)
  // Pressed twice while that was on its way.
  if (open) return
  const goOn = stop(), layer = Object.assign(document.createElement('div'), { className: 'overlay' }), back = Object.assign(document.createElement('div'), { className: 'hb-back' }), page = Object.assign(document.createElement('section'), { className: 'hb' })
  layer.style.zIndex = '60'
  page.setAttribute('role', 'dialog')
  page.setAttribute('aria-label', W.title)
  page.innerHTML = `<header><h1>${W.title}</h1><i></i><button data-shut aria-label="${W.shut}">${look().art.shut}</button></header><nav><input type="search" placeholder="${W.search}" aria-label="${W.search}" spellcheck="false" autocomplete="off"><div class="list"></div></nav><div class="text" tabindex="-1"></div>`
  back.append(page)
  layer.append(Object.assign(document.createElement('style'), { textContent: CSS }), back)
  document.body.append(layer)
  const input = page.querySelector('input')!, list = page.querySelector<HTMLElement>('.list')!, text = page.querySelector<HTMLElement>('.text')!
  let now = all.find((a) => a.id === (at ?? last)) ?? all[0]!
  /** The articles that are listed, in their order. */
  let listed: readonly Article[] = all

  const drawList = (): void => {
    const asks = wordsOf(input.value).length > 0, row = (a: Article): string => `<button data-article="${a.id}" class="${a === now ? 'on' : ''}"${a === now ? ' aria-current="true"' : ''}>${esc(a.title)}</button>`
    list.innerHTML = asks ? listed.map(row).join('') || `<p role="status">${W.none}</p>` : parts.map((p) => `<h3>${esc(p.title)}</h3>${p.articles.map(row).join('')}`).join('')
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
  }
  /** What was asked for is marked where it stands. */
  const mark = (): void => {
    const words = wordsOf(input.value)
    if (!words.length) return
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), nodes: Text[] = [], word = begins(words)
    while (walk.nextNode()) nodes.push(walk.currentNode as Text)
    for (const node of nodes) {
      const hits = [...node.data.matchAll(word)]
      if (!hits.length) continue
      const out = document.createDocumentFragment()
      let from = 0
      for (const m of hits) { out.append(node.data.slice(from, m.index), Object.assign(document.createElement('mark'), { textContent: m[0] })); from = m.index + m[0].length }
      out.append(node.data.slice(from))
      node.replaceWith(out)
    }
    text.querySelector('mark')?.scrollIntoView({ block: 'nearest' })
  }
  const show = (a: Article): void => {
    now = a
    last = a.id
    text.innerHTML = articleHtml(a, picture)
    text.scrollTop = 0
    drawList()
    mark()
  }
  const goTo = (id: string): void => {
    const a = all.find((x) => x.id === id)
    if (!a) return
    // What it was found by is not asked of where a link in it leads.
    if (!listed.includes(a)) { input.value = ''; listed = all }
    show(a)
  }
  const step = (by: 1 | -1): void => { const a = listed[Math.max(0, Math.min(listed.length - 1, listed.indexOf(now) + by))]; if (a) show(a) }
  const close = (): void => {
    keysPlain(false)
    window.removeEventListener('keydown', onKey, { capture: true })
    layer.remove()
    open = null
    goOn()
  }
  const onKey = (e: KeyboardEvent): void => {
    // Nothing behind the page hears a key meant for it.
    e.stopImmediatePropagation()
    if (e.key === 'Escape') { e.preventDefault(); return close() }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !text.contains(document.activeElement)) { e.preventDefault(); return step(e.key === 'ArrowDown' ? 1 : -1) }
    // Whoever begins to write searches.
    if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== input) input.focus()
  }
  input.addEventListener('input', () => {
    listed = found(all, input.value)
    // Nothing was found: what is open stays open.
    show(listed.includes(now) && wordsOf(input.value).length === 0 ? now : listed[0] ?? now)
  })
  back.addEventListener('click', (e) => {
    const t = e.target as Element, to = t.closest<HTMLElement>('[data-article]')
    if (to) { e.preventDefault(); goTo(to.dataset.article!) } else if (t === back) shutsBeside(e, close); else if (t.closest('[data-shut]')) close()
  })
  window.addEventListener('keydown', onKey, { capture: true })
  keysPlain(true)
  open = goTo
  show(now)
  ;(at ? text : input).focus({ preventScroll: true })
}
