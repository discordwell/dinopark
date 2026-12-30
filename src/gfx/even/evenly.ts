/**
 * The game finds by itself how much it can draw (R464). Here the browser is asked: every loop of the game asks `due` whether it draws now and says when it is done, and what decide.ts makes of that stands
 * in `detail()` and `dots()` for whoever draws. No word of it is on the page and no rule of the game hears of it. Off until it is started, and then everything is drawn: so with the tools, which start it only
 * when they are asked to (`&even=1`).
 */
import { EVEN, begins, elsewhere, halts, interrupted, next, restOf, type Even, type Rest } from './decide.ts'
import { DETAIL, DOTS, LEVERS, PER, type Detail, type Where } from './levers.ts'

const KEY = 'dinopark.even'
/** Seconds without a change after which where it stands is kept for the next time. */
const RESTS = 5
/** A picture in so many is timed on the card; an answer under so many ms is none (some cards say nothing by it). */
const TIMED = 3, NONE = 0.05

const saysMs = (ms: number): number | null => (ms > NONE ? ms : null)
interface Card { begins(): void; ends(): void; /** Ms the last that is known took. */ last(): number | null }
/** The card's own clock, where the browser has one (EXT_disjoint_timer_query_webgl2: Chrome; not Firefox, and hardly Safari). */
function cardClock(gl: WebGL2RenderingContext): Card {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { readonly TIME_ELAPSED_EXT: number; readonly GPU_DISJOINT_EXT: number } | null
  let now: WebGLQuery | null = null, asked: WebGLQuery[] = [], last: number | null = null, n = 0
  return {
    begins() { if (!ext || n++ % TIMED || asked.length > 6) return; now = gl.createQuery(); if (now) gl.beginQuery(ext.TIME_ELAPSED_EXT, now) },
    ends() {
      if (!ext) return
      if (now) { gl.endQuery(ext.TIME_ELAPSED_EXT); asked.push(now); now = null }
      const told = asked.filter((q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) === true)
      if (!told.length) return
      if (gl.getParameter(ext.GPU_DISJOINT_EXT) !== true) last = saysMs((gl.getQueryParameter(told.at(-1)!, gl.QUERY_RESULT) as number) / 1e6)
      for (const q of told) gl.deleteQuery(q)
      asked = asked.filter((q) => !told.includes(q))
    },
    last: () => last,
  }
}

type Kept = { readonly of: string; readonly rest: Partial<Record<Where, Rest>> }
/** Which screen that was: on another one it begins anew. */
const screenNow = (): string => `${screen.width}x${screen.height}@${devicePixelRatio}`
function kept(): Kept['rest'] {
  try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; return k?.of === screenNow() && typeof k.rest === 'object' && k.rest ? k.rest : {} } catch { return {} }
}

/** Steps to stand at; `form` left out: off. */
interface Held { readonly page: number; readonly card: number; readonly form?: number }
let on = false, where: Where = 'above', held: Held | null = null
/** Whether all forms that are wanted are made (src/gfx/form/bySize.ts). */
let made = (): boolean => true
const all = new Map<Where, Even>(), hears = new Set<() => void>()
/** Another number of dots is wanted from the next picture on: the browser clears the canvas for it, so it is asked for in the very task that draws again, or a black one is seen between. */
let redotted = false
const redot = (): void => { redotted = false; for (const fn of hears) fn() }
let last = -1, lately: readonly number[] = [], soon = -1, asked = -1, tick = 0, began = -1, gap = 0, changed = 0, saved = '', card: Card | null = null, tasks: MessageChannel | null = null, rest: Kept['rest'] = {}, frame = 0

const now = (): Even => { let e = all.get(where); if (!e) all.set(where, (e = begins(LEVERS[where], rest[where] ?? null))); return e }
function told(e: Even): void {
  const was = now()
  all.set(where, e)
  if (was.page !== e.page || was.form !== e.form || was.card !== e.card || was.pace !== e.pace) { changed = e.clock; redotted ||= was.card !== e.card }
  if (e.clock - changed < RESTS) return
  const text = JSON.stringify({ of: screenNow(), rest: { ...rest, [where]: restOf(e) } } satisfies Kept)
  if (text === saved) return
  saved = text
  rest = { ...rest, [where]: restOf(e) }
  try { localStorage.setItem(KEY, text) } catch { /* It begins with everything next time. */ }
}

