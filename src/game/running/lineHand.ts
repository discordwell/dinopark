/**
 * The gondola in the player's hand (R288): drawn click by click from a station to a station, its towers dragged where he
 * wants them, ridden once by an empty cabin before anybody else, opened, dressed and changed again. What a click would do
 * is asked of src/core/view/lineView.ts and is what the click then does; until the last click it is only chalk and costs
 * nothing, so it can be drawn long before there is money for it, put down, and gone on with.
 */
import type { Object3D } from 'three'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { CABIN_KINDS, CABIN_ROUND, LINE, LINE_CABINS, LINE_DRAW, LINE_TUNES, type CabinKind } from '../../core/data/gondola.ts'
import { LINE_SOUND } from '../../core/data/lineSound.ts'
import { tuneSeconds } from '../sound/lineVoices.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Action } from '../../core/frontback/actions.ts'
import { cabinsFirst, cabinsMost, headM, lineById, postAt, readLine, ropeAt, ropeOf, type LineReading, type Mark } from '../../core/frontback/line.ts'
import { linePrice, postCells, soldM, type LineSet } from '../../core/frontback/lineAct.ts'
import { xOf, yOf, type FbLine, type FbPark, type LinePost } from '../../core/frontback/park.ts'
import { lineClock } from '../../core/running/ride.ts'
import { NOTHING_HELD, aimAt, bringTo, crowdOf, drawnPriceM, lineDoes, lineSays, litFor, markSays, readDrawn, rideSentence, settingsFor, sightName, type Aim, type HandRow, type Hold, type LineDoes, type Setting } from '../../core/view/lineView.ts'
import { LINE_CARD, LINE_HAND, LINE_TILES, POST_SAYS, THEME_LINE, WORKS_CALLED } from '../../core/view/lineWords.ts'
import { SCENE_NAME } from '../../core/view/fbWords.ts'
import { createGondolaScene, type DrawnLine, type GondolaScene } from '../builder/gondolaScene.ts'
import { esc, money } from '../builder/panels.ts'
import type { Shelf, ShelfTile } from '../builder/shelves.ts'
import type { SoundName } from '../../contract/view.ts'
import { createLineCard, markPicture, soFar, type LineCardView } from './lineCard.ts'

export interface LineHost {
  readonly overlay: HTMLElement
  /** The park as the screen reads it, its cash the purse's as it last mattered; and the purse now. */
  park(): FbPark
  cashM(): number
  act(action: Action): boolean
  play(sound: SoundName, volume?: number, more?: { readonly count?: number; readonly at?: { x: number; z: number } }): void
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
  /** The ground under the pointer, metres; null off the site. */
  point(): { x: number; z: number } | null
  /** The pointer on the page. */
  pointer(): { readonly x: number; readonly y: number; readonly plan: boolean }
  look(x: number, z: number): void
  /** The view brought, at its zoom, to where these cells are clear of what covers the window up to `edge` pixels from its left. */
  clear(cells: readonly number[], edge: number): void
  /** The other cards give way. */
  opened(): void
  covered(x: number, y: number): boolean
  /** The most a line carried to one place yesterday: guests, and the pen's name (none: home); null when it carried nobody. */
  carried(line: number): { readonly guests: number; readonly pen: string } | null
  /** On the island: how many of the zoo's guests one of its own stands for, in number and in what he pays; and its own account of what a line would do. */
  readonly per?: number
  does?(action: Action): LineDoes
}

export interface LineHand {
  shelf(): Shelf
  shelfDid(action: string, data: DOMStringMap): void
  /** A line is in hand: clicks are its own. */
  holding(): boolean
  /** Its card is up. */
  showing(): boolean
  /** A click on the land; true when it was the line's. */
  pick(): boolean
  /** Right click: the last post back; false with nothing of a line in hand. */
  back(): boolean
  putDown(): boolean
  turn(): boolean
  /** A press that takes a post up and moves it. */
  draws(): boolean
  drawn(done: boolean): void
  /** A standing line's card opened. */
  open(id: number): void
  close(): void
  /** What stands under the hand this frame, and where. */
  hand(): { readonly rows: readonly HandRow[]; readonly at: { x: number; y: number } | null; readonly left: boolean } | null
  marks(): readonly { readonly cell: number; readonly colour: string; readonly opacity: number }[]
  /** Lays the lines for this frame: `tick` the run's with its fraction. */
  frame(tick: number, seconds: number, half: number, mpp: number, runs: boolean): { readonly still: Object3D; readonly moving: Object3D; readonly keys: { readonly still: string; readonly moving: string } }
  /** After the plan is drawn: the card, under `top` on the page; null while an escape has the screen (it is there again after). */
  card(top: number | null): void
  /** The window on the test cabin: where on the page and what it looks at. */
  window(): { readonly box: DOMRect; readonly at: { x: number; y: number; z: number; half: number } } | null
  readonly scene: GondolaScene
  readonly el: HTMLElement
  dispose(): void
}

