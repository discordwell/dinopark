/**
 * The response screen and the chair's move (docs/design/09-zones-and-screens.md sections 7.1 and 7.4), on the test
 * page's `?desk=1` only: main.ts imports this file behind that switch and hands `openDesk` to the builder, which opens
 * it at a siren in place of the siren's card. The plain address reaches none of it (plainAddress.test.ts).
 *
 * One clock drives it: the move there (core/desk/chair.ts), the breakout ticking under the player's orders
 * (core/desk/breakout.ts), the bill rising into the cash, the move back. Then the orders go to the day as its answer
 * (fbFlow's Response) and the core plays them again for the bill.
 *
 * The zone is the builder's own picture from the builder's angle (the builder holds its siren view under this screen),
 * cooler. Over it: the animals, guests and units in the kit's own pieces, drawn by this screen's own entity layer; name
 * plates; the bar of units, the toggle and Evacuate; the cash. Nothing is at eye height, nothing shows a body or speaks
 * to the player (09 7.4). STAND-INS until art/response lands (Astra): the units' pictures in the bar, the trucks
 * (`vehicle.car`), the station's men (`person.keeper`), the helicopter's mark, the toggle and Evacuate, the room's glows.
 */
import { Group, type Object3D } from 'three'
import type { EntityView } from '../../contract/view.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import { CHAIR } from '../../core/data/chair.ts'
import { DESK, DESK_SPECIES } from '../../core/data/desk.ts'
import { DESK_LOOK } from '../../core/data/deskLook.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { FB_SITE } from '../../core/data/frontBack.ts'
import { SPECIES } from '../../core/data/species.ts'
import { breakSpot, giveOrder, outcomeOf, secondsOf, startBreakout, stepBreakout, type Animal, type BreakoutState, type Order, type Spot, type Unit } from '../../core/desk/breakout.ts'
import { CHAIR_SECONDS, chairFrame, type ChairFrame, type Monitor } from '../../core/desk/chair.ts'
import type { Response } from '../../core/frontback/day.ts'
import { W, H, type FbPark } from '../../core/frontback/park.ts'
import { EVACUATE, TOGGLE_WORD, UNIT_WORD } from '../../core/view/deskWords.ts'
import { SPENT } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { esc, money } from '../builder/panels.ts'
import { createEntityLayer } from '../render/entities.ts'
import { guestScale } from '../../assets/looks/brochure/index.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'

/** What the builder lends the response screen while it is open. */
export interface DeskHost {
  readonly stage: Stage
  /** The builder's own DOM layer: it goes into the first monitor with the picture, and is hidden on the response screen. */
  readonly overlay: HTMLElement
  /** Where a site cell's middle is on the page (the builder's view), or null off it. */
  screenAt(cell: number): { x: number; y: number } | null
}

export interface DeskView {
  /** Moves the one clock on `seconds` and draws; called by the builder after its own frame, before the picture is rendered. */
  frame(seconds: number): void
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
  /** An order as the player gives it (a check's): the same as a drag or a press. */
  order(order: Order): void
}

export type DeskOpen = (host: DeskHost, park: FbPark, pen: number, answer: (r: Response) => void) => DeskView

type Beat = 'there' | 'response' | 'money' | 'back'

/** Paper metres on the plan to the builder's world metres. */
const WORLD = CELL_WORLD_METRES / FB_SITE.cellPaperMetres
const worldOf = (s: Spot): { x: number; z: number } => ({ x: s.x * WORLD, z: s.y * WORLD })
/** People and trucks at the builder's own size for its siren view (its guests grow as the view draws back). */
const PEOPLE = guestScale(halfHeight(FB_VIEW.sirenStep))

// STAND-IN pictures from above, in the kit's palette (navy #123849, cream #fff5d5, teal #2ec4c7), no face or hand.
const PICTURE: Readonly<Record<Unit['kind'], string>> = {
  keepers: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="17" cy="24" r="8" fill="#2f5d3a" stroke="#123849" stroke-width="2"/><circle cx="31" cy="24" r="8" fill="#2f5d3a" stroke="#123849" stroke-width="2"/><circle cx="17" cy="24" r="3.2" fill="#fff5d5"/><circle cx="31" cy="24" r="3.2" fill="#fff5d5"/></svg>',
  station: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="14" width="30" height="20" rx="3" fill="#136372" stroke="#123849" stroke-width="2"/><rect x="31" y="16" width="8" height="16" rx="2" fill="#107e96"/><circle cx="15" cy="20" r="2.4" fill="#fff5d5"/><circle cx="23" cy="20" r="2.4" fill="#fff5d5"/><circle cx="15" cy="28" r="2.4" fill="#fff5d5"/><circle cx="23" cy="28" r="2.4" fill="#fff5d5"/></svg>',
  helicopter: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="26" rx="7" ry="10" fill="#136372" stroke="#123849" stroke-width="2"/><rect x="22.5" y="34" width="3" height="11" fill="#123849"/><path d="M6 8 L42 44 M42 8 L6 44" stroke="#123849" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><circle cx="24" cy="26" r="2.6" fill="#fff5d5"/></svg>',
}

