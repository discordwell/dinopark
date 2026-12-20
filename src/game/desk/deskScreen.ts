/**
 * The response screen and the chair's move (docs/design/09-zones-and-screens.md sections 7.1 and 7.4), on the test
 * page's `?desk=1` only: main.ts imports this file behind that switch and hands `openDesk` to the builder, which opens
 * it at a siren in place of the siren's card. The plain address reaches none of it (plainAddress.test.ts).
 *
 * One clock drives it: the move there, the breakout ticking under the player's orders (core/desk/breakout.ts), the
 * bill rising into the cash, the move back. The orders go to the day as its answer (fbFlow's Response) as the move back
 * begins, and the core plays them again for the bill; the builder's own clock is held until the move is over.
 *
 * Drawn in the art's kit for it (docs/art/looks/brochure.md, "The second screen"): the move is its `transferPair` of
 * two stills, the builder frozen where it stood and the response screen; the zone is the builder's own picture from the
 * builder's angle (the builder holds its siren view under this screen) under the kit's `coolGrade`; over it the units,
 * guests in the kit's response pieces, the animals in their own at the builder's size for them; the plates, the order lines, the
 * bar's unit cards, switch and Evacuate are the kit's paper with the words as text. Nothing is at eye height, nothing
 * shows a body or speaks to the player (09 7.4).
 *
 * Owner's words (2026-12-19) on the move: "your view fuzzing and zomming out", and it "acts as slight foreshadowning
 * that you are, in fact, a person." The kit's beats keep both: the builder fuzzes, draws back into its bezel, and the
 * two glows cross a dark room.
 *
 * Where the rules and the kit differ, the rules are drawn: the keepers drive out in a truck (the kit walks them from
 * their building), and a small animal they collect rides home in it (the kit's crate on castors).
 */
import { Group } from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { responsePiece } from '../../assets/looks/brochure/response/index.ts'
import { evacuation, orders as orderLines, plate, switchPlate, switchRelease, unitCard, unitPicture, units as UNIT_ORDER, type Order as Line, type Status } from '../../assets/looks/brochure/response/paper.ts'
import { coolGrade, transferPair, transferSeconds } from '../../assets/looks/brochure/response/transfer.ts'
import { DESK, DESK_SPECIES } from '../../core/data/desk.ts'
import { DESK_LOOK } from '../../core/data/deskLook.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { FB_SITE } from '../../core/data/frontBack.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { SPECIES } from '../../core/data/species.ts'
import { breakSpot, giveOrder, penAt, outcomeOf, secondsOf, startBreakout, stepBreakout, type Animal, type BreakoutState, type Order, type Spot, type Unit } from '../../core/desk/breakout.ts'
import { alongRoute, routeOver } from '../../core/desk/ground.ts'
import type { Response } from '../../core/frontback/day.ts'
import { KIND, W, H, type FbPark } from '../../core/frontback/park.ts'
import { EVACUATE, TOGGLE_WORD, UNIT_WORD } from '../../core/view/deskWords.ts'
import { SPENT } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { money } from '../builder/panels.ts'
import { createEntityLayer } from '../render/entities.ts'
import { guestScale, penDisplay } from '../../assets/looks/brochure/index.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'

/** What the builder lends the response screen while it is open. */
export interface DeskHost {
  readonly stage: Stage
  /** The builder's own DOM layer: it goes into the first still with the picture, and is hidden on the response screen. */
  readonly overlay: HTMLElement
  /** Where a site cell's middle is on the page (the builder's view), or null off it. */
  screenAt(cell: number): { x: number; y: number } | null
}

export interface DeskView {
  /** Moves the one clock on `seconds` and draws; called first in the builder's frame. 'closed' once the move back is over. */
  frame(seconds: number): 'open' | 'closed'
  /** Whether the builder's own clock is held: through the move back, so its picture there stays the one in the move. */
  holds(): boolean
  /** Called after each frame's render: the move's stills are copied from the picture just drawn. */
  rendered(): void
  /** The checks' and the hand's view of it. */
  readonly hooks: DeskHooks
  dispose(): void
}

export interface DeskHooks {
  /** 'there', 'response', 'money', 'back'. */
  phase(): Beat
  state(): BreakoutState
  /** Where a spot on the plan is on the page now. */
  screenOf(spot: Spot): { x: number; y: number } | null
  /** An order as the player gives it (a check's): the same as a drag, a switch's throw or a press. */
  order(order: Order): void
}

export type DeskOpen = (host: DeskHost, park: FbPark, pen: number, answer: (r: Response) => void) => DeskView

type Beat = 'there' | 'response' | 'money' | 'back'