const CSS = `
.line-marks{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.line-mark{position:absolute;left:0;top:0;display:flex;align-items:center;gap:3px;font:800 12px system-ui,sans-serif;color:#0b6b3a;background:#fff8e0;border:2px solid #123849;border-radius:10px;padding:0 6px 0 2px;box-shadow:1px 2px 0 #03263355;font-variant-numeric:tabular-nums}
.line-mark.bad{color:#c0341f;background:#ffe9e2}
.line-mark svg{width:17px;height:17px}
.line-mark.new{animation:line-mark .3s cubic-bezier(.3,1.7,.5,1)}
.line-board{position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:6px;font:800 12px system-ui,sans-serif;color:#fff5d5;background:#136372;border:2px solid #123849;border-radius:5px;padding:1px 3px 1px 7px;box-shadow:1px 2px 0 #03263355,inset 0 0 0 1px #fff5d555;white-space:nowrap}
.line-board b{background:#fff5d5;color:#123849;border-radius:3px;padding:0 5px;font-variant-numeric:tabular-nums}
.line-board:hover{outline:2px solid #ffb928}
@keyframes line-mark{from{scale:.3}to{scale:1}}
.fb-line-next{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:2px}
.fb-line-next button{padding:4px 2px;font-size:12px;line-height:1.15}
.fb-line-next button small{display:block;font-weight:600;color:#45616a}
.fb-line-say{font-size:12px;line-height:1.3;color:#45616a;margin-top:2px}
`
const TILE_ICON = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M2 9L34 5" stroke="#123849" stroke-width="2"/><path d="M18 7v6" stroke="#123849" stroke-width="2.4"/><rect x="8" y="12" width="20" height="17" rx="5" fill="#ed4034" stroke="#123849" stroke-width="2.2"/><path d="M10 15h16v6H10z" fill="#fff5d5" stroke="#123849" stroke-width="1.6"/><path d="M18 15v6" stroke="#123849" stroke-width="1.6"/></svg>'
const iconOf = (l: FbLine): string => TILE_ICON.replace('#ed4034', lineInk[l.ink.cabins])

const NOTHING_DONE: LineDoes = { guests: 0, loses: [] }
/** Squares a second the test cabin rides, at least and at most, so that a ride takes about so many seconds; and metres of half height its window shows. */
const RIDE = { squares: [0.9, 1.7], seconds: 19, half: 28 }
/** Half the view's height, in metres, from which the stations' boards can be read. */
const BOARDS_WITHIN = 240
/** Pixels off a tower or a cable a press still takes it. */
const GRAB = { post: 13, cable: 7 }

interface Draft extends Hold {
  /** Whole, and waiting for the money. */
  readonly closed: 'station' | 'ring' | null
}
interface Drag { readonly line: number | null; readonly i: number; readonly fresh: boolean; readonly high: boolean; readonly posts: readonly LinePost[]; /** Its place among `posts`. */ readonly at: number; readonly settings: readonly Setting[]; /** Where the pointer was when this was worked out. */ readonly key: string }