const CSS = `
.fb-siren{display:none!important}
.desk-room{position:fixed;inset:0;z-index:-1;background:#050709;pointer-events:none}
.desk-glow{position:absolute;left:50%;top:50%;border-radius:10px;filter:blur(16px);pointer-events:none}
.desk-bezel{position:absolute;left:50%;top:50%;border-radius:6px;border:12px solid #0b0d10;box-shadow:0 0 0 2px #15181c;pointer-events:none}
.desk-block{position:fixed;inset:0;z-index:8;pointer-events:auto;touch-action:none}
.desk-screen{position:fixed;inset:0;z-index:9;pointer-events:none;font:600 15px system-ui,sans-serif;transform-origin:50% 50%}
.desk-plate{position:absolute;transform:translate(-50%,-100%);background:#fff5d5;color:#123849;border:2px solid #123849;border-radius:6px;padding:2px 8px;font:700 14px Georgia,serif;white-space:nowrap}
.desk-plate.grey{background:#c9c6bd;color:#55534e;border-color:#55534e}
.desk-heli{position:absolute;transform:translate(-50%,-50%);filter:drop-shadow(6px 10px 0 rgba(6,30,40,.35))}
.desk-ring{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border:3px solid #ffb928;border-radius:50%;box-shadow:0 0 0 2px rgba(18,56,73,.5)}
.desk-bar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:10px;align-items:stretch;pointer-events:auto}
.desk-unit,.desk-evac,.desk-toggle{background:#fff5d5;border:2px solid #123849;border-radius:8px;color:#123849;box-shadow:3px 4px 0 rgba(6,60,68,.34)}
.desk-unit{width:92px;display:flex;flex-direction:column;align-items:center;padding:6px 4px 4px;cursor:grab;user-select:none;touch-action:none}
.desk-unit svg{width:48px;height:48px}
.desk-unit.out{background:#e7e0c8}
.desk-unit.off{opacity:.45;cursor:default}
.desk-toggle{display:flex;flex-direction:column;overflow:hidden}
.desk-toggle button{flex:1;font:inherit;border:0;background:transparent;color:#123849;padding:4px 14px;cursor:pointer}
.desk-toggle button.on{background:#123849;color:#fff5d5}
.desk-toggle button.on.lethal{background:#ae3537}
.desk-evac{font:inherit;font-weight:800;padding:0 16px;cursor:pointer;background:#ffe467}
.desk-evac[disabled]{background:#c9c6bd;color:#55534e;cursor:default}
.desk-cash{position:absolute;right:16px;top:14px;background:#fff5d5;border:2px solid #123849;border-radius:8px;padding:6px 12px;font:800 20px Arial,sans-serif;color:#123849;font-variant-numeric:tabular-nums}
.desk-money{position:absolute;transform:translate(-50%,-50%);font:900 22px Arial,sans-serif;color:#b3261e;text-shadow:0 1px 0 #fff5d5,0 0 6px #fff5d5;white-space:nowrap}
.desk-drag{position:fixed;z-index:10;width:56px;height:56px;margin:-28px 0 0 -28px;pointer-events:none;opacity:.9}
`

