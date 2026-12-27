/**
 * The move's last card (R148, R247): the zoo as the player left it, behind the card and as a photograph on it; what it carried, what the
 * island council adds, and what the island starts with. Its click hands the page on to the island. The year before it is played on the zoo's
 * own clock (src/game/running).
 */
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { movePicture } from '../../assets/looks/brochure/ui/move.ts'
import { CRATE_INKS } from '../../assets/looks/brochure/crate-look.ts'
import { CRATE_WOODS } from '../../core/data/theMove.ts'
import { landingOf, type MoveState } from '../../core/frontback/move.ts'
import { esc } from '../builder/panels.ts'
import { standsAt, tallest } from '../builder/steadyCards.ts'
import { createMoveSound } from '../sound/moveSound.ts'
import { packingOf } from '../../core/frontback/packing.ts'
import { MOVE_WORDS as T } from './moveWords.ts'
import { saidInOrder } from './said.ts'

export interface MoveStart {
  /** The zoo's year, moved. */
  readonly at: MoveState
  readonly headless: boolean
  /** The zoo as the player left it, everything he laid in it: what he saw last, behind the card, and the whole of it, on the card. Null headless. */
  readonly photo: { readonly seen: string; readonly whole: string } | null
  /** How long it was open, who came in all, and the most in a day. */
  readonly days: { readonly open: number; readonly guests: number; readonly best: number }
  /** The nights by lamplight he put on, and who came; '' where there was none. */
  readonly evenings: string
  /** Whose the money is that comes to his, and what it is for (core/view/councilView.ts). */
  readonly council: string
  /** The card's click: it is off the page, and the island is the caller's to open. */
  readonly onIsland: () => void
  /** He turns round, by the button or Escape: it is off the page, and the zoo goes on. Null where he may not any more. */
  readonly onBack: (() => void) | null
}

const CSS = `
.mv{position:fixed;inset:0;color:#123849;font:15px/1.4 system-ui,sans-serif;overflow:auto;z-index:10}
.mv button{font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;cursor:pointer;box-shadow:2px 3px 0 #03263355;display:inline-flex;align-items:center;gap:8px}
.mv button:hover{background:#ffe08a}
.mv .card{position:fixed;left:min(max(50%,622px),calc(100% - 246px));top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:14px 16px;box-shadow:4px 6px 0 #03263366;display:flex;flex-direction:column;gap:10px}
/* Round twenty-three: at 960x540 the last card's sum and button ran past the card's foot; the picture gives way. */
.mv .card .print svg{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100cqh - 300px);margin:0 auto;border-radius:8px}
.mv .card p{margin:0;font-size:16px}
.mv .card p.things{font-size:14px;line-height:1.3;color:#45616a}
.mv .card .go{margin-left:auto}
.mv .card:not(.pair) .foot{margin-top:auto!important}
.mv .card .foot{align-self:stretch;display:flex;align-items:center;gap:10px;position:sticky;bottom:-14px;z-index:1;margin:0 -16px -14px;padding:6px 16px 14px;background:#fff8e0}
.mv button.back{background:none;border-color:transparent;box-shadow:none;font-weight:600;font-size:14px;color:#45616a;text-decoration:underline;padding:7px 4px}
.mv button.back:hover{background:none;color:#123849}
.mv .card .photo{align-self:center;padding:9px 9px 26px;background:#fffdf4;border-radius:3px;box-shadow:0 1px 0 #03263322,2px 5px 12px #03263355;transform:rotate(-1.6deg);animation:mv-photo .6s cubic-bezier(.2,1.1,.4,1) both}
.mv .card .photo img{display:block;width:100%;max-width:min(400px,calc((100cqh - 400px)*1.6));aspect-ratio:1.6;object-fit:cover}
.mv .told{display:flex;flex-direction:column;gap:10px;min-width:0}
/* Where there is room beside it the photograph is as large as what is said: under it, on a small screen, it was the size of a stamp (filmed 2026-12-26). */
@media (min-width:1000px){
.mv .card.pair{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:22px;align-items:center;left:50%;width:min(1040px,calc(100% - 56px));padding:20px 20px 16px 24px}
.mv .card.pair .photo{padding:12px 12px 34px}
.mv .card.pair .photo img{max-width:none}
.mv .card.pair .foot{margin:0;padding:8px 0 0;bottom:0}
}
/* It is seen from the first moment: it faded in, and the card stood with an empty space (day-1, 1367). */
@keyframes mv-photo{from{transform:translateY(-26px) rotate(-7deg)}to{transform:rotate(-1.6deg)}}
/* Round twenty-three: the last card's sum, a row at a time, the rule and its answer last. */
.mv .who{display:flex;flex-wrap:wrap;gap:5px 6px;margin:2px 0 6px}
.mv .who span{display:inline-flex;align-items:center;gap:4px;padding:2px 9px 2px 5px;border:2px solid #123849;border-radius:6px;background:#ffe2ad;font:700 13px system-ui,sans-serif;text-transform:uppercase}
.mv .who svg{width:26px;height:21px;flex:none}
.mv .sum{border-collapse:collapse;font-size:16px;line-height:1.25}
.mv .sum td{padding:3px 0;vertical-align:baseline}
.mv .sum td:first-child{font:800 19px Arial,sans-serif;text-align:right;white-space:nowrap;padding-right:12px;font-variant-numeric:tabular-nums}
.mv .sum tr{animation:mv-row .35s ease-out both}
.mv .sum tr:nth-child(2){animation-delay:.7s}
.mv .sum tr.is{animation-delay:1.4s}
.mv .sum tr.is td{border-top:2px solid #123849;padding-top:5px}
.mv .sum tr.is td:first-child{color:#0b6b3a;font-size:22px}
@keyframes mv-row{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
`