export function createLineHand(host: LineHost): LineHand {
  const style = document.createElement('style')
  style.textContent = CSS
  host.overlay.append(style)
  const layer = Object.assign(document.createElement('div'), { className: 'line-marks' })
  const under = host.overlay.querySelector('.fb-marks')
  // Over the land's own marks and under what the hand says.
  const says = host.overlay.querySelector('.run-over')
  if (under) under.after(layer)
  else if (says) says.before(layer)
  else host.overlay.append(layer)
  const scene = createGondolaScene()

  let draft: Draft = { ...NOTHING_HELD, closed: null }
  /** What was drawn before a standing line was gone on with: there again after. */
  let aside: Draft = draft
  // One station by itself is no line half drawn: put down, it is gone (breeds-1: its chalk stood at a gate for the rest of the game).
  const leave = (): void => { inHand = false; if (draft.of || draft.posts.length < 2) { draft = draft.of ? aside : { ...NOTHING_HELD, closed: null }; aimKey = '' } }
  let inHand = false
  let card: number | 'drawn' | null = null
  /** A line's card has just come up: the line is brought out from under it. */
  let bring = false
  /** He has dragged a post or gone on with a line: the card need not say how. */
  let knows = false
  /** The post last picked on the open line. */
  let picked: number | null = null
  let drag: Drag | null = null
  /** The line as it was when a post of it was taken up, and whether the pointer has gone anywhere since. */
  let dragFrom: readonly LinePost[] = [], moved = false
  let test: { line: number | null; s: number; seen: number } | null = null
  /** What the rides before said, by line. */
  const last = new Map<number | 'drawn', { view: number; thrill: number; riders: number }>()
  const before = new Map<number | 'drawn', { view: number; thrill: number; riders: number }>()
  let aim: Aim | null = null, aimKey = ''

  const lines = (): readonly FbLine[] => host.park().lines ?? []
  const openLine = (): FbLine | null => (typeof card === 'number' ? lineById(host.park(), card) ?? null : null)
  /** The line the card and the marks are about as it stands this moment, a drag included. */
  const shape = (): { posts: readonly LinePost[]; ring: boolean; line: FbLine | null } | null => {
    const line = openLine()
    if (drag) return { posts: drag.posts, ring: line ? line.ring : draft.closed === 'ring', line }
    if (line) return { posts: line.posts, ring: line.ring, line }
    if (inHand && aim && !aim.fault) return { posts: [...draft.posts, ...aim.add], ring: aim.closes === 'ring', line: null }
    return draft.posts.length ? { posts: draft.posts, ring: draft.closed === 'ring', line: null } : null
  }
  const readKept = new WeakMap<FbPark, Map<string, LineReading | null>>()
  const read = (posts: readonly LinePost[], ring: boolean, line: FbLine | null): LineReading | null => {
    const park = host.park()
    let of = readKept.get(park)
    if (!of) readKept.set(park, (of = new Map()))
    const key = `${line?.id ?? draft.of?.id}:${line?.cabin}:${line?.cabins}:${line?.fareM}:${line?.theme}:${ring}:${JSON.stringify(posts)}`
    let r = of.get(key)
    if (r === undefined) of.set(key, (r = readDrawn(park, posts, ring, line ?? draft.of)))
    return r
  }

  const at = (): { x: number; y: number } | null => { const p = host.point(); return p ? { x: p.x / M, y: p.z / M } : null }
  /** What the hand would do now, worked out again only when the pointer has come to another square or the draft has changed. */
  const aimNow = (): Aim | null => {
    const p = at()
    if (!inHand || !p || !host.pointer().plan) { aim = null; aimKey = ''; return null }
    const key = `${Math.floor(p.x * 2)},${Math.floor(p.y * 2)}:${draft.next}:${JSON.stringify(draft.posts)}`
    if (key !== aimKey || parkOf !== host.park()) { aimKey = key; parkOf = host.park(); aim = aimAt(parkOf, draft, p) }
    return aim
  }
  let parkOf: FbPark | null = null

  /** The whole line bought, with what is in the purse; or kept drawn until there is enough. */
  const build = (): void => {
    if (!draft.closed) return
    const { posts, closed, of } = draft
    const id = of?.id ?? host.park().nextId
    if (!host.act({ type: 'line', do: 'lay', id: of?.id ?? null, posts, ring: closed === 'ring' })) { if (!of) card = 'drawn'; return }
    host.play('ui.cash')
    if (!of) draft = { ...NOTHING_HELD, closed: null }
    leave()
    card = id
    bring = true
    picked = null
    host.opened()
    ride()
  }
  const ride = (): void => {
    const s = shape()
    if (!s || s.posts.length < 2) return
    const key = card ?? 'drawn', r = read(s.posts, s.ring, s.line)
    if (last.has(key)) before.set(key, last.get(key)!)
    if (r) last.set(key, { view: r.view, thrill: r.thrill, riders: r.riders })
    test = { line: s.line?.id ?? null, s: 0, seen: 0 }
    host.play('ui.click')
  }
  const setLine = (set: LineSet): boolean => typeof card === 'number' && host.act({ type: 'line', do: 'set', id: card, set })

  /** The post or the cable under the pointer, of the line that is open or being drawn. */
  const grabbed = (): { i: number; fresh: boolean } | null => {
    const s = shape(), p = host.pointer()
    if (!s || !p.plan) return null
    const own = inHand ? draft.posts : s.posts, park = host.park()
    let best: { i: number; d: number } | null = null
    own.forEach((post, i) => {
      const q = postAt(post), foot = host.screenOf(q.x * M, q.y * M, 0), head = host.screenOf(q.x * M, q.y * M, headM(park, post))
      if (!foot || !head) return
      const t = Math.max(0, Math.min(1, (p.y - foot.y) / (head.y - foot.y || 1)))
      const d = Math.hypot(p.x - (foot.x + (head.x - foot.x) * t), p.y - (foot.y + (head.y - foot.y) * t)) * (post.what === 'station' ? 0.45 : 1)
      if (d < GRAB.post && (!best || d < best.d)) best = { i, d }
    })
    if (best) return { i: (best as { i: number }).i, fresh: false }
    if (inHand) return null
    const rope = ropeOf(park, s)
    for (let k = 0; k <= rope.long * 3; k++) {
      const q = ropeAt(rope, k / 3), on = host.screenOf(q.x * M, q.y * M, q.h)
      if (on && Math.hypot(on.x - p.x, on.y - p.y) < GRAB.cable) return { i: rope.spans[q.span]!.from, fresh: true }
    }
    return null
  }

  let doesKept: { of: FbPark; key: string; does: LineDoes } | null = null
  const does = (park: FbPark, posts: readonly LinePost[], ring: boolean): LineDoes => {
    const key = `${ring}${JSON.stringify(posts)}`
    if (doesKept?.of !== park || doesKept.key !== key) doesKept = { of: park, key, does: host.does?.({ type: 'line', do: 'lay', id: draft.of?.id ?? null, posts, ring, set: { open: true } }) ?? lineDoes(park, posts, ring, draft.of) }
    return doesKept.does
  }

  // ---------------------------------------------------------------- the marks over the park

  const marksUp = new Map<string, HTMLElement>()
  /** Where a mark stands: over the thing seen, on the works that show. */
  const placeOf = (park: FbPark, m: Mark): { x: number; z: number; y: number } | null => {
    if (m.mark === 'works') return { x: (xOf(m.cell) + 0.5) * M, z: (yOf(m.cell) + 0.5) * M, y: 4 }
    if (m.mark !== 'sight') return null
    const s = shape()
    if (!s) return null
    if (m.thing.pen === null) {
      const p = ropeAt(ropeOf(park, s), m.at)
      let best = m.thing.boxes[0]!, d = Infinity
      for (const b of m.thing.boxes) { const dx = (b[0] + b[2]) / 2 - p.x, dy = (b[1] + b[3]) / 2 - p.y; if (dx * dx + dy * dy < d) { d = dx * dx + dy * dy; best = b } }
      return { x: ((best[0] + best[2]) / 2) * M, z: ((best[1] + best[3]) / 2) * M, y: 3 }
    }
    const b = m.thing.boxes[0]!
    return { x: ((b[0] + b[2]) / 2) * M, z: ((b[1] + b[3]) / 2) * M, y: 16 }
  }
  const drawMarks = (): void => {
    const s = shape(), park = host.park(), r = s && (card !== null || inHand || drag) ? read(s.posts, s.ring, s.line) : null
    const wanted = new Set<string>()
    if (r) for (const m of r.marks) {
      if ((m.mark !== 'sight' && m.mark !== 'works') || (test && m.at > test.s)) continue
      const p = placeOf(park, m), on = p && host.screenOf(p.x, p.z, p.y)
      if (!on || host.covered(on.x, on.y)) continue
      const key = m.mark === 'sight' ? m.thing.key : `works:${m.what}:${m.cell}`
      wanted.add(key)
      let e = marksUp.get(key)
      const html = `${markPicture(m.mark === 'sight')}<span>${m.worth >= 0 ? '+' : '−'}${Math.abs(m.worth).toFixed(1)}</span>`
      if (!e) {
        e = Object.assign(document.createElement('div'), { className: `line-mark new${m.mark === 'works' ? ' bad' : ''}` })
        layer.append(e)
        marksUp.set(key, e)
      }
      if (e.dataset.html !== html) e.innerHTML = e.dataset.html = html
      e.style.transform = `translate(${(on.x - 26).toFixed(0)}px, ${(on.y - 10).toFixed(0)}px)`
    }
    for (const [key, e] of marksUp) if (!wanted.has(key)) { e.remove(); marksUp.delete(key) }
  }

  // ---------------------------------------------------------------- the stations' boards

  /** Each open line's name and the best View it ever had, over its first station; a click on it opens its card. */
  const boards = new Map<number, HTMLButtonElement>()
  const drawBoards = (half: number): void => {
    const wanted = new Set<number>()
    if (!inHand && !test) for (const l of lines()) {
      if (!l.open || half > BOARDS_WITHIN) continue
      const p = postAt(l.posts[0]!), on = host.screenOf(p.x * M, p.y * M, 25)
      if (!on || host.covered(on.x, on.y)) continue
      wanted.add(l.id)
      let e = boards.get(l.id)
      if (!e) {
        e = Object.assign(document.createElement('button'), { className: 'line-board' })
        e.addEventListener('click', () => tool.open(l.id))
        layer.append(e)
        boards.set(l.id, e)
      }
      const html = `${esc(l.name)}<b>${Math.max(l.best, read(l.posts, l.ring, l)?.view ?? 0).toFixed(1)}</b>`
      if (e.dataset.html !== html) e.innerHTML = e.dataset.html = html
      e.style.transform = `translate(${on.x.toFixed(0)}px, ${on.y.toFixed(0)}px) translate(-50%, -100%)`
    }
    for (const [id, e] of boards) if (!wanted.has(id)) { e.remove(); boards.delete(id) }
  }

  // ---------------------------------------------------------------- what is clicked

  const place = (): void => {
    const a = aimNow()
    if (!a || a.fault) return host.play('ui.refuse')
    const posts = [...draft.posts, ...a.add], priceM = drawnPriceM(host.park(), posts, a.closes === 'ring', draft.of), paid = priceM <= host.cashM() + 1e-9
    // What is added to a standing line waits in the hand for the money, not on the ground.
    if (a.closes && draft.of && !paid) return host.play('ui.refuse')
    draft = { ...draft, posts, closed: a.closes, next: a.closes ? 'low' : draft.next === 'station' ? 'low' : draft.next }
    aimKey = ''
    if (a.closes || a.station) host.play('build.station')
    host.play('line.tower', 1, { count: posts.length })
    if (!a.closes) return
    inHand = false
    // What is added to a standing line is built by the click that ends it, as the hand has said. A new one lies whole on the
    // ground, still only drawn, until "Build it" on its card: with the money there it had been paid the moment its last station
    // was set, and without it had asked (zoo-2, $13.7M).
    if (draft.of) return build()
    card = 'drawn'
    host.opened()
  }
  /** The card put away, for whatever reason. The line is open from then on: nobody forgets one behind a shut gate. */
  const putAway = (): void => {
    const line = openLine()
    card = null
    test = null
    picked = null
    if (line && !line.open && host.act({ type: 'line', do: 'set', id: line.id, set: { open: true } })) host.play('line.open')
  }
  const takeUp = (): void => {
    putAway()
    inHand = true
    if (draft.closed) draft = { ...draft, closed: null, posts: draft.closed === 'ring' ? draft.posts : draft.posts.slice(0, -1) }
    host.opened()
    host.play('ui.pick')
  }
  /** A standing line gone on with from an end of it. */
  const goOn = (line: FbLine, from: number): void => {
    knows = true
    if (!draft.of) aside = draft
    draft = { posts: from === 0 ? [...line.posts].reverse() : line.posts, next: 'low', closed: null, of: line }
    aimKey = ''
    inHand = true
    card = null
    picked = null
    host.opened()
    host.play('ui.pick')
  }
  const NEXT = ['low', 'high', 'station'] as const
  /** A post taken up: every place it could stand worked out once, for the plan to light and the post to go to. */
  const take = (line: FbLine | null, i: number, fresh: boolean, high: boolean): void => {
    const ring = line ? line.ring : draft.closed === 'ring'
    drag = { line: line?.id ?? null, i, fresh, high, posts: dragFrom, at: i, key: '', settings: settingsFor(host.park(), { posts: dragFrom, ring }, line?.id ?? draft.of?.id ?? -1, i, fresh, high) }
  }
  /** It goes to the place nearest the pointer. */
  const set = (p: { x: number; y: number }): void => {
    const key = `${Math.floor(p.x * 2)},${Math.floor(p.y * 2)}`
    if (!drag || drag.key === key) return
    const line = drag.line === null ? null : lineById(host.park(), drag.line) ?? null
    const to = bringTo(host.park(), { posts: dragFrom, ring: line ? line.ring : draft.closed === 'ring' }, drag.line ?? draft.of?.id ?? -1, drag.i, drag.fresh, drag.high, drag.settings, p)
    if (to && JSON.stringify(to.posts) !== JSON.stringify(drag.posts)) moved = true
    drag = { ...drag, key, ...(to ?? {}) }
  }
  /** A station's tune, from where the station stands. */
  const playTune = (l: FbLine, volume: number): void => {
    const first = postAt(l.posts[0]!)
    host.play('line.tune', volume, { count: LINE_TUNES.indexOf(l.tune), at: { x: first.x * M, z: first.y * M } })
    tuneAt = clock + LINE_SOUND.tune.everySeconds + tuneSeconds(LINE_TUNES.indexOf(l.tune))
  }
  let tuneAt = 3

  const lineCard = createLineCard(host.overlay, {
    rename: (name) => void setLine({ name }),
    act(action, data) {
      const line = openLine(), s = shape(), r = s && read(s.posts, s.ring, s.line)
      switch (action) {
        case 'x':
          putAway()
          break
        case 'ride': return ride()
        case 'skip': test = null; break
        case 'open': if (setLine({ open: true })) host.play('line.open'); break
        case 'build': return build()
        case 'mark': {
          const m = r?.marks[Number(data.i)], p = m && placeOf(host.park(), m)
          if (p) host.look(p.x, p.z)
          break
        }
        case 'fare': if (r) setLine({ fareM: Math.max(0, r.fareM + Number(data.by) * LINE_DRAW.fareStepM) }); break
        case 'cabins': if (line) setLine({ cabins: line.cabins + Number(data.by) }); break
        case 'ink': setLine({ ink: { [data.part!]: data.ink } }); break
        case 'set':
          if (setLine({ [data.set!]: data.value }) && data.set === 'tune' && line) playTune({ ...line, tune: data.value as FbLine['tune'] }, 1)
          break
        case 'theme': if (line && r?.themes[0]) setLine(line.theme ? { theme: null } : { theme: r.themes[0], ...(line.named ? {} : { name: THEME_LINE[r.themes[0]] }) }); break
        case 'back': if (host.act({ type: 'line', do: 'back' })) { if (!openLine()) card = null; test = null; picked = null } break
        case 'sell': if (line && host.act({ type: 'sell', id: line.id })) { card = null; test = null; host.play('ui.cash') } break
        case 'height': {
          const post = line && picked !== null ? line.posts[picked] : undefined
          if (line && post?.what === 'mast') host.act({ type: 'line', do: 'lay', id: line.id, ring: line.ring, posts: line.posts.map((p, i) => (i === picked ? { ...post, high: data.high === '1' } : p)) })
          break
        }
        case 'onward': if (line && picked !== null) goOn(line, picked); break
        case 'down': if (line && picked !== null && host.act({ type: 'line', do: 'lay', id: line.id, ring: line.ring, posts: line.posts.filter((_, i) => i !== picked) })) picked = null; break
      }
    },
  })
  /** The numbers to tell the change from: the last ride's while the line is changed after it, else those of the ride before. */
  const since = (key: number | 'drawn', r: LineReading): { view: number; thrill: number; riders: number } | null => {
    const rode = last.get(key)
    return rode && (Math.abs(rode.view - r.view) > 0.04 || Math.abs(rode.thrill - r.thrill) > 0.04 || rode.riders !== r.riders) ? rode : before.get(key) ?? null
  }
  const kinds = (): readonly CabinKind[] => CABIN_KINDS.filter((k) => host.park().round >= CABIN_ROUND[k])

  const cardView = (): LineCardView | null => {
    const s = shape()
    // While it is drawn the card shows what it is worth so far; whole or standing, everything.
    if (!s || (card === null && !(drag && !inHand))) return null
    const r = read(s.posts, s.ring, s.line)
    if (!r) return null
    const park = host.park(), key = card ?? 'drawn', { line } = s, riding = test ? test.s : null
    const tower = line && picked !== null && line.posts[picked]?.what === 'mast' ? (line.posts[picked] as Extract<LinePost, { what: 'mast' }>) : null
    const theme = r.themes[0]
    return {
      line, reading: r, per: host.per ?? 1, sentence: rideSentence(park, s, r), says: r.marks.map((m) => markSays(park, m)), riding, told: riding === null && !inHand,
      before: since(key, r), crowd: crowdOf(r.thrill),
      build: line || !draft.closed ? null : { priceM: drawnPriceM(park, s.posts, s.ring), paid: drawnPriceM(park, s.posts, s.ring) <= host.cashM() + 1e-9 },
      backM: park.lineBack && line && park.lineBack.id === line.id && (!line.open || backUntil > clock) ? park.lineBack.priceM : null,
      sellM: !line || (!line.open && park.lineBack?.id === line.id && park.lineBack.was === null) ? null : soldM(line), cabinsMost: line ? cabinsMost(line, r.long) : 0, cabinM: line && line.cabins >= cabinsFirst(r.long) ? LINE_CABINS.priceM : 0, kinds: kinds(), kindM: (k) => (line?.cabins ?? 0) * LINE_CABINS.kindM[k],
      theme: line?.open && theme ? { tag: theme, label: line.theme ? LINE_CARD.themed(SCENE_NAME[line.theme], themeBrings(park, line, line.theme)) : LINE_CARD.theme(line.named ? null : THEME_LINE[theme], SCENE_NAME[theme], themeBrings(park, line, theme)), on: line.theme !== undefined } : null,
      cashM: host.cashM(), hint: !knows, onward: line !== null && !line.ring && riding === null && picked !== null && (picked === 0 || picked === line.posts.length - 1), tower: tower ? { n: picked!, high: tower.high, raiseM: LINE.priceM.high - LINE.priceM.low } : null,
      carries: ((c) => c && LINE_CARD.carries(c.guests, c.pen))(line && host.carried(line.id)),
    }
  }
  /** Guests a day a theme adds, here. */
  const themeBrings = (park: FbPark, line: FbLine, theme: NonNullable<FbLine['theme']>): number => {
    const { theme: _, ...bare } = line
    return Math.round((readLine(park, { ...bare, theme }).guests - readLine(park, bare).guests) / (host.per ?? 1))
  }
  /** What the line drawn so far is worth, the post in hand with it. */
  const farNow = (): string => {
    const s = shape(), r = s && s.posts.length > 1 ? read(s.posts, s.ring, null) : null
    return r ? soFar(r, r.marks.map((m) => markSays(host.park(), m)), crowdOf(r.thrill)) : ''
  }
  /** What was last done can be taken back for so many seconds. */
  let halfNow = 0, clock = 0, backUntil = 0, backOf: unknown = null
  const BACK_SECONDS = 12

  const tool: LineHand = {
    scene, el: lineCard.el,
    holding: () => inHand,
    showing: () => card !== null,
    shelf() {
      const park = host.park(), tiles: ShelfTile[] = []
      const costs = draft.posts.length ? drawnPriceM(park, draft.posts, draft.closed === 'ring', draft.of) : 0
      if (draft.closed) tiles.push({ id: 'build', name: LINE_TILES.build, icon: TILE_ICON, price: money(costs), shut: costs > host.cashM() + 1e-9, has: host.cashM() / costs, wanted: costs <= host.cashM() })
      tiles.push({ id: 'lay', name: draft.posts.length ? LINE_TILES.go : lines().length ? LINE_TILES.more : LINE_TILES.start, icon: TILE_ICON, price: draft.posts.length ? LINE_HAND.soFar(costs) : 'about $8M', on: inHand })
      for (const l of lines()) { const r = readLine(park, l); tiles.push({ id: `line:${l.id}`, name: l.name, icon: iconOf(l), price: l.open ? LINE_TILES.shows(r.view) : LINE_CARD.notOpen, on: card === l.id }) }
      const under_ = inHand && draft.posts.length ? `<div class="fb-line-next">${NEXT.map((n) => `<button data-action="next" data-next="${n}" class="${draft.next === n ? 'on' : ''}" title="${esc(POST_SAYS[n])}">${esc(LINE_TILES[n])}<small>${money(LINE.priceM[n])}</small></button>`).join('')}</div>${farNow()}<div class="fb-line-say">${esc(LINE_HAND.back)}</div>` : ''
      return { tab: 'rides', tiles, under: under_ }
    },
    shelfDid(action, data) {
      if (action === 'next' && data.next) { draft = { ...draft, next: data.next as Draft['next'] }; aimKey = ''; host.play('ui.click', 0.6); return }
      if (action !== 'shelf') return
      const { id = '' } = data
      if (id === 'lay') { if (inHand) { leave(); host.play('ui.click', 0.6) } else takeUp() }
      else if (id === 'build') build()
      else if (id.startsWith('line:')) { const n = Number(id.slice(5)); if (card === n) putAway(); else tool.open(n) }
    },
    pick() {
      // A press on a post that went nowhere is a click on it.
      drag = null
      if (inHand) { place(); return true }
      if (card === null) return false
      const g = grabbed()
      if (!g || g.fresh) return false
      picked = picked === g.i ? null : g.i
      host.play('ui.click', 0.6)
      return true
    },
    back() {
      if (!inHand) return false
      if (draft.posts.length === (draft.of?.posts.length ?? 0)) { leave(); return true }
      draft = { ...draft, posts: draft.posts.slice(0, -1), closed: null }
      aimKey = ''
      host.play('ui.click', 0.7)
      return true
    },
    putDown() {
      if (drag) { drag = null; return true }
      if (!inHand) return false
      leave()
      return true
    },
    turn() {
      if (drag) { const line = drag.line === null ? null : lineById(host.park(), drag.line) ?? null, p = at(); take(line, drag.i, drag.fresh, !drag.high); if (p) set(p); return true }
      if (!inHand) return false
      draft = { ...draft, next: NEXT[(NEXT.indexOf(draft.next) + 1) % 3]! }
      aimKey = ''
      host.play('ui.click', 0.6)
      return true
    },
    draws() {
      if (test || (card === null && !draft.posts.length)) return false
      const g = grabbed(), s = shape()
      if (!g || !s) return false
      const was = s.posts[g.i]!, mast = was.what === 'mast' ? was : s.posts.find((p) => p.what === 'mast')
      dragFrom = inHand ? draft.posts : s.posts
      moved = false
      take(s.line, g.i, g.fresh, mast?.what === 'mast' ? mast.high : false)
      return true
    },
    drawn(done) {
      if (!drag) return
      const p = at(), line = drag.line === null ? null : lineById(host.park(), drag.line) ?? null
      if (p) set(p)
      if (!done) return
      const end = drag
      drag = null
      if (!moved) return
      knows = true
      if (line) { if (host.act({ type: 'line', do: 'lay', id: line.id, posts: end.posts, ring: line.ring })) { picked = null; host.play('line.tower', 1, { count: end.at }) } }
      else { draft = { ...draft, posts: end.posts }; aimKey = ''; host.play('line.tower', 1, { count: end.at }) }
    },
    open(id) {
      if (!lineById(host.park(), id)) return
      if (card !== id) putAway()
      card = id
      bring = true
      leave()
      test = null
      picked = null
      host.opened()
      host.play('ui.click', 0.7)
    },
    close: putAway,
    hand() {
      const park = host.park()
      // Beside the post, on the side its cable does not come from: the line already drawn is never written over.
      const spot = (post: LinePost, from: LinePost | undefined): { at: { x: number; y: number } | null; left: boolean } => {
        const q = postAt(post), r = post.what === 'station' ? 1 : 0.5, y = headM(park, post) / 2, f = from && postAt(from)
        const left = f !== undefined && f.x - f.y > q.x - q.y + 0.5
        return { at: host.screenOf((q.x + (left ? -r : r)) * M, (q.y + (left ? r : -r)) * M, y), left }
      }
      if (drag) {
        const post = drag.posts[drag.at]!, line = drag.line === null ? null : lineById(park, drag.line) ?? null
        const rows: HandRow[] = [{ icon: 'money', text: line ? `${LINE_HAND.moves(linePrice(park, drag.posts, line.ring, line).priceM)}${drag.posts.length > dragFrom.length + (drag.fresh ? 1 : 0) ? `, ${LINE_HAND.more(drag.posts.length - dragFrom.length - (drag.fresh ? 1 : 0))}` : ''}` : LINE_HAND.soFar(drawnPriceM(park, drag.posts, draft.closed === 'ring', draft.of)), bad: false }]
        return { rows, ...spot(post, drag.posts[drag.at - 1] ?? drag.posts[drag.at + 1]) }
      }
      if (!inHand) return null
      const a = aimNow()
      if (!a) return null
      const posts = [...draft.posts, ...a.add], ring = a.closes === 'ring', post = ring ? posts[0] : a.add.at(-1)
      const rows = lineSays(park, draft, a, a.fault ? null : readDrawn(park, posts, ring, draft.of), readDrawn(park, draft.posts, false, draft.of), a.closes && !a.fault ? does(park, posts, ring) : NOTHING_DONE)
      if (!draft.posts.length && !a.fault) rows.unshift({ icon: null, text: LINE_HAND.first, bad: false })
      return { rows, ...(post ? spot(post, posts.at(ring ? -1 : -2)) : { at: null, left: false }) }
    },
    marks() {
      if (drag) return [...new Set(drag.settings.flatMap((x) => x.cells))].map((cell) => ({ cell, colour: '#fff8e0', opacity: 0.34 }))
      if (!inHand) return []
      // Where none fits at the pointer, the ground a station fits on.
      const hold: Hold = aim?.fault && aim.station ? { ...draft, next: 'station' } : draft
      const lit = litFor(host.park(), hold)
      // A few squares left in a full park are lit brighter: they are what is looked for.
      return lit.map((cell) => ({ cell, colour: '#fff8e0', opacity: lit.length < 60 ? 0.6 : 0.3 }))
    },
    frame(tick, seconds, half, mpp, runs) {
      clock += seconds
      halfNow = half
      const park = host.park()
      if (park.lineBack !== backOf) { backOf = park.lineBack; backUntil = clock + BACK_SECONDS }
      if (typeof card === 'number' && !openLine()) { card = null; test = null; picked = null }
      const a = drag ? null : aimNow()
      const dragged = drag?.line ?? null, line = dragged === null ? null : lineById(park, dragged) ?? null
      let drawn: DrawnLine | null = null
      if (drag) drawn = { posts: drag.posts, ring: line ? line.ring : draft.closed === 'ring', ink: line?.ink ?? { cabins: 'red', towers: 'cream', lamps: 'gold' }, cabin: line?.cabin ?? 'closed', inHand: new Set([drag.at]), bad: false, chalk: !line }
      else if (draft.posts.length || a) {
        const add = a?.add ?? [], n = draft.posts.length
        drawn = { posts: [...draft.posts, ...add], ring: draft.closed === 'ring' || a?.closes === 'ring', ink: draft.of?.ink ?? { cabins: 'red', towers: 'cream', lamps: 'gold' }, cabin: draft.of?.cabin ?? 'closed', inHand: new Set(add.map((_, i) => n + i)), bad: a?.fault != null, chalk: true }
      }
      // The empty cabin goes round; each thing it passes counts as it passes.
      if (test) {
        const s = shape(), r = s && read(s.posts, s.ring, s.line)
        if (!s || !r) test = null
        else {
          test.s += seconds * Math.min(RIDE.squares[1]!, Math.max(RIDE.squares[0]!, r.long / RIDE.seconds))
          for (; test.seen < r.marks.length && r.marks[test.seen]!.at <= test.s; test.seen++) {
            const m = r.marks[test.seen]!
            if (m.mark === 'finale') continue
            const name = m.mark === 'sight' ? sightName(park, m) : m.mark === 'works' ? WORKS_CALLED[m.what] : LINE_HAND.dull
            lineCard.pop(name, m.worth, inWindow(m))
            host.play(m.worth >= 0 ? 'line.sight' : 'line.spoil', 0.8, { count: r.marks.slice(0, test.seen).filter((x) => x.mark === 'sight').length })
          }
          if (test.s >= r.long + 0.6) { test = null; host.play('ui.card', 0.8) }
        }
      }
      // Near one of its stations, one hears what it plays.
      if (clock >= tuneAt && half < LINE_SOUND.tune.fromHalfM && !test && runs) {
        const near = lines().flatMap((l) => { const p = postAt(l.posts[0]!), on = host.screenOf(p.x * M, p.y * M, 8); return l.open && l.tune !== 'none' && on ? [{ l, d: Math.hypot(on.x - innerWidth / 2, on.y - innerHeight / 2) }] : [] }).sort((x, y) => x.d - y.d)[0]
        if (near) playTune(near.l, 0.75 * (1 - half / LINE_SOUND.tune.fromHalfM) + 0.1)
        else tuneAt = clock + 1.5
      }
      const shown = lines().filter((l) => l.id !== dragged && l.id !== draft.of?.id)
      const keys = scene.frame({ park, lines: shown, drawn, clock: lineClock(tick), test: test ? { line: test.line, s: Math.min(test.s, 1e6), way: 1 } : null, resting: new Set(lines().filter((l) => !l.open).map((l) => l.id)), half, mpp }, seconds)
      return { still: scene.still, moving: scene.moving, keys }
    },
    card(topRoom) {
      if (topRoom === null) {
        for (const [key, e] of marksUp) { e.remove(); marksUp.delete(key) }
        for (const [id, e] of boards) { e.remove(); boards.delete(id) }
        return lineCard.frame(null, 0, false)
      }
      lineCard.frame(cardView(), topRoom, card !== null && test !== null)
      const line = bring ? openLine() : null
      bring = false
      if (line && line.posts.some((p) => { const q = postAt(p), on = host.screenOf(q.x * M, q.y * M); return !on || on.x < 0 || on.y < 0 || on.x > innerWidth || on.y > innerHeight || host.covered(on.x, on.y) })) {
        host.clear(line.posts.flatMap(postCells), lineCard.el.getBoundingClientRect().right)
      }
      drawMarks()
      drawBoards(halfNow)
    },
    window() {
      const box = lineCard.window(), p = scene.testAt()
      return box && p && test ? { box, at: { x: p.x, y: p.y - 5, z: p.z, half: RIDE.half } } : null
    },
    dispose() {
      lineCard.dispose()
      scene.dispose()
      layer.remove()
      style.remove()
    },
  }
  return tool

  /** Where in the test cabin's window a mark is, 0 to 1 each way: the one angle the view ever has. */
  function inWindow(m: Mark): { x: number; y: number } {
    const p = placeOf(host.park(), m), c = scene.testAt()
    if (!p || !c) return { x: 0.5, y: 0.45 }
    const dx = p.x - c.x, dz = p.z - c.z, dy = p.y - (c.y - 5), k = 172 / (2 * RIDE.half)
    return { x: 0.5 + ((dx - dz) * Math.SQRT1_2 * k) / 300, y: 0.5 + (((dx + dz) * Math.SQRT1_2 * 0.5 - dy * 0.866) * k) / 172 }
  }
}
