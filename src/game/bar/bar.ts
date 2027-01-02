/**
 * The page with one bar at its foot (R442; notes/design/13-the-park-builder.md): six signs to build with, one line of news, the inbox, and what the park has and is;
 * a tray over the sign that was pressed; one window at a time over the reading it is of. Nothing opens by itself. It takes the hud's place (running/hud.ts) and the
 * assistant's (builder/advisor.ts) for the zoo and the island alike, and is given the same as they are. Where things are is style.ts's, how they look look.ts's.
 */
import { createWholeLines } from './wholeLines.ts'
import { MORE_WIDE } from './style.ts'
import { SHOW_NAMES } from '../../core/view/showNamesWords.ts'
import { SHOW_TUNNELS } from '../../core/view/showTunnelsWords.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { CLICK } from '../../core/view/outWords.ts'
import { advisor as faces } from '../../assets/looks/brochure/ui/advisor.ts'
import type { AdvisorLine } from '../../contract/view.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { LETTER, THREAT_NAME } from '../../core/view/fbWords.ts'
import { BILL_NEXT, CLOCK_WORDS, PACK_WORDS, PASS, RUN_STRIP } from '../../core/view/runWords.ts'
import type { Advisor } from '../builder/advisor.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { KEPT } from '../front/next.ts'
import { change, settings } from '../front/settings.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { HANDBOOK_WORDS } from '../front/handbookWords.ts'
import { words } from '../front/words.ts'
import { MOVE_WORDS } from '../move/moveWords.ts'
import { isStopped } from '../front/stopped.ts'
import { SEALS, sealOf, type Hud, type HudHandlers, type HudView } from '../running/hud.ts'
import { SURE, createTwice } from '../running/twice.ts'
import { askMark } from './ask.ts'
import { BRINGS_CSS, bringsHtml } from './brings.ts'
import { WAYS_CSS } from './wayPlates.ts'
import { STARS_CSS } from './stars.ts'
import { CLOSES_IN, PAGES, agreedHtml, goalsHtml, guestsHtml, moneyHtml, pagesHtml, ratingHtml, type BookPage } from './books.ts'
import { createInbox, type Letter, type Lying } from './inbox.ts'
import { SIGNS, look, lookCss, type Heard, type Sign } from './look.ts'
import { count, readsOf, type Reads } from './reads.ts'
import type { BarHandlers, BarPage, News, TrayPage } from './seam.ts'
import { createOwnLine } from './ownLine.ts'
import { ASIDE, BAR_CSS, BAR_HIGH, NARROW, NEWS_ACT, NEWS_WIDE, TRAY_HIGH, newsText } from './style.ts'
import { createHeldBack, createHold } from './window.ts'

const SIGN_NAME: Readonly<Record<Sign, string>> = { land: 'Land', animals: 'Animals', houses: 'Buildings', rides: 'Rides', garden: 'Garden', evenings: 'Evenings' }
type Book = 'inbox' | BookPage | 'menu'
const BOOK_NAME: Readonly<Record<Book, string>> = { inbox: 'Inbox', money: 'Money', guests: 'Guests', goals: 'Goals', menu: 'Menu' }
const LEAVES: ReadonlySet<string> = new Set(PAGES.map(([id]) => id))
/** The one letter whose answers are the hud's own (HudHandlers). */
const CLOSING = 'closing'
/** A thing in a list: by what it goes, and how far it stands under the list's upper edge. */
export interface Mark { readonly b: string; readonly down: number }
/** Where he has scrolled a list to: by what stands in view there, for what lies over it comes and goes. `his`: he has scrolled it, and not back to its top. */
interface Place { readonly top: number; readonly seen: readonly Mark[]; readonly his: boolean }
/** So far a list has to go on for the first thing he saw that is there still to stand where it stood. By its pixels alone the inbox left what he read with every letter that came or went, and stood at its top after an alarm (11 times in 22 changes on five islands, 2026-12-31). */
export const goesOn = (seen: readonly Mark[], now: readonly Mark[]): number => { for (const { b, down } of seen) { const is = now.find((m) => m.b === b); if (is) return is.down - down } return 0 }
const marksIn = (page: HTMLElement): readonly (Mark & { readonly high: number })[] => { const at = page.getBoundingClientRect(), k = at.height / page.offsetHeight || 1; return [...page.querySelectorAll<HTMLElement>('[data-b]')].filter((e) => e.offsetHeight > 0).map((e) => ({ b: e.dataset.b!, down: (e.getBoundingClientRect().top - at.top) / k, high: e.offsetHeight })) }
/** Where a list was put last, and whether that was his own doing once: one that had grown so short that all of it was seen stands at its top, and is there for no wish of his. It had stayed at its top as the letters came back (2027-01-02). */
const putTo = new WeakMap<HTMLElement, { readonly top: number; readonly his: boolean }>()
export const placeOf = (page: HTMLElement): Place => { const was = putTo.get(page), top = page.scrollTop; return { top, seen: marksIn(page).filter((m) => m.down + m.high > 0 && m.down < page.clientHeight), his: was?.top === top ? was.his : top > 0 } }
/** The same again. At its top, where he has left it there, it stays, and new ones are seen. */
export const putAt = (page: HTMLElement, { top, seen, his }: Place): void => { page.scrollTop = top; if (his) page.scrollTop += goesOn(seen, marksIn(page)); putTo.set(page, { top: page.scrollTop, his }) }
/** Seconds a line of news stands at the least. */
const STANDS = 8

const el = (cls: string, tag = 'div'): HTMLElement => Object.assign(document.createElement(tag), { className: cls })
const ic = (art: string): string => `<span class="ic">${art}</span>`
const way = (w: Reads['moneyWay']): string => (w ? `<span class="way ${w}">${look().art[w]}</span>` : '')