export const openDesk: DeskOpen = (host, park, pen, answer) => {
  const canvas = host.stage.renderer.domElement
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)

  // The room behind the picture, its two glows and the bezel round whichever monitor holds the picture.
  const room = document.createElement('div')
  room.className = 'desk-room'
  const glowB = document.createElement('div')
  const glowR = document.createElement('div')
  glowB.className = glowR.className = 'desk-glow'
  glowB.style.background = CHAIR.glow.builder
  glowR.style.background = CHAIR.glow.response
  const bezel = document.createElement('div')
  bezel.className = 'desk-bezel'
  room.append(glowB, glowR, bezel)
  document.body.append(room)
  const block = document.createElement('div')
  block.className = 'desk-block'
  const screen = document.createElement('div')
  screen.className = 'desk-screen'
  screen.hidden = true
  document.body.append(block, screen)

  // The 3D pieces of the breakout, in the builder's scene, the kit's own assets.
  const group = new Group()
  group.name = 'desk'
  host.stage.scene.add(group)
  const layer = createEntityLayer(group)

  let state = startBreakout(park, pen)
  let prev = state
  /** Seconds since the last tick of the rules. */
  let acc = 0
  let beat: Beat = 'there'
  /** Seconds into the beat. */
  let t = 0
  let clock = 0
  const cashAt = park.cashM

  // The bar: a picture and a word for each unit; the toggle; Evacuate.
  const bar = document.createElement('div')
  bar.className = 'desk-bar'
  const unitEls = state.units.map((u) => {
    const el = document.createElement('div')
    el.className = 'desk-unit'
    el.dataset.unit = String(u.id)
    el.innerHTML = `${PICTURE[u.kind]}<span>${UNIT_WORD[u.kind]}</span>`
    el.addEventListener('pointerdown', (e) => startDrag(e, u.id))
    return el
  })
  // His words, 2026-12-19: "you can pick between stun gun vs lethals." (09 section 7.2): the toggle, set before a drag.
  const toggle = document.createElement('div')
  toggle.className = 'desk-toggle'
  toggle.innerHTML = `<button data-rounds="stun">${esc(TOGGLE_WORD.stun)}</button><button data-rounds="lethal" class="lethal">${esc(TOGGLE_WORD.lethal)}</button>`
  toggle.addEventListener('click', (e) => {
    const r = (e.target as HTMLElement).closest('button')?.dataset.rounds
    if (r === 'stun' || r === 'lethal') give({ kind: 'toggle', rounds: r })
  })
  const evac = document.createElement('button')
  evac.className = 'desk-evac'
  evac.textContent = EVACUATE
  evac.addEventListener('click', () => give({ kind: 'evacuate' }))
  bar.append(...unitEls, toggle, evac)
  const cash = document.createElement('div')
  cash.className = 'desk-cash'
  cash.textContent = money(cashAt)
  const plates = state.animals.map((a) => {
    const el = document.createElement('div')
    el.className = 'desk-plate'
    el.textContent = a.name
    return el
  })
  const heliEl = document.createElement('div')
  heliEl.className = 'desk-heli'
  heliEl.innerHTML = PICTURE.helicopter
  heliEl.style.width = heliEl.style.height = `${DESK_LOOK.heliPx}px`
  heliEl.hidden = true
  const rings = new Map<number, { el: HTMLElement; spot: Spot; until: number }>()
  const moneyEl = document.createElement('div')
  moneyEl.className = 'desk-money'
  moneyEl.hidden = true
  screen.append(...plates, heliEl, cash, moneyEl, bar)

  const give = (order: Order): void => {
    if (beat !== 'response') return
    const next = giveOrder(state, order)
    if (next === state) return
    state = next
    if (order.kind === 'send' && 'ground' in order.aim) {
      rings.get(order.unit)?.el.remove()
      const el = document.createElement('div')
      el.className = 'desk-ring'
      screen.insertBefore(el, bar)
      rings.set(order.unit, { el, spot: order.aim.ground, until: Infinity })
    }
  }

  // ---- where things are on the page: the builder's view is an orthographic lens, so the ground maps to the page
  // by one affine map, read from three cell middles round the breaking pen each frame.
  const anchor = (() => {
    const s = breakSpot(park, pen)
    return Math.min(W - 2, Math.max(0, Math.floor(s.x / FB_SITE.cellPaperMetres))) + Math.min(H - 2, Math.max(0, Math.floor(s.y / FB_SITE.cellPaperMetres))) * W
  })()
  const basis = (): { o: { x: number; y: number }; ex: { x: number; y: number }; ey: { x: number; y: number } } | null => {
    const o = host.screenAt(anchor), a = host.screenAt(anchor + 1), b = host.screenAt(anchor + W)
    if (!o || !a || !b) return null
    return { o, ex: { x: a.x - o.x, y: a.y - o.y }, ey: { x: b.x - o.x, y: b.y - o.y } }
  }
  const M = FB_SITE.cellPaperMetres
  const ax = anchor % W, ay = Math.floor(anchor / W)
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

  // ---- a drag of a unit onto an animal or onto ground (09 7.2).
  let drag: { unit: number; el: HTMLElement } | null = null
  const startDrag = (e: PointerEvent, unit: number): void => {
    if (beat !== 'response' || state.units[unit]!.collecting !== null) return
    e.preventDefault()
    const el = document.createElement('div')
    el.className = 'desk-drag'
    el.innerHTML = PICTURE[state.units[unit]!.kind]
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

  // ---- the move, drawn from its frame.
  const builderLayer = host.overlay
  const place = (el: HTMLElement, m: Monitor): void => {
    el.style.width = `${innerWidth * m.scale}px`
    el.style.height = `${innerHeight * m.scale}px`
    el.style.transform = `translate(calc(-50% + ${m.x * innerWidth}px), -50%)`
  }
  const cool = `saturate(${CHAIR.cool.saturate}) hue-rotate(${CHAIR.cool.hueDeg}deg) brightness(${CHAIR.cool.brightness})`
  const drawMove = (f: ChairFrame): void => {
    const on = f.picture === 'builder' ? f.builder : f.response
    const transform = `translateX(${on.x * innerWidth}px) scale(${on.scale})`
    const blur = f.blurPx > 0.01 ? `blur(${f.blurPx.toFixed(2)}px)` : ''
    canvas.style.transformOrigin = '50% 50%'
    canvas.style.transform = transform
    canvas.style.opacity = String(on.picture)
    canvas.style.filter = [f.picture === 'response' ? cool : '', blur].filter(Boolean).join(' ')
    builderLayer.style.transformOrigin = '50% 50%'
    builderLayer.style.transform = transform
    builderLayer.style.filter = blur
    builderLayer.style.opacity = String(f.builder.picture)
    builderLayer.style.visibility = f.picture === 'builder' ? '' : 'hidden'
    screen.hidden = f.picture !== 'response'
    screen.style.transform = transform
    screen.style.filter = blur
    screen.style.opacity = String(f.response.picture)
    group.visible = f.picture === 'response'
    room.style.opacity = String(Math.max(f.room, f.builder.glow, f.response.glow))
    place(glowB, f.builder)
    place(glowR, f.response)
    glowB.style.opacity = String(f.builder.glow * (1 - f.builder.picture * 0.6))
    glowR.style.opacity = String(f.response.glow * (1 - f.response.picture * 0.6))
    place(bezel, on)
    bezel.style.opacity = String(on.glow)
    bezel.style.width = `${innerWidth * on.scale + 24}px`
    bezel.style.height = `${innerHeight * on.scale + 24}px`
  }
  const clearMove = (): void => {
    for (const el of [canvas, builderLayer]) {
      el.style.transform = ''
      el.style.filter = ''
      el.style.opacity = ''
      el.style.transformOrigin = ''
    }
    builderLayer.style.visibility = ''
  }

  // ---- the breakout drawn: positions eased between the rules' last two ticks.
  const lerp = (a: Spot, b: Spot, k: number): Spot => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
  const facing = (a: Spot, b: Spot, was: number): number => (Math.hypot(b.x - a.x, b.y - a.y) < 1e-6 ? was : Math.atan2(b.x - a.x, b.y - a.y))
  const faced = new Map<string, number>()
  const diedAt = new Map<number, number>()
  const hurtAt: number[] = []
  const parked = new Map<number, { at: Spot; face: number }>()
  /** When each animal last took a dart or a round: it shows the hit a moment (the stunned tint). */
  const struck = new Map<number, number>()
  const entity = (key: string, asset: AssetName, at: Spot, face: number, clip: EntityView['clip'], extra: Partial<EntityView> = {}): EntityView => {
    const w = worldOf(at)
    return { key, asset, at: { x: w.x, y: 0, z: w.z }, facing: face, clip, clipTime: clock, scale: 1, length: null, tint: 'none', ...extra }
  }
  const animalClip = (a: Animal): EntityView['clip'] => {
    if (a.end === 'dead') return 'death'
    if (a.end === 'asleep') return 'stunned'
    if (secondsOf(state) < a.stunUntil) return 'stunned'
    if (a.end === 'slowed' || a.state === 'led') return 'hurtWalk'
    return a.state === 'charge' || a.state === 'toSound' || a.state === 'flee' || a.state === 'shy' || a.state === 'wounded' ? 'run' : 'walk'
  }
  const drawBreakout = (): void => {
    const k = Math.min(1, acc / DESK.tickSeconds)
    const views: EntityView[] = []
    for (const a of state.animals) {
      if (a.done && a.end !== 'dead') continue
      const p0 = prev.animals[a.id]!.at, at = lerp(p0, a.at, k)
      const key = `desk:animal:${a.id}`
      const face = facing(p0, a.at, faced.get(key) ?? 0)
      faced.set(key, face)
      if (a.end === 'dead' && !diedAt.has(a.id)) diedAt.set(a.id, clock)
      const clipTime = a.end === 'dead' ? Math.min(DESK_LOOK.fallSeconds, clock - diedAt.get(a.id)!) : clock
      const was = prev.animals[a.id]!
      if (a.darts > was.darts || a.hits > was.hits) struck.set(a.id, clock)
      const hit = clock - (struck.get(a.id) ?? -Infinity) < DESK_LOOK.struckSeconds
      views.push(entity(key, SPECIES[a.species].asset, at, face, animalClip(a), { clipTime, tint: hit ? 'stunned' : 'none' }))
    }
    // The crowd round its spot; on Evacuate most of it walks to the visitor center's door and is gone, the stragglers stay.
    const c = state.crowd
    const lasts = state.shelter ? DESK.evacuateSeconds.shelter : DESK.evacuateSeconds.none
    const stay = Math.round(c.n * (state.shelter ? DESK.straggle.shelter : DESK.straggle.none))
    const since = c.evacuatedAt === null ? 0 : secondsOf(state) + acc - c.evacuatedAt
    while (hurtAt.length < c.hurt) hurtAt.push(clock)
    for (let i = 0; i < c.n; i++) {
      const ang = i * 2.39996, r = (DESK_LOOK.crowdSpreadM / WORLD) * Math.sqrt((i + 0.5) / c.n)
      const home = { x: c.at.x + Math.cos(ang) * r, y: c.at.y + Math.sin(ang) * r }
      const hurt = i < c.hurt
      const leaving = !hurt && c.evacuatedAt !== null && i >= stay
      const share = leaving ? Math.min(1, since / lasts) : 0
      if (share >= 1) continue
      const at = leaving ? lerp(home, c.exit, share) : home
      const face = leaving ? facing(home, c.exit, 0) : ang
      views.push(entity(`desk:guest:${i}`, 'person.guest', at, face, hurt ? 'death' : leaving ? 'run' : 'idle', { variant: i % 6, scale: PEOPLE, clipTime: hurt ? Math.min(DESK_LOOK.fallSeconds, clock - hurtAt[i]!) : clock + i * 0.37 }))
    }
    for (const u of state.units) {
      if (u.kind === 'helicopter') continue
      const p0 = prev.units[u.id]!.at, at = lerp(p0, u.at, k)
      if (u.state === 'post') continue
      const key = `desk:unit:${u.id}`
      const face = facing(p0, u.at, faced.get(key) ?? 0)
      faced.set(key, face)
      const inTruck = u.state === 'launch' || u.state === 'drive' || u.state === 'back' || (u.state === 'lead' && u.collecting !== null && DESK_SPECIES[state.animals[u.collecting]!.species].size === 'small')
      // The truck stays where the men got down from it.
      if (inTruck) parked.set(u.id, { at, face })
      const truck = parked.get(u.id) ?? { at, face }
      views.push(entity(`${key}:truck`, 'vehicle.car', truck.at, truck.face, null, { variant: u.kind === 'keepers' ? 0 : 1, scale: PEOPLE }))
      if (inTruck) continue
      const men = u.kind === 'keepers' ? 2 : 4
      for (let i = 0; i < men; i++) {
        const side = (i - (men - 1) / 2) * 1.6 * PEOPLE
        const off = { x: at.x + Math.cos(face) * side / WORLD, y: at.y - Math.sin(face) * side / WORLD }
        views.push(entity(`${key}:man:${i}`, 'person.keeper', off, face, u.state === 'walk' || u.state === 'lead' ? 'walk' : 'idle', { scale: PEOPLE }))
      }
    }
    layer.sync(views, 0)
    // The plates over the animals; a dead one's goes grey.
    for (const a of state.animals) {
      const el = plates[a.id]!
      const at = screenOf(lerp(prev.animals[a.id]!.at, a.at, k))
      el.hidden = at === null || (a.done && a.end !== 'dead')
      if (!at) continue
      el.style.left = `${at.x}px`
      el.style.top = `${at.y - DESK_LOOK.plateLiftPx}px`
      el.classList.toggle('grey', a.end === 'dead')
    }
    const heli = state.units.find((u) => u.kind === 'helicopter')
    heliEl.hidden = !heli || heli.state === 'post' || heli.state === 'launch'
    if (heli && !heliEl.hidden) {
      const at = screenOf(lerp(prev.units[heli.id]!.at, heli.at, k))
      if (at) { heliEl.style.left = `${at.x}px`; heliEl.style.top = `${at.y}px` }
    }
    for (const [unit, r] of rings) {
      const u = state.units[unit]!
      if (r.until === Infinity && (u.aim === null || !('ground' in u.aim) || u.state === 'hold' || u.state === 'walk')) r.until = clock + DESK_LOOK.ringSeconds
      const at = screenOf(r.spot)
      r.el.hidden = at === null
      if (at) { r.el.style.left = `${at.x}px`; r.el.style.top = `${at.y}px` }
      if (clock > r.until) { r.el.remove(); rings.delete(unit) }
    }
    for (const u of state.units) {
      const el = unitEls[u.id]!
      el.classList.toggle('out', u.state !== 'post')
      el.classList.toggle('off', u.collecting !== null || beat !== 'response')
    }
    for (const b of toggle.querySelectorAll('button')) b.classList.toggle('on', b.dataset.rounds === state.rounds)
    evac.disabled = state.crowd.evacuatedAt !== null || beat !== 'response'
  }

  // ---- the builder's own animal, which it stands outside the gate while its siren sounds, is this screen's to draw.
  // A STAND-IN for a builder hook (asked of the builder lane): hidden by its place, the gate's spot.
  const gate = worldOf(breakSpot(park, pen))
  const asset = SPECIES[penOf(park, pen)].asset
  const hideBuildersLoose = (): void => {
    const hide = (o: Object3D): void => {
      if (o === group) return
      if (o.name === asset && Math.abs(o.position.x - gate.x) < 0.6 && Math.abs(o.position.z - gate.z) < 0.6) o.visible = false
      for (const child of o.children) hide(child)
    }
    hide(host.stage.scene)
  }

  let done = false
  const finish = (): void => {
    if (done) return
    done = true
    answer({ kind: 'response', orders: state.orders })
  }

  const hooks: DeskHooks = { phase: () => beat, state: () => state, screenOf, order: give }
  ;(window as unknown as { __desk?: DeskHooks }).__desk = hooks
  return {
    frame(seconds) {
      if (done) return
      clock += seconds
      t += seconds
      if (beat === 'there') {
        drawMove(chairFrame(t, 'there'))
        if (t >= CHAIR_SECONDS) { beat = 'response'; t = 0 }
      } else if (beat === 'response') {
        drawMove(chairFrame(CHAIR_SECONDS, 'there'))
        acc += seconds
        while (acc >= DESK.tickSeconds && !state.over) {
          prev = state
          state = stepBreakout(park, state)
          acc -= DESK.tickSeconds
        }
        if (state.over) { beat = 'money'; t = 0; acc = DESK.tickSeconds; prev = state }
      } else if (beat === 'money') {
        // The bill rises from the zone into the cash (09 7.1).
        const bill = outcomeOf(state).billM
        const from = screenOf(state.crowd.at) ?? { x: innerWidth / 2, y: innerHeight / 2 }
        const box = cash.getBoundingClientRect()
        const k = Math.min(1, t / DESK_LOOK.moneySeconds)
        const e = 1 - (1 - k) * (1 - k)
        moneyEl.hidden = bill <= 0
        moneyEl.textContent = SPENT(bill)
        moneyEl.style.left = `${from.x + (box.left + box.width / 2 - from.x) * e}px`
        moneyEl.style.top = `${from.y + (box.top + box.height / 2 - from.y) * e}px`
        if (k >= 1) { moneyEl.hidden = true; cash.textContent = money(cashAt - bill); beat = 'back'; t = 0 }
      } else {
        const f = chairFrame(t, 'back')
        drawMove(f)
        if (f.done) { clearMove(); finish(); return }
      }
      drawBreakout()
      hideBuildersLoose()
    },
    hooks,
    dispose() {
      ;(window as unknown as { __desk?: DeskHooks }).__desk = undefined
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      drag?.el.remove()
      clearMove()
      layer.dispose()
      group.removeFromParent()
      room.remove()
      block.remove()
      screen.remove()
      style.remove()
    },
  }
}

function penOf(park: FbPark, id: number): FbPark['pens'][number]['species'] {
  return park.pens.find((p) => p.id === id)!.species
}