/** Paper metres on the plan to the builder's world metres. */
const WORLD = CELL_WORLD_METRES / FB_SITE.cellPaperMetres
const M = FB_SITE.cellPaperMetres
const L = DESK_LOOK.bar
/** The builder's half-height at its siren view, and the kit's pieces' size there: its guests' size over the kit's own. */
const HALF = halfHeight(FB_VIEW.sirenStep)
const KIT = guestScale(HALF) / DESK_LOOK.kitGuestScale
/** No fence for an animal out of its pen to fit inside. */
const OPEN = { x: -1e6, z: -1e6, span: 2e6 }
const INK = '#123849'

const CSS = `
.fb-siren{display:none!important}
.desk-block{position:fixed;inset:0;z-index:8;pointer-events:auto;touch-action:none}
.desk-screen{position:fixed;inset:0;z-index:9;pointer-events:none;overflow:hidden}
.desk-lines{position:absolute;inset:0;pointer-events:none}
.desk-lines svg{position:absolute;inset:0;width:100%;height:100%}
.desk-plate{position:absolute;height:38px;filter:drop-shadow(0 2px 1px #12384955)}
.desk-plate svg,.desk-tile svg,.desk-switch svg,.desk-evac svg{position:absolute;inset:0;width:100%;height:100%}
.desk-word{position:absolute;text-align:center;font-family:Arial,sans-serif;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.desk-bar{position:absolute;left:50%;bottom:${L.bottom}px;width:${L.width}px;height:${L.height}px;transform-origin:50% 100%;background:#0c3345f7;border-radius:22px;box-shadow:0 3px 6px #08283988,inset 0 2px #477481;pointer-events:auto}
.desk-tile,.desk-switch,.desk-evac{position:absolute;top:${L.top}px;touch-action:none;user-select:none}
.desk-tile{cursor:grab}
.desk-tile.off{cursor:default}
.desk-switch{cursor:ew-resize;outline:none}
.desk-switch:focus-visible{box-shadow:0 0 0 3px #fff5d5;border-radius:12px}
.desk-evac{cursor:pointer;background:none;border:0;padding:0}
.desk-evac[disabled]{cursor:default}
.desk-cash{position:absolute;right:28px;top:22px;min-width:104px;height:43px;box-sizing:border-box;padding:0 12px;text-align:center;font:bold 22px/39px Arial,sans-serif;color:${INK};background:#fff5d5;border:2px solid ${INK};border-radius:8px;box-shadow:0 3px #12384944;font-variant-numeric:tabular-nums}
.desk-money{position:absolute;transform:translate(-50%,-50%);font:900 22px Arial,sans-serif;color:#b3261e;text-shadow:0 1px 0 #fff5d5,0 0 6px #fff5d5;white-space:nowrap}
.desk-drag{position:fixed;z-index:10;width:72px;height:56px;margin:-28px 0 0 -36px;pointer-events:none;opacity:.92}
.desk-move{position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden}
`

const box = (cls: string, x: number, y: number | null, w: number, h: number): HTMLDivElement => {
  const el = document.createElement('div')
  el.className = cls
  el.style.cssText = `left:${x}px;${y === null ? '' : `top:${y}px;`}width:${w}px;height:${h}px`
  return el
}
const word = (text: string, x: number, y: number, w: number, h: number, size: number): HTMLDivElement => {
  const el = box('desk-word', x, y, w, h)
  el.style.font = `bold ${size}px/${h}px Arial,sans-serif`
  el.textContent = text
  return el
}