/** A line cut into pages of so many letters at the most: between its sentences, or between its words where one is longer. */
export function pagesOf(says: string, most = 100): readonly string[] {
  const out: string[] = []
  for (const s of says.match(/[^.!?]+[.!?]+[’”"]*\s*|[^.!?]+$/g) ?? [says]) {
    const last = out.at(-1)
    if (last !== undefined && last.length + s.trimEnd().length <= most) { out[out.length - 1] = last + s; continue }
    let rest = s
    // One that is too long in parts of about one length, after a comma where there is one: no last word is left to a page of its own.
    while (rest.trimEnd().length > most) {
      const even = Math.ceil(rest.length / Math.ceil(rest.trimEnd().length / most)), comma = rest.lastIndexOf(', ', most - 1) + 1, cut = comma > even * 0.6 ? comma : rest.lastIndexOf(' ', Math.min(most, even + 5))
      if (cut < 1) break
      out.push(rest.slice(0, cut))
      rest = rest.slice(cut + 1)
    }
    out.push(rest)
  }
  return out.map((p) => p.trim()).filter(Boolean)
}
/** How many lines a text takes in so much room, a word at a time, as the page breaks it. */
export function linesOf(text: string, room: number, wide: (text: string) => number): number {
  let lines = 1, line = ''
  for (const word of text.split(' ')) { const longer = line === '' ? word : `${line} ${word}`; if (line !== '' && wide(longer) > room) { lines++; line = word } else line = longer }
  return lines
}
/**
 * A line of news in pages of two rows each, and only as many as it needs. It was cut by a guessed width of a letter: "The land next door is for sale: click its sign." took two pages in look B, where it stands on
 * one, and whoever looked up late read "sale: click its sign." (the coordinator, 2026-12-28). A page that begins or ends inside a sentence says so.
 */
export function newsPages(says: string, room: number, wide: (text: string) => number): readonly string[] {
  const inside = (p: readonly string[]): readonly string[] => p.map((t, i) => `${i > 0 && !/[.!?][’”"]*$/.test(p[i - 1]!) ? '… ' : ''}${t}${i < p.length - 1 && !/[.!?][’”"]*$/.test(t) ? ' …' : ''}`)
  for (let most = says.length; most > 20; most -= 2) { const pages = inside(pagesOf(says, most)); if (pages.every((p) => linesOf(p, room, wide) <= 2)) return pages }
  return inside(pagesOf(says, 20))
}
const readFor = (text: string): number => Math.max(3.5, text.length / FB_VIEW.readCharsPerSecond)

function createPage(overlay: HTMLElement): BarPage {
  const { body } = document
  body.classList.add('with-bar')
  const style = document.createElement('style')
  const { art, signs: signArt, sounds } = look()
  // The places first: a look may have its own mind about a key's edge.
  style.textContent = BAR_CSS + BRINGS_CSS + WAYS_CSS + STARS_CSS + lookCss()
  const root = el('b'), bar = el('b-bar'), tray = el('b-tray'), pages = el('b-pages'), win = el('b-win'), tip = el('b-tip'), alarm = el('b-alarm')
  for (const e of [tray, pages, win, tip, alarm]) e.hidden = true
  bar.setAttribute('role', 'toolbar')
  win.setAttribute('role', 'dialog')
  root.append(alarm, tray, pages, bar, win, tip)
  /** Where a tray has more than it shows, a key at that end: it goes on by what one sees of it. */
  const more = ([-1, 1] as const).map((way_) => { const b = el(`b-more b-key${way_ < 0 ? ' back' : ''}`, 'button') as HTMLButtonElement; b.type = 'button'; b.dataset.b = `more:${way_}`; b.setAttribute('aria-label', way_ < 0 ? 'Back' : 'More'); b.innerHTML = ic(art.speeds[0]); b.hidden = true; root.append(b); return b })
  const listNow = (): HTMLElement | null => (tray.hidden ? [...overlay.querySelectorAll<HTMLElement>('.fb-pal,.ar .tools')].find((l) => l.offsetWidth > 0) ?? null : tray)
  // First of all that is on the page: the Tab key comes to the bar before the boards over the ground.
  overlay.prepend(style, root)

  const key = (cls: string, what: string, name: string): HTMLButtonElement => { const b = el(`b-key ${cls}`, 'button') as HTMLButtonElement; b.type = 'button'; b.dataset.b = what; b.setAttribute('aria-label', name); b.dataset.tip = name; bar.append(b); return b }
  const signs = new Map(SIGNS.map((s) => { const b = key('b-sign', `sign:${s}`, SIGN_NAME[s]); b.dataset.sign = s; b.innerHTML = `<i>${signArt[s]}</i>`; return [s, b] }))
  /** The sign to walk: made with the first day on which he may, and never spoken of before (R444). */
  let walks: HTMLButtonElement | null = null
  /** "Show tunnels": there with the first tunnel, beside what else changes the view. */
  let tunnels: HTMLButtonElement | null = null
  /** "Show names": of the zones, from over the whole island. */
  let names: HTMLButtonElement | null = null
  const hours = el('b-pages b-hours')
  hours.hidden = true
  root.append(hours)
  const news = el('b-news')
  /** The owner's own lines (core/data/advisor.ts OWNER_LINES), said whole over the bar and not in its news, where the first of them stood as half a sentence (the coordinator, 2026-12-28). */
  const told = el('b-owner')
  told.hidden = true
  root.append(told)
  news.setAttribute('role', 'status')
  bar.append(news, el('gap'))
  const post = key('post', 'book:inbox', BOOK_NAME.inbox), goals = key('b-goals', 'book:goals', BOOK_NAME.goals), purse = key('b-purse', 'book:money', BOOK_NAME.money), guests = key('b-guests', 'book:guests', BOOK_NAME.guests), rating = key('b-rating', 'book:guests', 'Park rating'), shield = key('b-shield', 'do:threat', THREAT_NAME)
  const date = el('b-date')
  bar.append(date)
  const clock = [CLOCK_WORDS.pause, ...CLOCK_WORDS.speeds].map((name, i) => { const b = key('b-time', `clock:${i}`, name); b.innerHTML = ic(i ? art.speeds[i - 1]! : art.pause); return b })
  const fastest = clock.at(-1)!
  const menu = key('menu', 'book:menu', BOOK_NAME.menu)
  menu.innerHTML = ic(art.menu)
  goals.innerHTML = ic(art.goals)

  const written = new WeakMap<HTMLElement, string>()
  const set = (e: HTMLElement, html: string): boolean => {
    if (written.get(e) === html || isPressed(e)) return false
    written.set(e, html)
    e.innerHTML = html
    return true
  }
  /** Keeps what has the keyboard where it is, and what he looks at in its list, when what they stand in is written anew. */
  const rewrite = (e: HTMLElement, html: string): void => {
    if (written.get(e) === html) return
    const on = document.activeElement instanceof HTMLElement && e.contains(document.activeElement) ? document.activeElement.dataset.b : undefined, page = e.querySelector<HTMLElement>('.in'), at = page && placeOf(page)
    if (!set(e, html)) return
    const into = e.querySelector<HTMLElement>('.in')
    if (into && at) putAt(into, at)
    if (on) e.querySelector<HTMLElement>(`[data-b="${CSS.escape(on)}"]`)?.focus({ preventScroll: true })
  }

  // ---------------------------------------------------------------- news

  let time = 0
  /** Of the island's voice, of what the assistant answers, of the one thing to do next: the first there is. */
  let voice: News | null = null, answer: { readonly text: string; readonly from: number; readonly till: number } | null = null, next: { readonly news: News; readonly since: number } | null = null
  /** The alarm as the news says it, and for whom it was sounded. */
  let learns = true, alarmed: string | null = null, alarmedFor = ''
  const own = createOwnLine(), ownSeen = (): boolean => alarmed === null && !isStopped()
  /** Where it leads is asked for by whoever goes there: worked out with the words, it asked the page for its shelves, and those ask for the words (`reads`), without end while a zoo opened. */
  const answered = (text: string): News => ({ text, face: faces.neutral, get go() { return host?.names?.(text) ?? undefined } })
  const newsNow = (): News | null => ((view?.walk?.where ? { text: view.walk.where } : null) ?? voice ?? (answer && time >= answer.from && time < answer.till ? answered(answer.text) : null) ?? (view?.came ? { text: `${view.came.m} ${view.came.for}` } : null) ?? (next && next.news.text !== '' && (learns || time < next.since + Math.max(STANDS, next.news.text.length / FB_VIEW.readCharsPerSecond)) ? next.news : null) ?? view?.waits ?? null)
  /** The line that is up, and since when: a long one is read a page at a time. */
  let paged = { of: '', since: 0 }
  const pen = document.createElement('canvas').getContext('2d')
  let cut: { readonly by: string; readonly parts: readonly string[] } = { by: '', parts: [] }, measured = { of: '', at: -1 }, arrowed = { of: '', says: '' }
  /** `says` in pages, as wide as its type draws it here; worked out anew when the room or the type is another. */
  const pagesHere = (says: string, face: boolean, act: boolean): readonly string[] => {
    // How much room there is is asked of the browser when something else is said, and else four times a second.
    const of = `${says}|${face}|${act}|${innerWidth}`
    if (measured.of === of && time - measured.at < 0.25 && time >= measured.at) return cut.parts
    measured = { of, at: time }
    const room = newsText(overlay.offsetWidth <= NARROW ? Math.min(NEWS_WIDE, overlay.offsetWidth) : news.clientWidth, face) - (act ? NEWS_ACT : 0), s = getComputedStyle(news.querySelector('p') ?? news), font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, by = [says, room, font, document.fonts.status].join('|')
    if (cut.by !== by) { if (pen) pen.font = font; cut = { by, parts: says === '' ? [] : newsPages(says, room, (t) => pen?.measureText(t).width ?? t.length * 7.4) } }
    return cut.parts
  }
  /** Pixels from the foot at which he speaks: over the bar, and over a tray that is open: his words lay on the animals he was choosing from (2026-12-29). */
  const overTray = (): number => BAR_HIGH + 10 + ([...overlay.querySelectorAll<HTMLElement>('.b-tray,.fb-pal,.ar .tools')].some((e) => !e.hidden && e.offsetWidth > told.offsetLeft) ? TRAY_HIGH : 0)
  const drawNews = (): void => {
    // While there is one of the owner's to come nobody else speaks, though the game's name lies over it yet.
    const his = own.text(), n = his === null ? newsNow() : null
    told.hidden = his === null || !ownSeen()
    if (!told.hidden) { set(told, `<span class="face">${faces.neutral}</span><p>${esc(his!)}</p>`); told.style.left = `${Math.max(8, news.offsetLeft)}px`; told.style.bottom = `${overTray()}px` }
    news.classList.toggle('alarm', alarmed !== null)
    news.classList.toggle('warns', alarmed !== null && !view?.alarm?.out)
    // Two rows of it, by the room there is: in the bar what the readings leave, in a narrow page the news lies on the bar and has its own.
    // With a button beside it whose words they are is left to the pointer: both did not find room.
    const act = alarmed ? undefined : n?.act, face = alarmed || act ? undefined : n?.face, inPages = (text: string): readonly string[] => pagesHere(text, face !== undefined, act !== undefined), plain = alarmed ?? n?.text ?? ''
    // Whatever leads somewhere has the arrow that "3 eggs: choose one" had alone (b 21 of the fourth jobs, 2026-12-30), where there is room for it: found out once a line, for it is measured.
    const goes = !alarmed && n?.go !== undefined && !plain.endsWith('▸'), of = `${plain}|${goes}|${innerWidth}`
    if (arrowed.of !== of) arrowed = { of, says: goes && inPages(`${plain} ▸`).length === inPages(plain).length ? `${plain} ▸` : plain }
    const { says } = arrowed, parts = inPages(says), who = n?.who && !alarmed && !act && parts.length === 1 && says.length + n.who.length < 60 ? n.who : null
    if (paged.of !== says) paged = { of: says, since: time }
    // Once through, a page at a time, and back to its beginning, where it rests; the whole of it is on the pointer.
    let at = 0
    for (let t = time - paged.since; at < parts.length && t > readFor(parts[at]!); at++) t -= readFor(parts[at]!)
    const shown = parts[at] ?? (parts.length > 1 ? `${parts[0]!.replace(/ …$/, '')} …` : says)
    news.dataset.tip = !alarmed && (parts.length > 1 || (n?.who && !who)) ? `${n?.who ? `${n.who}: ` : ''}${says}` : ''
    set(news, says === '' ? '' : `<button data-b="news" class="${alarmed ? (view?.threatOpen && !view.alarm?.out ? '' : 'goes') : n?.go ? 'goes' : ''}">${face === undefined ? '' : `<span class="face">${face}</span>`}<p>${who ? `<b>${esc(who)}:</b> ` : ''}${esc(shown)}</p></button>${act ? `<button class="b-act b-key" data-b="news-act" ${act.no ?? ''}>${esc(act.says)}</button>` : ''}`)
  }

  // ---------------------------------------------------------------- the tray and the window

  let on: HudHandlers | null = null, host: BarHandlers | null = null, view: HudView | null = null
  let sign: Sign | null = null, page = '', book: Book | null = null, carded = false
  const held = createHeldBack()
  /** The tray was opened, or turned to another page, and its list has not been drawn since: each time it opens at its beginning. It had stood where it was left, and a press meant for "Remove" took a statue (2026-12-29). */
  let atStart = false
  /** The month pressed in a book, and the reading its window stands over: a leaf turned leaves it where it is. */
  let month: number | null = null, over: Book = 'money'
  let box = createInbox()
  const twice = createTwice()
  const play = (what: Heard): void => host?.sound(sounds[what].sound, sounds[what].volume)
  const openSign = (s: Sign | null, at?: string): void => {
    if (s === null) { if (sign) host?.shuts?.(); sign = null; return }
    const all = host?.pages(s) ?? []
    if (!all.length) return
    const was = sign && page
    sign = s
    page = all.find((p) => p.id === at)?.id ?? all[0]!.id
    if (was !== page) atStart = true
    host?.opens(s, page)
  }
  const openBook = (b: Book | null): void => {
    if (book === 'inbox' && b !== 'inbox') box.looks(false)
    if (b) { host?.clears(); openSign(null) }
    book = b
    backTo = null
    awaits = null
    month = null
    if (b) over = b
    taken = false
    win.style.top = win.style.bottom = ''
    hold.letGo()
    heldAt = null
    twice.letGo()
    if (b === 'inbox') box.looks(true)
  }
  /** Of a reason that is about several the first, which is the worst, is gone to, and at each press after that the next; and from the first again in another month, and as soon as the list is another. It had gone on from a press of five months before, and led to the least crowded of three (2027-01-02). */
  const been = new Map<string, { readonly of: string; readonly to: string }>()
  const nextOf = (key: string, all: readonly string[]): string => { const of = `${view!.day}|${all.join()}`, had = been.get(key), to = all[had?.of === of ? (all.indexOf(had.to) + 1) % all.length : 0]!; been.set(key, { of, to }); return to }
  /** To it. What spares the walk to one that is too far is another thing for each of them, and is known where it is gone to. */
  const leads = (key: string, all: readonly string[]): void => { const to = nextOf(key, all); if (key === 'far') on!.gondola(to); else on!.why(to, key) }
  /** The letter that is to lie open as soon as it is there: the one that was pressed was only its cover. */
  let awaits: string | null = null
  /** The window and the tray that stood open as somebody else took the page. */
  let away: { readonly book: Book | null; readonly sign: Sign | null; readonly page: string; readonly month: number | null; readonly at: Place | null } | null = null
  /** Scrolled so far as it comes back. */
  let backTo: Place | null = null
  const opensLetter = (key: string): void => { openBook('inbox'); bringsUp = time + 0.4; if (box.list().some((l) => l.key === key && !l.open)) box.press(key) }
  const listOf = (p: TrayPage): string | null => (p.tiles ? null : p.list ?? p.id)

  const drawTray = (): void => {
    const under = new Map(SIGNS.map((s) => [s, host?.pages(s) ?? []] as const)), open = sign && under.get(sign)!.find((p) => p.id === page)
    if (sign && !open) openSign(null)
    // The game's own list turns by itself where an ask was clicked: the sign goes with it.
    else if (open && !open.tiles && listOf(open) !== host!.at()) for (const [s, of] of under) { const to = of.find((p) => listOf(p) === host!.at()); if (to) { sign = s; page = to.id; break } }
    const all = sign ? under.get(sign)! : [], now = all.find((p) => p.id === page), wants = host?.wants?.() ?? null
    for (const [s, b] of signs) {
      b.classList.toggle('on', s === sign)
      b.classList.toggle('asks', s !== sign && wants !== null && under.get(s)!.some((p) => p.id === wants))
      b.setAttribute('aria-expanded', String(s === sign))
      const shut = !under.get(s)!.length, when = shut ? host?.when?.(s) ?? null : null
      b.setAttribute('aria-disabled', String(shut))
      b.dataset.tip = when ? `${SIGN_NAME[s]}: ${when}` : SIGN_NAME[s]
    }
    const kind = !now ? '' : now.tiles ? 'own' : 'list'
    if ((body.dataset.tray ?? '') !== kind) { if (kind) body.dataset.tray = kind; else delete body.dataset.tray }
    if (body.dataset.sign !== (sign ?? '')) body.dataset.sign = sign ?? ''
    if (body.dataset.page !== page) body.dataset.page = page
    // Its list may be out of sight yet, while the view comes down to where he builds.
    const asks = now?.article ? askMark(now.article) : ''
    pages.hidden = (all.length < 2 && !asks) || (kind === 'list' && overlay.querySelector<HTMLElement>('.fb-pal,.ar .tools')?.hidden !== false)
    if (all.length > 1 || asks) set(pages, (all.length > 1 ? all.map((p) => `<button data-b="page:${p.id}" class="${p.id === page ? 'on' : ''}">${esc(p.name)}</button>`).join('') : '') + asks)
    tray.hidden = !now?.tiles
    if (sign) { tray.dataset.sign = sign; pages.dataset.sign = sign }
    if (now?.tiles) rewrite(tray, now.tiles.map((t) => `<button class="b-key b-tile${twice.asks(`tile:${t.id}`) ? ' on' : ''}" data-b="tile:${esc(t.id)}" ${t.no ? `${t.no} aria-disabled="true"` : ''}><i>${t.icon}</i><b>${esc(t.name)}</b><span${t.low ? ' class="low"' : ''}>${esc(twice.asks(`tile:${t.id}`) && t.sure ? t.sure : t.price)}</span></button>`).join('') + (now.says ? `<p class="b-beside">${esc(now.says)}</p>` : ''))
  }

  const TILES = '.tile,.dp-tile,.b-tile,.brood,.turn,.under>*,.beneath>*,.foot>*,.crated>*', HEADS = '.dp-tiles>i,.gd>i,.rd>i,.tools>.sub'
  /** A heading takes no room of its own: how far its words go. */
  const wordsOf = (e: Element): DOMRect => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() }
  let halves: { of: Element | null; at: string } = { of: null, at: '' }
  const drawMore = (): void => {
    const list = sign ? listNow() : null
    if (list && atStart && list.querySelector(TILES)) { atStart = false; list.scrollTo({ left: 0, behavior: 'instant' }) }
    const past = list ? list.scrollLeft : 0, ahead = list ? list.scrollWidth - list.clientWidth - past : 0
    more[0]!.hidden = past < 4
    // Not through a window that stands over the end of a tray which stays open with what he holds: the Threat window, and an animal's card opened from it.
    const end = ahead < 4 ? null : list!.getBoundingClientRect(), covered = end !== null && [...document.querySelectorAll('.run-threatens,.run-animal')].some((w) => { const r = w.getBoundingClientRect(); return r.width > 0 && r.left < end.right && r.right > end.right - 40 && r.bottom > end.top })
    more[1]!.hidden = end === null || covered
    // A tile of which only a part would be seen, or that lies under an arrow, is not shown till the list has come to it.
    const first = list?.querySelector(TILES) ?? null, is = `${past}|${ahead}|${list?.clientWidth}`
    if (list && (first !== halves.of || is !== halves.at)) {
      halves = { of: first, at: is }
      const { left, right } = list.getBoundingClientRect(), k = words(), from = left + (past < 4 ? -1 : MORE_WIDE * k), to = right - (ahead < 4 ? -1 : MORE_WIDE * k)
      for (const t of list.querySelectorAll<HTMLElement>(TILES)) { const b = t.getBoundingClientRect(); t.classList.toggle('half', b.left < from - 1 || b.right > to + 1) }
      for (const h of list.querySelectorAll<HTMLElement>(HEADS)) { const b = wordsOf(h); h.classList.toggle('half', b.left < from - 1 || b.right > to + 1) }
    }
    if (list && !more[1]!.hidden) { const at = `${list.offsetLeft + list.offsetWidth - more[1]!.offsetWidth}px`; if (more[1]!.style.left !== at) more[1]!.style.left = at }
  }

  /** There is more of it than stands on its row: a press on one that lies open folds that up, and one that leads somewhere and has no more leads there each time (tools/areas/asRead.ts, 2027-01-02). */
  const folds = (l: Lying): boolean => l.whole !== undefined || !!l.text?.length || l.image !== undefined || !!l.answers?.length
  const letterHtml = (l: Lying): string =>
    `<div class="b-letter${l.fresh ? ' new' : ' old'}${l.open ? ' open' : ''}${l.goes ? ' goes' : ''}"><button class="b-key" data-b="letter:${esc(l.key)}" aria-expanded="${l.open}"><span class="pic">${l.picture ?? (l.mark !== undefined && SEALS.has(l.mark) ? sealOf(l.mark) : art.letter)}</span>${l.from ? `<h3>${esc(l.from)}</h3>` : ''}${l.open && l.text?.length ? '' : `<span class="says${l.from ? '' : ' bare'}">${esc(l.says)}</span>`}${l.pays ? `<span class="pays">${esc(l.pays)}</span>` : ''}</button>` +
    `${l.open && (l.whole || l.text?.length || l.image) ? `<div class="whole">${l.whole ?? ''}${l.image ? `<img src="${esc(l.image)}" alt="">` : ''}${(l.text ?? []).map((t) => `<p>${t.head ? `<b>${esc(t.head)}</b> ` : ''}${esc(t.says)}</p>`).join('')}</div>` : ''}${l.open && l.answers?.length ? `<div class="acts">${l.answers.map((a) => { const id = `answer:${a.what}:${l.key}`; return `<button class="b-act b-key${twice.asks(id) ? ' on' : ''}" data-b="${esc(id)}" ${a.sure ? 'data-sure="1"' : ''} ${a.no ?? ''}>${esc(twice.asks(id) && a.sure ? a.sure : a.says)}${a.guests ? bringsHtml(a.guests) : ''}</button>` }).join('')}</div>` : ''}</div>`
  /** How much of it is left: it runs down. In steps of two of a hundred, so that it is not drawn anew each frame. */
  const weightHtml = (r: Reads): string => (r.weight ? `<i class="b-weight" style="width:${Math.round(r.weight.left * 50) * 2}%"></i>` : '')
  const row = (what: string, much: string, cls = ''): string => `<div class="row"><span>${esc(what)}</span><b class="${cls}">${much}</b></div>`
  const bookHtml = (b: Book, v: HudView, r: Reads): string => {
    switch (b) {
      case 'inbox': return `${box.list().filter((l) => !l.agreed).map(letterHtml).join('') || '<p>No letters</p>'}${agreedHtml(box.list())}${host?.books?.().length ? `<div class="acts foot">${host.books().map((k) => `<button class="b-act b-key" data-b="page-of:${k.id}">${esc(k.name)}${k.n ? ` ${k.n}` : ''}</button>`).join('')}</div>` : ''}`
      case 'money': return moneyHtml(v.cashM, v.money, month, (v.bills ?? []).map((x) => row(x.what, esc(BILL_NEXT.m(x.m)), r.low ? 'low' : '')).join(''), v.foot ? `<div class="rows foot">${v.foot}</div>` : '', v.ended ?? null)
      case 'guests': return guestsHtml(v.guests, month, v.ask?.ask ?? null,
        `<div class="figure">${r.guests}${r.goal ? ` <small>goal ${r.goal.of} by the end of ${r.goal.by}</small>` : ''}</div>${r.onLast === null ? '' : `<p class="${r.onLast > 0 ? 'up' : 'low'}">${way(r.guestsWay)} ${count(Math.abs(r.onLast))} vs last month</p>`}${v.ask?.says ? `<p>${esc(v.ask.says)}</p>` : ''}`,
        `${v.told ? `<p class="up">${esc(v.told)}</p>` : ''}${r.weight ? `<p class="low">${esc(r.weight.says)}</p><span class="run weight">${weightHtml(r)}</span>` : v.why.kind === 'hurt' ? `<p class="low">${esc(v.why.text)}</p>` : ''}${r.rating === null ? '' : row('Park rating', `${r.rating}%`) + ratingHtml(v.rated())}${r.comes ? row(r.comes.what, esc(r.comes.has)) : ''}${v.shut ? `<p class="low">${esc(v.shut)}</p>` : ''}`, v.short(), v.pens())
      case 'goals': return goalsHtml(v.letters, r.goal?.share ?? null, v.closing?.monthsLeft ?? null)
      case 'menu': return `<div class="b-list"><button class="b-key" data-b="set:settings">Settings</button><button class="b-key" data-b="handbook">${HANDBOOK_WORDS.title}</button><button class="b-key" data-b="set:sound">Sound<span>${settings().muted ? 'off' : 'on'}</span></button><button class="b-key" data-b="set:ears">Headphones<span>${settings().ears === 'headphones' ? 'on' : 'off'}</span></button></div>`
    }
  }
  /** Until when a letter just opened is brought up from behind the window's foot, its picture come or not: its buttons lay there (48 of the strangers' pictures, 2026-12-29). */
  let bringsUp = 0
  const bringUp = (): void => {
    const page = win.querySelector<HTMLElement>('.in'), l = page?.querySelector<HTMLElement>('.b-letter.open')
    if (!page || !l) return
    const at = l.getBoundingClientRect(), all = page.getBoundingClientRect(), foot = page.querySelector<HTMLElement>(':scope>.foot')?.getBoundingClientRect().height ?? 0
    // No further than its head: a long one is read from its beginning.
    const by = Math.min(at.bottom - (all.bottom - foot), at.top - all.top)
    if (by > 1) page.scrollTop += by / words()
  }
  /** Of the letters that are new those are seen that lie in the window's own view, and not what is below its edge. */
  const seesLetters = (): void => {
    const all = win.querySelector<HTMLElement>('.in')?.getBoundingClientRect(), foot = win.querySelector<HTMLElement>('.in>.foot')?.getBoundingClientRect().height ?? 0
    if (all) box.sees([...win.querySelectorAll<HTMLElement>('.b-letter.new')].filter((l) => { const { top } = l.getBoundingClientRect(); return top >= all.top - 1 && top + 20 <= all.bottom - foot }).map((l) => l.querySelector<HTMLElement>('[data-b]')!.dataset.b!.slice('letter:'.length)))
  }
  const drawBook = (): void => {
    // Nothing hidden can be scrolled, and what is written anew meanwhile stands at its top: where he was is kept till it is seen again.
    if (held.holds() && !win.hidden && backTo === null) backTo = ((page) => page && placeOf(page))(win.querySelector<HTMLElement>('.in'))
    win.hidden = book === null || view === null || held.holds()
    if (!book || !view) return
    rewrite(win, `<header><h2>${esc(BOOK_NAME[book])}</h2><div class="hold"></div>${host && LEAVES.has(book) ? askMark(host.articles[book as BookPage]) : ''}<button class="b-key" data-b="book:" aria-label="Close">${ic(art.shut)}</button></header>${LEAVES.has(book) ? pagesHtml(book as BookPage) : ''}<div class="in">${bookHtml(book, view, readsOf(view))}</div><div class="nib"></div>`)
    if (backTo !== null && !win.hidden) { const page = win.querySelector<HTMLElement>('.in'); if (page) putAt(page, backTo); backTo = null }
    if (time < bringsUp) bringUp()
    if (book === 'inbox' && !win.hidden) seesLetters()
    if (taken) return
    const from = { inbox: post, money: purse, guests, goals, menu }[over].getBoundingClientRect(), k = words(), mid = (from.left + from.width / 2) / k
    const left = `${Math.round(Math.max(8, Math.min(innerWidth / k - win.offsetWidth - 8, mid - win.offsetWidth / 2)))}px`
    if (win.style.left !== left) win.style.left = left
    // The list that was opened from it lies at the left, and where the page has no room for both it is what he wants to read.
    if (ASIDE.wide > 0 && parseFloat(left) < ASIDE.wide + 8) return openBook(null)
    const nib = win.querySelector<HTMLElement>('.nib')!, at = `${Math.round(Math.max(6, Math.min(win.offsetWidth - 24, mid - parseFloat(left) - 9)))}px`
    if (nib.style.left !== at) nib.style.left = at
    // Its head stays under the pointer whatever its leaves have to say; the nib is of the foot, and goes while that hangs over the bar.
    const b = win.getBoundingClientRect(), foot = heldAt === null ? b.bottom : heldFoot, head = hold.at(mouse, b, foot)
    if (head === null) { if (heldAt !== null) { win.style.top = win.style.bottom = ''; nib.hidden = false } heldAt = null; return }
    if (heldAt === null) heldFoot = b.bottom
    heldAt = head
    win.style.top = `${head / k}px`
    win.style.bottom = 'auto'
    nib.hidden = head + b.height < heldFoot - 2
  }

  const hold = createHold(), mouse = { x: -1, y: -1 }
  /** Where its head is kept, and how far down it reached. */
  let heldAt: number | null = null, heldFoot = 0
  const onMouse = (e: PointerEvent): void => { mouse.x = e.clientX; mouse.y = e.clientY }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onMouse, { capture: true })
  /** Its head was taken hold of, and it stands where he has put it until it is shut. */
  let taken = false
  win.addEventListener('pointerdown', (e) => {
    const t = e.target instanceof Element ? e.target : null
    if (!t?.closest('header') || t.closest('button')) return
    const k = words(), at = win.getBoundingClientRect(), dx = e.clientX - at.left, dy = e.clientY - at.top
    const go = (m: PointerEvent): void => {
      taken = true
      win.querySelector<HTMLElement>('.nib')!.hidden = true
      win.style.left = `${Math.max(0, Math.min(innerWidth - at.width, m.clientX - dx)) / k}px`
      win.style.top = `${Math.max(0, Math.min(innerHeight - 60 * k, m.clientY - dy)) / k}px`
      win.style.bottom = 'auto'
    }
    window.addEventListener('pointermove', go)
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', go), { once: true })
  })

  // ---------------------------------------------------------------- what a press does

  /** The handbook, at one article or where he left it. */
  const reads = (at?: ArticleId): void => { play('opens'); void import('../front/handbookPage.ts').then(({ openHandbook }) => openHandbook({ at, further: host?.further?.() })) }
  /** The "?" of any window that is up while the bar is, its own and the game's: nothing under it hears the press. */
  const onAsk = (e: MouseEvent): void => { const b = e.target instanceof Element ? e.target.closest<HTMLElement>('.b-ask') : null; if (b) { e.stopPropagation(); reads(b.dataset.article as ArticleId) } }
  document.addEventListener('click', onAsk, { capture: true })
  const press = (what: string, b: HTMLElement): void => {
    const cut = what.indexOf(':'), kind = cut < 0 ? what : what.slice(0, cut), of = cut < 0 ? '' : what.slice(cut + 1)
    if (!host || !on || !view) return
    if (b.getAttribute('aria-disabled') === 'true') return kind === 'sign' ? play('refuses') : undefined
    switch (kind) {
      case 'sign': { const s = of as Sign, shut = sign === s; openBook(null); if (!shut) host.clears(); openSign(shut ? null : s); play(shut ? 'shuts' : 'opens'); break }
      case 'walk': openBook(null); openSign(null); on.walk?.(); break
      case 'tunnels': on.tunnels?.(); break
      case 'names': on.names?.(); break
      case 'hours': on.hours?.(of); play('press'); break
      case 'page': { const { book: opens } = host.pages(sign!).find((p) => p.id === of) ?? {}; if (opens) host.book?.(opens); else openSign(sign, of); play('press'); break }
      case 'more': { const list = listNow(); list?.scrollBy({ left: Number(of) * Math.max(120, list.clientWidth - 140), behavior: 'smooth' }); play('press'); break }
      case 'tile': {
        const t = host.pages(sign!).find((p) => p.id === page)?.tiles?.find((x) => x.id === of)
        if (t && twice.pressed(what, t.sure !== undefined)) host.tile(sign!, page, of)
        break
      }
      case 'book': { const next = of === '' || of === book ? null : (of as Book); openBook(next); play(next ? 'opens' : 'shuts'); break }
      case 'leaf': book = of as Book; month = null; play('press'); break
      case 'month': month = month === Number(of) ? null : Number(of); play('press'); break
      case 'goal': { const l = view.letters.find((x) => x.key === of); if (l?.goes) { openBook(null); host.leads(of) } else opensLetter(of); play('press'); break }
      case 'letter': { const l = box.list().find((x) => x.key === of); if (l?.opens) { host.answers(of, l.opens.what); awaits = l.opens.then; play('press'); break } box.press(of); bringsUp = time + 0.4; play('press'); if (l?.goes && (!l.open || !folds(l))) { openBook(null); host.leads(of) } break }
      case 'answer': {
        const at = of.indexOf(':'), says = of.slice(0, at), letter = of.slice(at + 1)
        if (!twice.pressed(what, b.dataset.sure !== undefined)) break
        if (letter !== CLOSING) host.answers(letter, says)
        else { openBook(null); says === 'lobby' ? on.lobby() : says === 'move' ? on.move() : on.letter() }
        break
      }
      case 'page-of': openBook(null); host.book?.(of); break
      // The fastest again, while it runs: the month to its end at once, and once more stops it.
      case 'handbook': openBook(null); reads(); break
      case 'clock': if (of === '0') on.pause(); else if (view.passing || (of === '3' && view.speed === 2)) on.pass(); else on.speed(Number(of) - 1); break
      // Whatever a line leads to stands before him, and not behind the inbox (2026-12-31: "Ruby is hungry: build a keeper yard nearby.", pressed with that open, and nothing to be seen).
      case 'news': if (alarmed) { openBook(null); if (!view.threatOpen) on.threat() } else { const go = newsNow()?.go; if (go) { openBook(null); go() } } break
      case 'news-act': newsNow()?.act?.does(); break
      // The window first: what this opens is a card of the game's, and one would shut the other.
      case 'do': openBook(null); on.threat(); break
      // What a reason or a pen of the guests' window leads to; the tray after it, for going to a zone shuts one.
      case 'to': openBook(null); on.why(of); play('press'); break
      case 'short': { const s = view.short().find((x) => x.key === of); openBook(null); if (s?.to) leads(s.key, s.to); if (s?.tray) openSign(s.tray); if (s?.species) on.takes(s.species); if (s?.house) on.builds?.(s.house); if (s?.moves) on.move(); play('opens'); break }
      case 'rated': { const l = view.rated().find((x) => x.why === of); openBook(null); if (l?.to) leads(l.why, l.to); play('opens'); break }
      case 'set': if (of === 'settings') KEPT.settings?.(); else if (of === 'sound') change({ muted: !settings().muted }); else change({ ears: settings().ears === 'headphones' ? 'speakers' : 'headphones' }); break
    }
    // What he has pressed for he gets, whatever else has the page just then.
    if (book !== null) { held.asks(); host.asks?.() }
  }
  root.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null, b = t?.closest<HTMLElement>('[data-b]')
    if (b) return press(b.dataset.b!, b)
    // A row of the game's own within a window, by its own word (hud.ts HudView.foot).
    const other = t?.closest<HTMLElement>('.b-win [data-do]')
    if (other) on?.other?.(other.dataset.do!)
  })
  // What a sign or a reading is called stands over it while it is pointed at, or has the keyboard.
  let tipOf: HTMLElement | null = null
  const opened = (b: HTMLElement): boolean => b.classList.contains('on') && b !== fastest
  const tips = (e: Event): void => {
    const t = e.target instanceof Element ? e.target : null, titled = t?.closest<HTMLElement>('[title]:not(.tile,.dp-tile)')
    // What the browser would say in a second and in a type of its own is said here at once, as everything else is: whoever pointed at the five boxes of a card, at the flask or at the gold
    // diamond of a jar saw nothing (c17, e99 of the fifteen jobs, 2026-12-29).
    if (titled?.title) { titled.dataset.tip = titled.title; titled.removeAttribute('title') }
    const b = t?.closest<HTMLElement>('[data-tip]:not([data-tip=""],[data-no],[data-needs])') ?? t?.closest<HTMLElement>('.fb-pal .dp-tile,.ar .tools .tile') ?? null
    // On a tile of the game's own list: why it cannot be had, or what there is to say of it.
    const says = b?.dataset.tip ?? ['.no-room,.bad', 'small'].flatMap((of) => [...(b?.querySelectorAll(of) ?? [])]).map((x) => x.textContent?.trim() ?? '').find(Boolean) ?? ''
    tipOf = b
    tip.hidden = !b || says === '' || opened(b) || (e.type === 'focusin' && !b.matches(':focus-visible'))
    if (tip.hidden || !b) return
    tip.textContent = says
    const at = b.getBoundingClientRect(), k = words(), beside = b.closest('[data-win]:not([data-win=page]),.acct')?.getBoundingClientRect()
    if (beside) {
      // Of a button in a window, or a row of the money's table, it stands beside that: over the button it lay on the row above, on Sell, on the colors and on "2 lose money" (2026-12-29).
      const right = beside.right / k + 6, left = beside.left / k - tip.offsetWidth - 6, x = right + tip.offsetWidth <= innerWidth / k - 4 ? right : left
      if (x >= 4) {
        tip.style.left = `${x}px`
        tip.style.top = `${Math.max(4, Math.min(innerHeight / k - tip.offsetHeight - 4, (at.top + at.height / 2) / k - tip.offsetHeight / 2))}px`
        return
      }
    }
    tip.style.left = `${Math.max(4, Math.min(innerWidth / k - tip.offsetWidth - 4, (at.left + at.width / 2) / k - tip.offsetWidth / 2))}px`
    tip.style.top = `${at.top / k - tip.offsetHeight - 5}px`
  }
  for (const kind of ['pointerover', 'pointerdown', 'focusin'] as const) overlay.addEventListener(kind, tips)
  // From the bar straight on to the ground, which is no part of the page's: the last tip stood there still.
  const leaves = (e: PointerEvent): void => { if (!(e.relatedTarget instanceof Node && overlay.contains(e.relatedTarget))) { tipOf = null; tip.hidden = true } }
  overlay.addEventListener('pointerout', leaves)
  // A wheel turned over a tray moves it along; over the bar and its windows it is not the view's.
  const alongList = (e: WheelEvent): void => {
    const list = e.target instanceof Element ? e.target.closest<HTMLElement>('.b-tray,.fb-pal,.ar .tools') : null
    if (list && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { list.scrollLeft += e.deltaY; e.preventDefault() }
    if (list || (e.target instanceof Element && root.contains(e.target))) e.stopPropagation()
  }
  overlay.addEventListener('wheel', alongList, { passive: false, capture: true })
  // Escape shuts what is open, the window before the tray; what is in the hand and the game's own cards go first, by their own keys. Heard before those, or one press would do both.
  const onKey = (e: KeyboardEvent): void => {
    // A page over the game, the settings or the handbook, has the key to itself: the window it was opened from is there when it is gone.
    if (e.code !== 'Escape' || e.repeat || e.target instanceof HTMLInputElement || !host || isStopped()) return
    if (view?.passing) { e.stopImmediatePropagation(); on?.pass(); return }
    if (host.busy()) return
    if (book) openBook(null)
    else if (sign) openSign(null)
    else return
    play('shuts')
  }
  window.addEventListener('keydown', onKey, { capture: true })
  // And a press on the ground with nothing in the hand; one that has dragged the view is none.
  let down: { readonly x: number; readonly y: number } | null = null
  const onDown = (e: PointerEvent): void => { down = e.target instanceof HTMLCanvasElement && e.button === 0 && !host?.busy() ? { x: e.clientX, y: e.clientY } : null }
  const onUp = (e: PointerEvent): void => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
    down = null
    if (book || sign) { openBook(null); openSign(null) }
  }
  // A press goes on from what he said, and does besides what it does.
  const heard = (e: Event): void => { if (!(e instanceof KeyboardEvent && (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift')) && ownSeen()) own.press() }
  window.addEventListener('pointerdown', heard, { capture: true })
  window.addEventListener('keydown', heard, { capture: true })
  window.addEventListener('pointerdown', onDown, { capture: true })
  window.addEventListener('pointerup', onUp, { capture: true })

  // ---------------------------------------------------------------- each frame

  const drawBar = (r: Reads, v: HudView): void => {
    if (v.walk && !walks) { walks = key('b-sign', 'walk', v.walk.sign); walks.dataset.sign = 'walk'; walks.innerHTML = `<i>${art.walk}</i>`; bar.insertBefore(walks, news) }
    if (walks) { walks.hidden = !v.walk; walks.classList.toggle('on', !!v.walk?.where); walks.setAttribute('aria-pressed', String(!!v.walk?.where)) }
    if (v.tunnels && !tunnels) { tunnels = key('b-sign', 'tunnels', SHOW_TUNNELS.name); tunnels.dataset.sign = 'tunnels'; tunnels.innerHTML = `<i>${art.tunnels}</i>`; bar.insertBefore(tunnels, news) }
    if (tunnels) { tunnels.hidden = !v.tunnels; tunnels.classList.toggle('on', !!v.tunnels?.on); tunnels.setAttribute('aria-pressed', String(!!v.tunnels?.on)); tunnels.dataset.tip = `${SHOW_TUNNELS.name} (${KEY.tunnels})` }
    if (v.names && !names) { names = key('b-sign', 'names', SHOW_NAMES.name); names.dataset.sign = 'names'; names.innerHTML = `<i>${art.names}</i>`; bar.insertBefore(names, news) }
    if (names) { names.hidden = !v.names; names.style.visibility = v.names?.here ? '' : 'hidden'; names.classList.toggle('on', !!v.names?.on); names.setAttribute('aria-pressed', String(!!v.names?.on)); names.dataset.tip = `${SHOW_NAMES.name} (${KEY.names})` }
    // Over its sign, while he looks for the place: when he goes.
    const when = v.walk?.where ? v.walk.hours ?? [] : []
    hours.hidden = when.length === 0
    if (walks && when.length) { hours.style.left = `${walks.offsetLeft}px`; rewrite(hours, when.map((h) => `<button type="button" data-b="hours:${h.id}" class="${h.on ? 'on' : ''}" aria-pressed="${h.on}">${esc(h.name)}</button>`).join('')) }
    const unread = box.unread()
    set(post, `${ic(art.letter)}${unread ? `<em>${unread}</em>` : ''}`)
    // The month's own sum and no arrow: beside a purse that had just paid for a pen a green one pointed up (2026-12-31).
    set(purse, `<span class="b-purse-is"><b class="${r.low ? 'low' : ''}">${r.money}</b>${r.moneyNow ? `<small class="${r.moneyWay}">${r.moneyNow}</small>` : ''}</span>`)
    // "174 of 195" filled its box to both edges, and four figures would have gone over it: here it is 174/195.
    set(guests, `${ic(art.guests)}<span class="b-goal"><b>${r.guests}${r.goal ? `<small>goal ${r.goal.of.replace(' of ', '/')}</small>` : ''}</b>${r.goal ? `<span class="run"><i style="width:${Math.round(r.goal.share * 100)}%"></i></span>` : ''}</span>${way(r.guestsWay)}${weightHtml(r)}`)
    guests.dataset.tip = r.weight ? r.weight.says : r.goal ? `Goal: ${r.goal.of} guests by the end of ${r.goal.by}` : BOOK_NAME.guests
    // What is not there yet keeps its place: the keys beside it stay where they are.
    rating.classList.toggle('none', r.rating === null)
    if (r.rating !== null) set(rating, `${ic(art.rating)}${r.rating}`)
    shield.classList.toggle('none', r.danger === null)
    shield.dataset.tip = v.alarm?.says ?? r.dangerIs ?? THREAT_NAME
    if (r.danger !== null) { set(shield, ic(art.shield[r.danger - 1]!)); shield.classList.toggle('danger-1', r.danger === 1); shield.classList.toggle('danger-2', r.danger === 2); shield.classList.toggle('danger-3', r.danger === 3) }
    // With its window open it says nothing more: "Frank is breaking out! Click here." lay over that window's own words (2026-12-29).
    shield.classList.toggle('on', v.threatOpen)
    shield.setAttribute('aria-expanded', String(v.threatOpen))
    set(date, `<span class="long">${r.date.long}</span><span class="short">${r.date.short}</span><span class="least">${r.date.least}</span>`)
    clock.forEach((b, i) => { const is = v.speed === i - 1; b.classList.toggle('on', is); b.setAttribute('aria-pressed', String(is)) })
    fastest.classList.toggle('runs', v.passing === true)
    fastest.dataset.tip = v.speed === 2 ? PASS.button : CLOCK_WORDS.speeds[2]!
    for (const [b, of] of [[post, 'inbox'], [goals, 'goals'], [purse, 'money'], [guests, 'guests'], [menu, 'menu']] as const) { const is = book !== null && (LEAVES.has(of) ? LEAVES.has(book) && over === of : book === of); b.classList.toggle('on', is); b.setAttribute('aria-expanded', String(is)) }
  }
  const drawAlarm = (v: HudView): void => {
    const a = v.alarm
    const who = a?.names.join(' and ') ?? ''
    // Going for its fence and out are told apart at a glance: "Hugo and Otto are breaking out!" had one look for a loose animal, and find fences for sale (2026-12-30).
    if (who && who !== alarmedFor) play('alarm')
    alarmedFor = who
    alarmed = a && !a.waits ? `${a.says}${v.threatOpen || a.out ? '' : ` ${CLICK}.`}` : null
    alarm.classList.toggle('warns', !a?.out)
    // Over the ground alone: on the pages of the breeding book it lay over the words (2026-12-28).
    const under = a?.at && document.elementFromPoint(a.at.x, a.at.y - 12)
    alarm.hidden = !under || !(under instanceof HTMLCanvasElement || under.closest('.chips,.fb-marks,.line-marks'))
    if (!a?.at) return
    if (alarm.textContent !== who) alarm.textContent = who
    alarm.style.left = `${Math.round(a.at.x / words())}px`
    alarm.style.top = `${Math.round(a.at.y / words())}px`
  }
  /** Where the page of today has its strip and its purse, for what is placed by them: the window's own top and right. */
  const top = el('b-top'), right = el('b-right')
  top.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0'
  right.style.cssText = 'position:absolute;right:0;top:0;width:0;height:0'
  overlay.append(top, right)

  const wholeLines = createWholeLines(overlay)
  const hud: Hud = {
    panels: [top, root.querySelector<HTMLElement>('.b-bar')!, tray, win],
    ends: (seconds) => wholeLines.frame(seconds),
    overWhom: () => (alarm.hidden || !view?.alarm?.at ? null : { el: alarm, at: view.alarm.at }),
    right: [right],
    frame(v, seconds) {
      time += seconds
      own.frame(seconds, ownSeen())
      view = v
      box.stands([...closingLetter(v), ...v.letters], v.day)
      if (awaits && book === 'inbox' && box.list().some((l) => l.key === awaits)) opensLetter(awaits)
      if (box.came() > 0) play('letter')
      drawAlarm(v)
      drawBar(readsOf(v), v)
      drawNews()
      drawTray()
      drawMore()
      drawBook()
      if (tipOf && (opened(tipOf) || !tipOf.isConnected)) tip.hidden = true
    },
    post: (letter, shown) => box.post(letter, shown),
    waits: held.page,
    reads: () => (own.text() !== null ? (ownSeen() ? own.text()! : '') : isStopped() ? '' : alarmed ?? newsNow()?.text ?? ''),
    toMoney() { openBook('money') },
    toBook(page) { openBook(page) },
    putAway() { away = { book, sign, page, month, at: backTo ?? ((list) => list && placeOf(list))(win.querySelector<HTMLElement>('.in')) }; openBook(null) },
    putBack() {
      if (away?.book) { openBook(away.book); ({ month } = away); backTo = away.at }
      // As it was, and nothing in the hand is put down for it (`opens`).
      else if (away?.sign && !sign && host?.pages(away.sign).some((p) => p.id === away!.page)) ({ sign, page } = away)
      away = null
    },
    dispose() {
      window.removeEventListener('keydown', onKey, { capture: true })
      document.removeEventListener('click', onAsk, { capture: true })
      window.removeEventListener('pointerdown', onDown, { capture: true })
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onMouse, { capture: true })
      window.removeEventListener('pointerdown', heard, { capture: true })
      window.removeEventListener('keydown', heard, { capture: true })
      window.removeEventListener('pointerup', onUp, { capture: true })
      overlay.removeEventListener('wheel', alongList, { capture: true })
      for (const e of [style, root, top, right]) e.remove()
      body.classList.remove('with-bar')
      for (const k of ['tray', 'sign', 'page', 'far']) delete body.dataset[k]
      for (const kind of ['pointerover', 'pointerdown', 'focusin'] as const) overlay.removeEventListener(kind, tips)
      overlay.removeEventListener('pointerout', leaves)
      made.delete(overlay)
    },
  }
  /** The Ministry's letter stands for as long as the closing year does, with what can be done about it. */
  const closingLetter = (v: HudView): Letter[] => {
    const c = v.closing
    if (!c) return []
    return [{
      key: CLOSING, from: LETTER.ministry.from, says: RUN_STRIP.closing(c.packing.animals.length + c.packing.ahead.length), pays: CLOSES_IN(c.monthsLeft), ...(c.lobby ? { whole: `<p>${esc(MOVE_WORDS.lobbyDoes)}</p>` } : {}),
      answers: [
        { what: 'list', says: PACK_WORDS.title },
        ...(c.lobby ? [{ what: 'lobby', says: `${MOVE_WORDS.lobby} ${money(c.lobby.priceM)}`, sure: SURE(money(c.lobby.priceM)), ...(c.lobby.affordable ? {} : { no: unpaid(c.lobby.priceM) }) }] : []),
        ...(c.canMove ? [{ what: 'move', says: c.early ? MOVE_WORDS.leave : MOVE_WORDS.move }] : []),
      ],
    }]
  }

  const news_: Advisor = {
    instruct(line: AdvisorLine & { readonly go?: (() => void) | null; readonly close?: () => void; readonly waits?: boolean }, act_) {
      own.tell(line.close && line.text ? { text: line.text, waits: line.waits === true, close: line.close } : null)
      if (own.text() !== null) return
      // What it names, where it does not say itself what it leads to.
      const go = act_ ?? line.go ?? host?.names?.(line.text) ?? undefined, was = next?.news.text === line.text
      next = { news: { text: line.text, face: faces.neutral, ...(go ? { go } : {}) }, since: was ? next!.since : time }
    },
    react(text, seconds, delay = 0) { answer = text === '' ? null : { text, from: time + delay, till: time + delay + seconds } },
    reacting: () => answer !== null && time < answer.till,
    reaction: () => (answer !== null && time < answer.till ? answer.text : null),
    hush() { answer = null },
    through() {},
    frame() {},
    dispose() {},
  }
  return {
    hud(handlers, bar_) { on = handlers; host = bar_; box = createInbox(bar_.inbox?.kept ?? null, bar_.inbox?.keep); return hud },
    advisor: () => news_,
    says(n) { voice = n },
    learns(yes) { learns = yes },
    far(yes) { if (yes !== body.hasAttribute('data-far')) body.toggleAttribute('data-far', yes) },
    card(open, builds) {
      if (open && book) openBook(null)
      if (open && !carded && !builds) openSign(null)
      carded = open
    },
    turns(at) { const to = SIGNS.find((s) => host?.pages(s).some((p) => listOf(p) === at || p.id === at)); if (to) { openBook(null); openSign(to, at) } },
    reads: (letter) => opensLetter(letter),
  }
}

const made = new Map<HTMLElement, BarPage>()
/** The one page of an overlay: whoever asks for a part of it gets the same. */
export function barPage(overlay: HTMLElement): BarPage {
  const was = made.get(overlay)
  if (was) return was
  const page = createPage(overlay)
  made.set(overlay, page)
  return page
}