/** Milliseconds the last card waits for its photograph at the most. */
const PHOTO_WAITS = 1500
/** Pixels high it is at the least; then the card scrolls, and its foot stands on ground of its own. */
const PHOTO_LEAST = 96

export function openMove(root: HTMLElement,
 { at, headless, photo, days, evenings, council, onIsland, onBack }: MoveStart): void {
  const moved = at.moved
  if (!moved) throw new Error('the last card is of a zoo that has moved')
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const el = document.createElement('div')
  el.className = 'sized mv'
  if (photo) el.style.background = `url(${photo.seen}) center/cover no-repeat`
  const { councilM, startM } = landingOf(moved.cashM, moved.councilM)
  const row = (sum: string, is: string, of = ''): string => `<tr${of}><td>${esc(sum)}</td><td>${esc(is)}</td></tr>`
  const packing = packingOf(at.park), things = T.endThings(packing.animals.filter((a) => a.look).length, packing.animals.reduce((n, a) => n + a.casts.length, 0) + packing.kept.filter((d) => d.kind === 'statue').length, packing.garden.length > 0, packing.gondola, packing.drawings, packing.shipped)
  const back = onBack ? `<button class="back" data-back="1">${esc(T.back)}</button>` : ''
  // What was said while everything lay in crates is read first (R329): his script, whole and in its order.
  const news = saidInOrder(moved.heard).map((s, i) => {
    const { text, print, head, beside } = 'card' in s ? s.card : { ...s.chat, head: null, beside: undefined }
    return `<div class="card" role="dialog">${i === 0 ? `<p>${esc(T.waited(moved.waited))}</p>` : ''}${print && print !== 'confirmed' ? `<div class="print">${movePicture(print, moved.month)}</div>` : ''}<p>${head ? `<b>${esc(head)}</b> ` : ''}${esc(text)}</p>${beside ? `<p>${esc(beside)}</p>` : ''}<div class="foot">${back}<button class="go">${esc(T.goOn)}</button></div></div>`
  })
  const last = `<div class="card ${photo ? 'pair' : ''}" role="dialog">${photo ? `<div class="photo"><img src="${photo.whole}" alt=""></div>` : `<div class="print">${movePicture('lease', moved.month)}</div>`}
    <div class="told">${moved.forced ? `<p>${esc(T.endForced)}</p>` : ''}<p>${esc(T.endDays(days.open, days.guests, days.best))}</p>${evenings ? `<p>${esc(evenings)}</p>` : ''}<p>${esc(T.endGo(packing.animals.length + packing.ahead.length))}</p>
    <div class="who">${[...packing.animals, ...packing.ahead].map((a) => `<span${a.wood ? ` style="border-color:${CRATE_INKS[CRATE_WOODS[a.wood]!].board};background:${CRATE_INKS[CRATE_WOODS[a.wood]!].panel}"` : ''}>${glyph({ tool: 'pen', species: a.species }) ?? ''}${esc(a.name)}</span>`).join('')}</div>${things ? `<p class="things">${esc(things)}</p>` : ''}
    <table class="sum">${row(T.sum.carried(moved.cashM), T.sum.carriedIs)}${row(T.sum.landing(councilM), council)}${row(T.sum.left(startM), T.sum.leftIs, ' class="is"')}</table>
    <div class="foot">${back}<button class="go">${esc(T.toIsland)}</button></div></div></div>`
  root.append(el)
  const sound = createMoveSound(headless, at.park)
  const cards = [...news, last]
  // Its photograph is decoded before the card is there. Nobody waits long for one that does not come.
  const drawn = Promise.race([photo ? Promise.all([photo.whole, photo.seen].map((url) => { const img = new Image(); img.src = url; return img.decode().catch(() => undefined) })) : Promise.resolve(), new Promise((r) => setTimeout(r, PHOTO_WAITS))])
  const first = cards.shift()!
  // The photograph gives way where all that is said does not fit: the buttons lay over the last two lines (day-4, D135).
  let fits: ResizeObserver | null = null
  /** What is read before the last card, which has its own shape: each as tall as the tallest, and their button in one place (D336). */
  let stands = 0
  const shows = (html: string): void => {
    const isNews = news.includes(html)
    if (isNews && !stands) stands = tallest(el, news, '.card')
    el.innerHTML = html
    if (isNews) standsAt(el, '.card', stands)
    const card = el.querySelector<HTMLElement>('.card'), img = card?.querySelector<HTMLElement>('.photo img')
    if (!card || !img) return
    // Each time the card gets a size: as it is written it may have none yet.
    const fit = (): void => {
      // Beside what is said it takes no room from it.
      if (getComputedStyle(card).display === 'grid') { img.style.maxWidth = ''; return }
      const over = card.scrollHeight - card.clientHeight, tall = img.offsetHeight
      if (over > 0 && tall > PHOTO_LEAST) img.style.maxWidth = `${Math.round(Math.max(PHOTO_LEAST, tall - over - 2) * 1.6)}px`
    }
    fits?.disconnect()
    fits = new ResizeObserver(fit)
    fits.observe(card)
    fits.observe(img)
  }
  if (first !== last) shows(first)
  else void drawn.then(() => shows(first))
  el.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    if (!b) return
    if (b.dataset.back) return turnsBack()
    const next = cards.shift()
    if (next !== undefined) { void drawn.then(() => shows(next)); return }
    off()
    onIsland()
  })
  const off = (): void => { fits?.disconnect(); sound?.dispose(); el.remove(); style.remove(); window.removeEventListener('keydown', onKey) }
  const turnsBack = (): void => { if (onBack) { off(); onBack() } }
  const onKey = (e: KeyboardEvent): void => { if (e.code === 'Escape' && !e.repeat) turnsBack() }
  window.addEventListener('keydown', onKey)
}