export const openDesk: DeskOpen = (host, park, pen, answer) => {
  const canvas = host.stage.renderer.domElement
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)

  let state = startBreakout(park, pen)
  let prev = state
  /** Seconds since the last tick of the rules. */
  let acc = 0
  let beat: Beat = 'there'
  /** Seconds into the beat. */
  let t = 0
  let clock = 0
  const cashAt = park.cashM

  // ---- where things are on the page: the builder's view is an orthographic lens, so the ground maps to the page
  // by one affine map, read from three cell middles round the breaking pen each frame.
  const anchor = (() => {
    const s = breakSpot(park, pen)
    return Math.min(W - 2, Math.max(0, Math.floor(s.x / M))) + Math.min(H - 2, Math.max(0, Math.floor(s.y / M))) * W
  })()
  const ax = anchor % W, ay = Math.floor(anchor / W)
  const basis = (): { o: { x: number; y: number }; ex: { x: number; y: number }; ey: { x: number; y: number } } | null => {
    const o = host.screenAt(anchor), a = host.screenAt(anchor + 1), b = host.screenAt(anchor + W)
    if (!o || !a || !b) return null
    return { o, ex: { x: a.x - o.x, y: a.y - o.y }, ey: { x: b.x - o.x, y: b.y - o.y } }
  }
  const screenOf = (s: Spot): { x: number; y: number } | null => {
    const k = basis()
    if (!k) return null
    const u = s.x / M - 0.5 - ax, v = s.y / M - 0.5 - ay
    return { x: k.o.x + u * k.ex.x + v * k.ey.x, y: k.o.y + u * k.ex.y + v * k.ey.y }
  }
  const spotOf = (p: { x: number; y: number }): Spot | null => {
    const k = basis()
    if (!k) return null
    const det = k.ex.x * k.ey.y - k.ex.y * k.ey.x
    if (Math.abs(det) < 1e-9) return null
    const dx = p.x - k.o.x, dy = p.y - k.o.y
    const u = (dx * k.ey.y - dy * k.ey.x) / det, v = (k.ex.x * dy - k.ex.y * dx) / det
    return { x: (u + ax + 0.5) * M, y: (v + ay + 0.5) * M }
  }

  // ---- the move's stills: the picture just drawn, copied once, and a copy of the DOM over it (inert, no ids).
  const still = (filter: string, dom: HTMLElement): HTMLElement => {
    const wrap = document.createElement('div')
    wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#0c1920'
    const r = canvas.getBoundingClientRect()
    const copy = document.createElement('canvas')
    copy.width = canvas.width
    copy.height = canvas.height
    copy.getContext('2d')?.drawImage(canvas, 0, 0)
    copy.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;filter:${filter || 'none'}`
    const over = dom.cloneNode(true) as HTMLElement
    for (const el of [over, ...over.querySelectorAll('[id]')]) el.removeAttribute('id')
    over.hidden = false
    over.style.visibility = ''
    over.inert = true
    wrap.append(copy, over)
    return wrap
  }
  const holder = document.createElement('div')
  holder.className = 'desk-move'
  let pair: ReturnType<typeof transferPair> | null = null

  // ---- the builder frozen where it stands: its still is taken before anything of this screen is in the picture.
  host.stage.render()
  const builderThere = still('', host.overlay)
  /** The response screen's still on the way there: taken from the first frames drawn, again once the builder's view has settled on the zone. */
  const responseThere = document.createElement('div')
  responseThere.style.cssText = 'position:absolute;inset:0;background:#0c1920'
  let responseTaken: 'none' | 'first' | 'settled' = 'none'
  pair = transferPair(builderThere, responseThere)
  holder.append(pair.root)
  pair.seek(0)
  document.body.append(holder)

  const block = document.createElement('div')
  block.className = 'desk-block'
  const screen = document.createElement('div')
  screen.className = 'desk-screen'
  document.body.append(block, screen)
  canvas.style.filter = coolGrade
  host.overlay.style.visibility = 'hidden'

  // The 3D pieces of the breakout, in the builder's scene: the animals in their own assets, the rest in the kit's.
  const group = new Group()
  group.name = 'desk'
  host.stage.scene.add(group)
  const animalLayer = createEntityLayer(group)
  const pieces = new Map<string, { readonly piece: AssetInstance; readonly holder: Group }>()
  const posed = new Set<string>()

  // ---- the paper: order lines, plates, the cash and the bill, the bar.
  const lines = document.createElement('div')
  lines.className = 'desk-lines'
  let linesDrawn = ''
  const plates = state.animals.map((a) => {
    const w = Math.max(DESK_LOOK.plateWidth.least, Math.min(DESK_LOOK.plateWidth.most, a.name.length * DESK_LOOK.plateWidth.perLetter + DESK_LOOK.plateWidth.plus))
    const el = box('desk-plate', 0, 0, w, 38)
    const art = document.createElement('div')
    const name = word(a.name, 21, 2, w - 26, 26, 16)
    el.append(art, name)
    return { el, art, name, w, status: '' as Status | '' }
  })
  const cash = document.createElement('div')
  cash.className = 'desk-cash'
  cash.textContent = money(cashAt)
  const moneyEl = document.createElement('div')
  moneyEl.className = 'desk-money'
  moneyEl.hidden = true

  const bar = document.createElement('div')
  bar.className = 'desk-bar'
  // A card for each unit the park has, in the kit's order; a kind it has none of stands grey and cannot be dragged.
  const tiles = UNIT_ORDER.flatMap((kind) => {
    const mine = state.units.filter((u) => u.kind === kind)
    return (mine.length ? mine : [null]).map((u) => ({ kind, unit: u?.id ?? null }))
  }).map((tile, i) => {
    const el = box('desk-tile', L.pad + i * L.tileStep, null, L.tile.w, L.tile.h)
    const art = document.createElement('div')
    const name = word(UNIT_WORD[tile.kind], 72, 0, 118, 65, 19)
    el.append(art, name)
    if (tile.unit !== null) {
      const id = tile.unit
      el.addEventListener('pointerdown', (e) => startDrag(e, id))
    }
    return { ...tile, el, art, name, drawn: '' }
  })
  const toggleX = L.pad + (tiles.length - 1) * L.tileStep + L.tile.w + L.toggleGap
  const evacX = toggleX + L.toggle.w + L.evacGap
  const barWidth = evacX + L.evac.w + (L.width - (L.pad + 2 * L.tileStep + L.tile.w + L.toggleGap + L.toggle.w + L.evacGap + L.evac.w))
  bar.style.width = `${barWidth}px`
  // His words, 2026-12-19: "you can pick between stun gun vs lethals." (09 section 7.2): the switch, set before a drag.
  // The kit's switch: thrown by a drag from the setting's side to the far one; a tap leaves it be; arrows when focused.
  const toggle = box('desk-switch', toggleX, null, L.toggle.w, L.toggle.h)
  toggle.tabIndex = 0
  toggle.setAttribute('role', 'switch')
  const toggleArt = document.createElement('div')
  const stunWord = word(TOGGLE_WORD.stun, 20, 0, 100, 64, 19)
  const lethalWord = word(TOGGLE_WORD.lethal, 124, 0, 100, 64, 19)
  toggle.append(toggleArt, stunWord, lethalWord)
  let toggleDrawn = ''
  let thrown: { x: number; y: number } | null = null
  const local = (e: PointerEvent): { x: number; y: number } => {
    const r = toggle.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * L.toggle.w) / r.width, y: ((e.clientY - r.top) * L.toggle.h) / r.height }
  }
  toggle.addEventListener('pointerdown', (e) => {
    if (beat !== 'response') return
    e.preventDefault()
    toggle.focus()
    toggle.setPointerCapture(e.pointerId)
    thrown = local(e)
  })
  toggle.addEventListener('pointerup', (e) => {
    if (!thrown) return
    const next = switchRelease(state.rounds, thrown, local(e))
    thrown = null
    if (next !== state.rounds) give({ kind: 'toggle', rounds: next })
  })
  toggle.addEventListener('pointercancel', () => (thrown = null))
  toggle.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') give({ kind: 'toggle', rounds: 'stun' })
    if (e.key === 'ArrowRight') give({ kind: 'toggle', rounds: 'lethal' })
  })
  const evac = document.createElement('button')
  evac.className = 'desk-evac'
  evac.style.cssText = `left:${evacX}px;width:${L.evac.w}px;height:${L.evac.h}px`
  const evacArt = document.createElement('div')
  const evacWord = word(EVACUATE, 62, 0, 142, 65, 22)
  evac.append(evacArt, evacWord)
  evac.addEventListener('click', () => give({ kind: 'evacuate' }))
  let evacDrawn = ''
  bar.append(...tiles.map((x) => x.el), toggle, evac)
  screen.append(lines, ...plates.map((p) => p.el), cash, moneyEl, bar)

  const give = (order: Order): void => {
    if (beat !== 'response') return
    state = giveOrder(state, order)
  }

  // ---- a drag of a unit onto an animal or onto ground (09 7.2).
  let drag: { unit: number; el: HTMLElement } | null = null
  const startDrag = (e: PointerEvent, unit: number): void => {
    if (beat !== 'response' || state.units[unit]!.collecting !== null) return
    e.preventDefault()
    const el = document.createElement('div')
    el.className = 'desk-drag'
    el.innerHTML = unitPicture(state.units[unit]!.kind, state.units[unit]!.kind === 'keepers' ? 2 : 4)
    el.style.left = `${e.clientX}px`
    el.style.top = `${e.clientY}px`
    document.body.append(el)
    drag = { unit, el }
  }
  const onMove = (e: PointerEvent): void => {
    if (!drag) return
    drag.el.style.left = `${e.clientX}px`
    drag.el.style.top = `${e.clientY}px`
  }
  const onUp = (e: PointerEvent): void => {
    if (!drag) return
    const { unit, el } = drag
    drag = null
    el.remove()
    if (bar.contains(document.elementFromPoint(e.clientX, e.clientY))) return
    const p = { x: e.clientX, y: e.clientY }
    const near = state.animals
      .filter((a) => a.end === null)
      .map((a) => ({ a, at: screenOf(a.at) }))
      .filter((x): x is { a: Animal; at: { x: number; y: number } } => x.at !== null)
      .map((x) => ({ a: x.a, d: Math.hypot(x.at.x - p.x, x.at.y - p.y) }))
      .sort((m, n) => m.d - n.d)[0]
    if (near && near.d <= DESK_LOOK.pickPx) give({ kind: 'send', unit, aim: { animal: near.a.id } })
    else {
      const ground = spotOf(p)
      if (ground) give({ kind: 'send', unit, aim: { ground } })
    }
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)

  // ---- the breakout drawn: positions eased between the rules' last two ticks.
  const lerp = (a: Spot, b: Spot, k: number): Spot => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
  const facing = (a: Spot, b: Spot, was: number): number => (Math.hypot(b.x - a.x, b.y - a.y) < 1e-6 ? was : Math.atan2(b.x - a.x, b.y - a.y))
  const faced = new Map<string, number>()
  const diedAt = new Map<number, number>()
  const hurtAt: number[] = []
  const parked = new Map<number, { at: Spot; face: number }>()
  /** When each animal last took a dart or a round (it shows the hit a moment), and when each unit last fired. */
  const struck = new Map<number, number>()
  const firedAt = new Map<number, number>()
  /** The guests' way out on Evacuate, round the pens (core/desk/ground.ts). */
  const way = routeOver(park, state.crowd.at, state.crowd.exit)
  const small = (a: Animal): boolean => DESK_SPECIES[a.species].size === 'small'
  const liftAt = (s: Spot): number => {
    const c = Math.min(H - 1, Math.max(0, Math.floor(s.y / M))) * W + Math.min(W - 1, Math.max(0, Math.floor(s.x / M)))
    return park.kind[c] === KIND.pen ? DESK_LOOK.liftM.pen : DESK_LOOK.liftM.road
  }
  /** A kit piece posed this frame: made once per key, placed, faced and posed at `time` (wrapped when it loops). */
  // Each in a holder at the builder's display size for this view (the kit's own root scale kept inside it).
  const put = (key: string, make: () => AssetInstance, at: Spot, face: number, clip: string, time: number, loop: boolean): void => {
    let p = pieces.get(key)
    if (!p) {
      const piece = make()
      const holder = new Group()
      holder.scale.setScalar(KIT)
      holder.add(piece.root)
      group.add(holder)
      p = { piece, holder }
      pieces.set(key, p)
    }
    p.holder.position.set(at.x * WORLD, liftAt(at), at.y * WORLD)
    p.holder.rotation.y = face
    const len = p.piece.clipLength(clip)
    p.piece.setPose(clip, len <= 0 ? 0 : loop ? ((time % len) + len) % len : Math.max(0, Math.min(time, len)))
    p.holder.visible = true
    posed.add(key)
  }
  const aimSpot = (u: Unit): Spot | null => (u.aim === null ? null : 'animal' in u.aim ? state.animals[u.aim.animal]!.at : u.aim.ground)
  const animalClip = (a: Animal): EntityView['clip'] => {
    if (a.end === 'dead') return 'death'
    if (a.end === 'asleep') return 'stunned'
    if (secondsOf(state) < a.stunUntil) return 'stunned'
    if (a.end === 'slowed') return 'hurtWalk'
    return a.state === 'charge' || a.state === 'toSound' || a.state === 'flee' || a.state === 'shy' || a.state === 'wounded' ? 'run' : 'walk'
  }
  const tick = (): void => {
    prev = state
    state = stepBreakout(park, state)
    for (const a of state.animals) {
      const was = prev.animals[a.id]!
      if (a.darts <= was.darts && a.hits <= was.hits) continue
      struck.set(a.id, clock)
      for (const u of state.units) if ((u.state === 'walk' || u.state === 'hold') && u.aim !== null && 'animal' in u.aim && u.aim.animal === a.id) firedAt.set(u.id, clock)
    }
  }
  const drawBreakout = (): void => {
    const k = Math.min(1, acc / DESK.tickSeconds)
    posed.clear()
    const views: EntityView[] = []
    for (const a of state.animals) {
      // Home, or riding home in the keepers' truck: not drawn.
      if ((a.done && a.end !== 'dead') || (a.state === 'led' && small(a))) continue
      const p0 = prev.animals[a.id]!.at, at = lerp(p0, a.at, k)
      const key = `desk:animal:${a.id}`
      const face = facing(p0, a.at, faced.get(key) ?? 0)
      faced.set(key, face)
      if (a.end === 'dead' && !diedAt.has(a.id)) diedAt.set(a.id, clock)
      const clipTime = a.end === 'dead' ? Math.min(DESK_LOOK.fallSeconds, clock - diedAt.get(a.id)!) : clock
      const hit = clock - (struck.get(a.id) ?? -Infinity) < DESK_LOOK.struckSeconds
      const w = { x: at.x * WORLD, z: at.y * WORLD }
      // At the builder's display size for an animal out of its pen at this view (art/day-pens' penDisplay, no fence to fit).
      const d = penDisplay(a.species, OPEN, { ...w, facing: face }, HALF, true)
      const clip = animalClip(a)
      views.push({ key, asset: SPECIES[a.species].asset, at: { x: w.x, y: 0, z: w.z }, facing: face, clip, clipTime: clip === 'walk' || clip === 'run' || clip === 'hurtWalk' ? clipTime * d.walkRate : clipTime, scale: d.scale, length: null, tint: hit ? 'stunned' : 'none' })
    }
    animalLayer.sync(views, 0)

    // The crowd round its spot, facing the animal; on Evacuate most of it walks to the visitor center's door and is
    // gone, the stragglers stay; a hurt guest falls and stays down.
    const c = state.crowd
    const lasts = state.shelter ? DESK.evacuateSeconds.shelter : DESK.evacuateSeconds.none
    const stay = Math.round(c.n * (state.shelter ? DESK.straggle.shelter : DESK.straggle.none))
    const since = c.evacuatedAt === null ? 0 : secondsOf(state) + acc - c.evacuatedAt
    while (hurtAt.length < c.hurt) hurtAt.push(clock)
    const loose = state.animals.find((a) => a.end === null)?.at ?? breakSpot(park, pen)
    for (let i = 0; i < c.n; i++) {
      const ang = i * 2.39996, r = (DESK_LOOK.crowdSpreadM / WORLD) * Math.sqrt((i + 0.5) / c.n)
      const home = { x: c.at.x + Math.cos(ang) * r, y: c.at.y + Math.sin(ang) * r }
      const hurt = i < c.hurt
      const leaving = !hurt && c.evacuatedAt !== null && i >= stay
      const share = leaving ? Math.min(1, since / lasts) : 0
      if (share >= 1) continue
      const off = { x: home.x - c.at.x, y: home.y - c.at.y }
      const on = alongRoute(way, share)
      const at = leaving ? { x: on.x + off.x * (1 - share), y: on.y + off.y * (1 - share) } : home
      const phase = (i * 0.37) % 0.92
      const make = (): AssetInstance => responsePiece('guest', { outfit: i % 12 })
      if (hurt) put(`desk:guest:${i}`, make, at, facing(home, loose, 0), 'fall', clock - hurtAt[i]!, false)
      else put(`desk:guest:${i}`, make, at, leaving ? facing(at, alongRoute(way, Math.min(1, share + 0.02)), 0) : facing(home, loose, 0), 'walk', leaving ? clock + phase : phase, true)
    }

    for (const u of state.units) {
      if (u.state === 'post') continue
      const p0 = prev.units[u.id]!.at, at = lerp(p0, u.at, k)
      const key = `desk:unit:${u.id}`
      const move = facing(p0, u.at, faced.get(key) ?? 0)
      faced.set(key, move)
      const target = aimSpot(u)
      const toward = target ? facing(at, target, move) : move
      if (u.kind === 'helicopter') {
        if (u.state !== 'launch') put(`${key}:helicopter`, () => responsePiece('helicopter'), at, move, u.state === 'fly' && Math.hypot(u.at.x - p0.x, u.at.y - p0.y) > 1e-6 ? 'fly' : 'hover', clock, true)
        continue
      }
      const count = u.kind === 'keepers' ? 2 : 4
      const led = u.collecting !== null ? state.animals[u.collecting]! : null
      // Back out of a pen they led an animal into, the men walk to the truck; from there it drives.
      const riding = u.state === 'launch' || u.state === 'drive' || (u.state === 'back' && penAt(park, u.at) < 0) || (u.state === 'lead' && led !== null && small(led))
      // The truck stays where the men got down from it.
      if (riding) parked.set(u.id, { at, face: move })
      const truck = parked.get(u.id) ?? { at, face: move }
      put(`${key}:truck`, () => responsePiece('truck', { count }), truck.at, truck.face, riding ? 'ride' : 'parked', 0, false)
      if (riding) continue
      if (u.state === 'lead' && led) {
        // A slowed large animal walks home behind the keepers on their line: the keepers' own 'lead', a step ahead of
        // it, and the animal at its own size (the kit's homeward assembly draws it at the keepers' scale, far smaller).
        const ahead = { x: at.x + Math.sin(move) * DESK_LOOK.leadAheadM, y: at.y + Math.cos(move) * DESK_LOOK.leadAheadM }
        put(`${key}:men`, () => responsePiece('keepers'), ahead, move, 'lead', clock, true)
        continue
      }
      const fired = firedAt.get(u.id)
      const shot = u.kind === 'keepers' || u.rounds === 'stun' ? 'dart' : 'shoot'
      const firing = fired !== undefined && clock - fired < (shot === 'dart' ? 0.72 : 0.54)
      const clip = firing ? shot : u.state === 'walk' || u.state === 'back' ? 'walk' : 'idle'
      const make = (): AssetInstance => (u.kind === 'keepers' ? responsePiece('keepers') : responsePiece('team', { count }))
      put(`${key}:men`, make, at, clip === 'walk' ? move : toward, clip, firing ? clock - fired! : clock, clip === 'walk')
    }
    for (const [key, p] of pieces) if (!posed.has(key)) p.holder.visible = false

    // The order lines: from each unit on its way to where it was sent, cleared on arrival.
    const list: Line[] = []
    for (const u of state.units) {
      const target = aimSpot(u)
      if (!target || u.collecting !== null || !(u.state === 'launch' || u.state === 'drive' || u.state === 'dismount' || u.state === 'walk' || u.state === 'fly')) continue
      const from = screenOf(lerp(prev.units[u.id]!.at, u.at, k)), to = screenOf(target)
      if (from && to) list.push({ unit: u.kind, from: { x: Math.round(from.x), y: Math.round(from.y) }, to: { x: Math.round(to.x), y: Math.round(to.y) } })
    }
    const drawn = JSON.stringify(list)
    if (drawn !== linesDrawn) {
      linesDrawn = drawn
      lines.innerHTML = list.length ? orderLines(Math.max(1, innerWidth), Math.max(1, innerHeight), list) : ''
    }

    // The plates over the animals: a sleeper's with the crescent, a dead one's grey; gone once home.
    for (const a of state.animals) {
      const p = plates[a.id]!
      const at = screenOf(lerp(prev.animals[a.id]!.at, a.at, k))
      p.el.hidden = at === null || (a.done && a.end !== 'dead')
      if (!at || p.el.hidden) continue
      const status: Status = a.end === 'dead' ? 'dead' : a.end === 'asleep' ? 'asleep' : 'loose'
      if (status !== p.status) {
        p.status = status
        p.art.innerHTML = plate(p.w, status)
        p.name.style.color = status === 'dead' ? '#414a4f' : INK
      }
      const lift = status !== 'loose' && small(a) ? DESK_LOOK.plateLiftPx.asleep : small(a) ? DESK_LOOK.plateLiftPx.small : DESK_LOOK.plateLiftPx.large
      p.el.style.left = `${at.x - p.w / 2}px`
      p.el.style.top = `${at.y - lift - 38}px`
    }

    // The bar.
    bar.style.transform = `translateX(-50%) scale(${Math.min(1, (innerWidth - 32) / barWidth)})`
    for (const tile of tiles) {
      const u = tile.unit === null ? null : state.units[tile.unit]!
      const down = drag !== null && drag.unit === tile.unit
      const off = u === null || u.collecting !== null || beat !== 'response'
      const key = `${down}|${u === null}|${off}`
      if (key === tile.drawn) continue
      tile.drawn = key
      tile.art.innerHTML = unitCard(tile.kind, tile.kind === 'keepers' ? 2 : 4, down, u === null)
      tile.el.classList.toggle('off', off)
      tile.name.style.top = `${down ? 4 : 0}px`
      tile.name.style.color = u === null ? '#667780' : INK
    }
    if (toggleDrawn !== state.rounds) {
      toggleDrawn = state.rounds
      toggleArt.innerHTML = switchPlate(state.rounds)
      toggle.setAttribute('aria-checked', String(state.rounds === 'lethal'))
      stunWord.style.color = state.rounds === 'stun' ? INK : '#ccdce5'
      lethalWord.style.color = state.rounds === 'lethal' ? 'white' : '#ccdce5'
    }
    const pressed = state.crowd.evacuatedAt !== null
    evac.disabled = pressed || beat !== 'response'
    if (evacDrawn !== String(pressed)) {
      evacDrawn = String(pressed)
      evacArt.innerHTML = evacuation(pressed)
      evacWord.style.top = `${pressed ? 5 : 0}px`
      evacWord.style.color = pressed ? 'white' : INK
    }
  }

  // ---- the builder's own animal, which it stands outside the gate while its siren sounds, is this screen's to draw.
  // A STAND-IN for a builder hook (asked of the builder lane): hidden by its place, the gate's spot.
  const gate = { x: breakSpot(park, pen).x * WORLD, z: breakSpot(park, pen).y * WORLD }
  const asset = SPECIES[park.pens.find((p) => p.id === pen)!.species].asset
  const hideBuildersLoose = (): void => {
    host.stage.scene.traverse((o) => {
      if (o.name === asset && Math.abs(o.position.x - gate.x) < 0.6 && Math.abs(o.position.z - gate.z) < 0.6 && !isIn(o, group)) o.visible = false
    })
  }

  /** The response screen's still for the move back, kept until the builder's is drawn after the answer. */
  let backFrom: HTMLElement | null = null
  let closed = false
  const hooks: DeskHooks = { phase: () => beat, state: () => state, screenOf, order: give }
  ;(window as unknown as { __desk?: DeskHooks }).__desk = hooks
  return {
    frame(seconds) {
      if (closed) return 'closed'
      clock += seconds
      t += seconds
      if (beat === 'there') {
        pair?.seek(Math.min(1, t / transferSeconds))
        if (t >= transferSeconds && responseTaken === 'settled') {
          holder.replaceChildren()
          pair = null
          beat = 'response'
          t = 0
        }
      } else if (beat === 'response') {
        acc += seconds
        while (acc >= DESK.tickSeconds && !state.over) {
          tick()
          acc -= DESK.tickSeconds
        }
        if (state.over) { beat = 'money'; t = 0; acc = DESK.tickSeconds; prev = state }
      } else if (beat === 'money') {
        // The bill rises from the zone into the cash (09 7.1).
        // The bill as the cash moves by it, so the float and the builder's change line after it round alike
        // (frames3: "-$0.5M" rose, "-$0.4M" stood under the builder's cash, from 0.45 and 9.436 - 8.986).
        const bill = cashAt - (cashAt - outcomeOf(state).billM)
        const from = screenOf(state.crowd.at) ?? { x: innerWidth / 2, y: innerHeight / 2 }
        const r = cash.getBoundingClientRect()
        const k = Math.min(1, t / DESK_LOOK.moneySeconds)
        const e = 1 - (1 - k) * (1 - k)
        moneyEl.hidden = bill <= 0
        moneyEl.textContent = SPENT(bill)
        moneyEl.style.left = `${from.x + (r.left + r.width / 2 - from.x) * e}px`
        moneyEl.style.top = `${from.y + (r.top + r.height / 2 - from.y) * e}px`
        if (k >= 1) {
          moneyEl.hidden = true
          cash.textContent = money(cashAt - bill)
          drawBreakout()
          hideBuildersLoose()
          // The settled response screen, still; then the builder takes the picture again with the answer given, and
          // its still is taken after this frame's render (rendered()).
          host.stage.render()
          backFrom = still(coolGrade, screen)
          holder.append(backFrom)
          group.visible = false
          canvas.style.filter = ''
          host.overlay.style.visibility = ''
          screen.hidden = true
          beat = 'back'
          t = 0
          answer({ kind: 'response', orders: state.orders })
          return 'open'
        }
      } else {
        if (!pair) t = 0
        pair?.seek(Math.min(1, t / transferSeconds), true)
        if (pair && t >= transferSeconds) {
          closed = true
          return 'closed'
        }
        return 'open'
      }
      drawBreakout()
      hideBuildersLoose()
      return 'open'
    },
    holds: () => beat === 'back',
    rendered() {
      if (beat === 'there' && responseTaken !== 'settled') {
        // The builder glides to the zone over its glide seconds: the first still stands in until it has settled,
        // well before the pictures can be read side by side.
        const settled = t >= FB_VIEW.glideSeconds + 0.1
        if (responseTaken === 'none' || settled) {
          responseThere.replaceChildren(still(coolGrade, screen))
          responseTaken = settled ? 'settled' : 'first'
        }
      } else if (beat === 'back' && backFrom && !pair) {
        pair = transferPair(still('', host.overlay), backFrom)
        holder.replaceChildren(pair.root)
        pair.seek(0, true)
      }
    },
    hooks,
    dispose() {
      ;(window as unknown as { __desk?: DeskHooks }).__desk = undefined
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      drag?.el.remove()
      canvas.style.filter = ''
      host.overlay.style.visibility = ''
      animalLayer.dispose()
      for (const p of pieces.values()) p.piece.dispose()
      group.removeFromParent()
      holder.remove()
      block.remove()
      screen.remove()
      style.remove()
    },
  }
}

function isIn(o: { parent: unknown }, group: Group): boolean {
  for (let p = o.parent as { parent: unknown } | null; p; p = p.parent as { parent: unknown } | null) if (p === group) return true
  return false
}