export const evenly = {
  start(gl: WebGL2RenderingContext): void {
    if (on) return
    on = true
    rest = kept()
    card = cardClock(gl)
    tasks = new MessageChannel()
    // A task of its own comes when the browser is done with the picture as well: the page's boxes laid out, and all of it handed on.
    tasks.port1.onmessage = ({ data }: MessageEvent<number>) => { if (data === frame && gap > 0 && !document.hidden) told(next(now(), { gap, tick, page: performance.now() - began, card: card!.last(), makes: !made() })) }
    document.addEventListener('visibilitychange', evenly.interrupt)
    // Another window, or another screen: what it stands at stays, and how fast that is is found out anew.
    window.addEventListener('resize', () => all.set(where, begins(LEVERS[where], restOf(now()))))
  },
  /** Asked first in each of the browser's pictures: whether one of ours is drawn. */
  due(at: number): boolean {
    if (!on) { if (redotted) redot(); return true }
    tick = at - asked
    asked = at
    const e = now()
    // By the clock and not by the count: a browser that gives us thirty a second has left the others out already. One that came late does not put off those after it.
    const every = e.every * e.screen
    if (last >= 0 && e.every > 1 && at < soon - e.screen * 0.4) return false
    soon = at - soon > every ? at + every : soon + every
    const since = at - last, halt = last < 0 || halts(since, lately)
    gap = halt ? 0 : since
    if (halt) evenly.interrupt()
    lately = last < 0 ? [] : [...lately.slice(1 - EVEN.lately), since]
    last = at
    began = performance.now()
    frame++
    if (redotted) redot()
    card!.begins()
    return true
  },
  /** That one is drawn. */
  done(): void {
    if (!on) return
    card!.ends()
    tasks!.port2.postMessage(frame)
  },
  /** Something that says nothing of this computer: a tab he left, a window drawn larger, another screen of the game. */
  interrupt(): void { if (on) all.set(where, interrupted(now())) },
  /** Where he is now, told before that picture is drawn: each has its own steps, and is found as it was left. */
  at(is: Where): void {
    if (where === is) return
    where = is
    if (on) all.set(is, elsewhere(now()))
    redot()
  },
  detail: (): Detail => (held ? DETAIL[where][Math.min(held.page, DETAIL[where].length - 1)]! : on ? DETAIL[where][now().page] ?? DETAIL[where][0]! : DETAIL.above[0]!),
  /** The share of the screen's own dots that is drawn, and whoever has to know when it is another. */
  dots: (): number => (held ? DOTS[where][Math.min(held.card, DOTS[where].length - 1)]! : on ? DOTS[where][now().card] ?? 1 : 1),
  /** How many of them count for one where a thing's corners are chosen by its size. */
  per: (): number => PER[where][Math.min(held?.card ?? (on ? now().card : 0), PER[where].length - 1)]!,
  /** Whether everything is drawn in the form its size on the screen asks for: not before the card is late, and only where that helps. */
  form: (): boolean => (held ? (held.form ?? 0) > 0 : on && now().form > 0),
  asksForms(fn: () => boolean): void { made = fn },
  onDots(fn: () => void): void { hears.add(fn) },
  /** Tools only: stands at these steps from now on, for a picture of them. */
  hold(steps: Held | null): void { held = steps; redot() },
  /** Tools only: begins anew, as on a computer that has never had the game. */
  again(): void { all.clear(); rest = {}; last = soon = -1; changed = 0; saved = ''; redotted = true },
  /** Tools only: how it stands. */
  told: (): { readonly where: Where; readonly page: number; readonly form: number; readonly card: number; readonly every: number; readonly pace: number } => { const { page, form, card: c, every, pace } = now(); return { where, page, form, card: c, every, pace } },
}
