/**
 * Land (R449; notes/design/13, "The land"): the grid over the whole island, and what he does on it. He drags over squares that touch; the card says what they cost and which kinds they are
 * large enough for, and of the others how many each wants; he picks one, names it if he likes, and buys. A zone he has pressed takes more squares of its block, sells empty ones, and is
 * named. Every rule is core/areas/landActs.ts; here is only the hand, the wash on the ground and the card.
 */
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three'
import { lendsM, type AreaAct, type AreaOutcome } from '../../core/areas/acts.ts'
import { isBare, landSays, moreFor, nameFor, ownedBy, withLess, withMore } from '../../core/areas/landActs.ts'
import { areaName, areaOf, type Isle } from '../../core/areas/state.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { BLOCK, SQUARES, USE, ZONE_NAME, colOf, rowOf, squareAt, squareIs, type Use } from '../../core/data/squares.ts'
import { besides, joined, spread } from '../../core/squares/zones.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { NET_ICON } from '../../assets/looks/brochure/areas/cliffs/icons.ts'
import { BORROW } from '../../core/view/noWords.ts'
import { esc } from '../builder/panels.ts'
import { EGG } from './broodUi.ts'
import { COMES_WITH, GROUND, LAND, LAND_NO, USE_SAYS, landM as money } from './landWords.ts'

/** What he has drawn over after one more square: it joins what is there where it touches it and all fits in a block; pressed anew (`fresh`) where it does not, it is the first of another. */
export function drawnOver(had: readonly number[], q: number, can: (q: number) => boolean, fresh: boolean): readonly number[] {
  if (!can(q) || (had.includes(q) && !fresh)) return had
  if (had.includes(q)) { const left = had.filter((x) => x !== q); return joined(left) || left.length === 0 ? left : had }
  const more = [...had, q], { w, h } = spread(more)
  if (had.length > 0 && besides(q).some((n) => had.includes(n)) && w <= BLOCK.w && h <= BLOCK.h) return more
  return fresh ? [q] : had
}

/**
 * Of the plot he points at with nothing drawn: its ground, and what he would pay for what he can have on it alone. Its land by itself stood there, "Forest, $13M", under a button that said "from $25.0M" and before
 * a window that said "Resort $25M": three prices for one thing (2026-12-29). With a kind picked that wants more plots than one there is no price to say yet.
 */
export function plotSays(isle: Isle, q: number, use: Use | null): { readonly says: string; readonly bad: boolean } {
  const { uses, no, grounds } = landSays(isle, [q]), hotel = uses.find((u) => u.use === 'resort')!, ground = GROUND[grounds[0]!]
  return no !== null ? { says: LAND_NO(no), bad: true } : { says: use !== null && use !== 'resort' ? ground : LAND.alone(ground, money(hotel.priceM)), bad: false }
}

/** The four sides of a square as strips `w` wide within it: its north, its west, its south and its east. */
const sides = (w: number): readonly (readonly [number, number, number, number])[] => [[0, 0, SQUARE_M, w], [0, 0, w, SQUARE_M], [0, SQUARE_M - w, SQUARE_M, SQUARE_M], [SQUARE_M - w, 0, SQUARE_M, SQUARE_M]]

const ICON: Readonly<Record<Use, string>> = { zoo: buildIcon('pen'), stables: buildIcon('stable'), safari: buildIcon('track'), aviary: NET_ICON, hatchery: EGG, resort: buildIcon('resort') }
/** In linear light, as vertex colours are: `edge` is #123849 and `drawn` #ffb928, the page's own two. */
const INK = {
  line: [1, 1, 1, 0.8], free: [1, 1, 1, 0.08], over: [1, 0.8, 0.3, 0.5], drawn: [1, 0.485, 0.021, 0.68], edge: [0.006, 0.04, 0.067, 0.95], his: [0.006, 0.04, 0.067, 0.4], chosen: [0.02, 0.25, 0.65, 0.5],
  can: [0.2, 0.75, 1, 0.42], bad: [0.75, 0.04, 0.02, 0.55],
} as const
/** Half the width of a line of the grid, and the whole of one round what he has drawn, metres. */
const LINE_M = 5, EDGE_M = 12
/** How much of the window's left the card takes, pixels: the island is shown beside it. */
export const LAND_CARD_PX = 292

const CSS = `
/* Down to the bar and the news on it, and over the tray it was opened from: with large words in a small window that one lay over half of its rows (2026-12-29). */
.land-card{--foot:44px;--top:clamp(8px,calc(100cqh - 640px),64px);position:absolute;left:12px;top:var(--top);width:266px;box-sizing:border-box;padding:12px;background:var(--b-paper);border-radius:var(--b-round);box-shadow:var(--b-shade);color:var(--b-ink);font:600 14px/1.35 var(--b-type);pointer-events:auto;z-index:8;max-height:calc(100cqh - var(--top) - var(--foot) - 8px);overflow:auto;scrollbar-width:thin}
@container page (max-width:1180px){.land-card{--foot:86px}}
.land-card[hidden]{display:none}
.land-card .top{display:flex;align-items:center;justify-content:space-between;font:700 19px var(--b-type)}.land-card .top button{border:0;background:none;padding:2px 6px}
.land-card .what{margin:6px 0 8px;min-height:19px}.land-card .bad{color:var(--b-low)}
.land-card .use{display:grid;grid-template-columns:30px 1fr auto;gap:1px 8px;align-items:center;width:100%;text-align:left;margin:0 0 5px;padding:5px 8px}.land-card .use svg{width:28px;height:28px;grid-row:1/3}.land-card .use b{font:700 14.5px var(--b-type)}.land-card .use small{grid-column:2/4;font-weight:500;color:var(--b-dim)}.land-card .use small.bad{color:var(--b-low)}.land-card button{font:700 14px var(--b-type);color:var(--b-ink);background:var(--b-sunk);border:0;border-radius:var(--b-round-key);padding:6px 11px;cursor:pointer}.land-card button:hover:not(:disabled){border-color:#ffb928;background:#fff}.land-card button.on{background:#ffe7a8;border-color:#123849}.land-card button:disabled{opacity:.55;cursor:default}
.land-card input{width:100%;box-sizing:border-box;margin:4px 0 8px;font:700 16px var(--b-type);color:var(--b-ink);background:var(--b-sunk);border:0;border-radius:var(--b-round-key);padding:5px 8px}
/* It stays at the foot, and what is over it goes along under it: in the largest words only the wheel had brought it up (2026-12-29). The shadow is the card's own paper, down to its edge. */
.land-card .buy{width:100%;background:var(--b-act-on);color:var(--b-act-on-ink);position:sticky;bottom:0;box-shadow:0 0 0 6px var(--b-paper),0 12px 0 6px var(--b-paper)}
`

/** What he has drawn or pressed, and the kind he has picked for it. */
export interface LandDrawn { readonly squares: readonly number[]; readonly zone: HeartId | null; readonly use: Use | null }

export interface LandTool {
  readonly root: Group
  on(): boolean
  /** `had`: with what was drawn when something else took the page there again, or with a kind picked already. */
  open(had?: Partial<LandDrawn>): void
  shut(): void
  /** The pointer on a place of the island, metres: pressed, moved with the button down, let go, or only over it. */
  press(p: { readonly x: number; readonly z: number } | null): void
  drag(p: { readonly x: number; readonly z: number } | null): void
  over(p: { readonly x: number; readonly z: number } | null): void
  /** One step back: what he has drawn, the zone he has pressed, the grid. */
  back(): void
  frame(isle: Isle, origin: { readonly x: number; readonly z: number }): void
  state(): LandDrawn
  dispose(): void
}

export function createLandTool(overlay: HTMLElement, on: { act(a: AreaAct): AreaOutcome | null; /** Of the bank, so much. */ borrow(m: number): void; sound(ok: boolean): void; opened(open: boolean): void }): LandTool {
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), card = Object.assign(document.createElement('div'), { className: 'land-card' })
  card.hidden = true
  overlay.append(style, card)
  const root = new Group(), wash = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false }))
  wash.renderOrder = 40
  wash.frustumCulled = false
  root.add(wash)
  root.visible = false
  let open = false, drawn: readonly number[] = [], zone: HeartId | null = null, use: Use | null = null, name: string | null = null, hover = -1, isle: Isle | null = null, washed = '', carded = '', said: string | null = null

  const squareOf = (p: { readonly x: number; readonly z: number } | null): number => (p === null ? -1 : squareAt(Math.floor(p.x / SQUARE_M), Math.floor(p.z / SQUARE_M)))
  const mine = (): ReadonlyMap<number, HeartId> => (isle === null ? new Map() : ownedBy(isle))
  const chosen = () => (isle === null || zone === null ? undefined : areaOf(isle, zone))
  /** What a press may draw over now: land for sale; of a zone he has pressed, the squares it can take or its own empty ones, and never both. */
  const can = (q: number): boolean => {
    const area = chosen()
    if (area === undefined) return squareIs(q) === 'land' && !mine().has(q)
    const own = (x: number): boolean => area.squares?.includes(x) === true
    return drawn.length > 0 && own(drawn[0]!) !== own(q) ? false : own(q) ? isBare(area, [q]) || (area.squares?.length ?? 0) > 0 && 'backM' in withLess(isle!, area, area.squares!) : moreFor(isle!, area).includes(q)
  }
  const again = (): void => { washed = carded = '' }
  const act = (a: AreaAct): boolean => {
    const out = on.act(a), ok = out?.ok === true
    on.sound(ok)
    said = out !== null && !out.ok && out.refusal.code === 'land' ? LAND_NO(out.refusal.why, out.refusal.least) : null
    again()
    return ok
  }
  const buy = (): void => {
    if (isle === null || drawn.length === 0) return
    const area = chosen()
    if (area === undefined) {
      if (use !== null && act({ do: 'zone', use, squares: drawn, ...(name?.trim() ? { name } : {}) })) { drawn = []; use = null; name = null }
      return
    }
    if (act({ do: area.squares!.includes(drawn[0]!) ? 'lessLand' : 'moreLand', area: area.id, squares: drawn })) drawn = []
  }

  card.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-l]') : null
    if (!b || (b as HTMLButtonElement).disabled) return
    if (b.dataset.l === 'x') tool.shut()
    else if (b.dataset.l === 'use') { use = b.dataset.v as Use; again() }
    else if (b.dataset.l === 'buy') buy()
    else if (b.dataset.l === 'borrow') { if (b.dataset.v) use = b.dataset.v as Use; on.borrow(Number(b.dataset.m)); again() }
  })
  card.addEventListener('input', (e) => { if (e.target instanceof HTMLInputElement) name = e.target.value })
  card.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') { (e.target as HTMLElement).blur(); tool.back() }
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { if (zone !== null) { if (name?.trim()) act({ do: 'nameZone', area: zone, name }); e.target.blur() } else buy() }
  })
  for (const kind of ['pointerdown', 'wheel'] as const) card.addEventListener(kind, (e) => e.stopPropagation())

  const draw = (): void => {
    const area = chosen(), held = mine(), more = area === undefined ? [] : moreFor(isle!, area), key = `${drawn.join()}|${zone}|${hover}|${[...held.keys()].join()}|${more.join()}`
    if (key === washed) return
    washed = key
    const at: number[] = [], ink: number[] = [], quad = (x0: number, z0: number, x1: number, z1: number, c: readonly number[]): void => {
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]] as const) { at.push(x, 1, z); ink.push(...c) }
    }
    const touching = drawn.length === 0 ? null : drawnOver(drawn, hover, can, false)
    for (const q of SQUARES) {
      const is = squareIs(q)
      if (is === 'sea' || is === 'town' || is === 'lake') continue
      const x = colOf(q) * SQUARE_M, z = rowOf(q) * SQUARE_M, whose = held.get(q)
      const c = drawn.includes(q) ? INK.drawn : q === hover && can(q) ? INK.over : whose !== undefined ? (whose === zone ? INK.chosen : INK.his) : more.includes(q) ? INK.can : area === undefined ? INK.free : null
      if (c) quad(x + 5, z + 5, x + SQUARE_M - 5, z + SQUARE_M - 5, touching !== null && q === hover && !drawn.includes(q) && touching === drawn ? INK.bad : c)
      if (is !== 'land') continue
      for (const [a, b, d, e] of sides(LINE_M)) quad(x + a, z + b, x + d, z + e, INK.line)
    }
    // Round what he has drawn, and round the zone he has pressed: a dark edge where the next square is not of it.
    for (const set of [drawn, area?.squares ?? []]) for (const q of set) {
      const x = colOf(q) * SQUARE_M, z = rowOf(q) * SQUARE_M
      for (const [i, [a, b, d, e]] of sides(EDGE_M).entries()) { const n = squareAt(colOf(q) + [0, -1, 0, 1][i]!, rowOf(q) + [-1, 0, 1, 0][i]!); if (!set.includes(n)) quad(x + a, z + b, x + d, z + e, INK.edge) }
    }
    wash.geometry.dispose()
    wash.geometry = new BufferGeometry()
    wash.geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
    wash.geometry.setAttribute('color', new Float32BufferAttribute(ink, 4))
  }
  /**
   * A kind with the price of all he has drawn over for it; null: that does not do for it yet. What he cannot pay is red, with what he has. Both can be picked, to be bought once they can be: gray is only what can
   * `never` stand there (the coordinator, 2026-12-29: gray for all three told nothing at a glance).
   */
  const kindRow = (u: Use, priceM: number | null, never = false): string => {
    const dear = priceM !== null && priceM > isle!.cashM, has = LAND.has(money(isle!.cashM)), small = priceM === null ? `Needs ${LAND.needs(u)}` : dear ? `${has.charAt(0).toUpperCase()}${has.slice(1)}` : u === 'resort' || u === use ? COMES_WITH(u) : USE_SAYS[u]
    return `<button class="use${u === use ? ' on' : ''}" data-l="use" data-v="${u}"${never ? ' disabled' : ''}>${ICON[u]}<b>${esc(USE[u].name)}</b><span class="n${dear ? ' bad' : ''}">${priceM === null ? '' : money(priceM)}</span><small class="${dear ? 'bad' : ''}">${esc(small)}</small></button>`
  }
  /** Where the bank would lend what is wanting for it. */
  const borrow = (priceM: number, of: Use | '' = ''): string => { const m = lendsM(isle!, priceM); return m === null ? '' : `<button class="buy" data-l="borrow" data-m="${m}" data-v="${of}">${BORROW(m)}</button>` }
  const write = (): void => {
    if (isle === null) return
    const area = chosen(), key = `${drawn.join()}|${zone}|${use}|${drawn.length === 0 ? hover : ''}|${Math.floor(isle.cashM * 10)}|${isle.areas.length}|${area?.name}|${area?.squares?.length}|${said}`
    // A field he writes in stays as it is.
    if (key === carded || card.contains(document.activeElement)) return
    carded = key
    const top = (title: string): string => `<div class="top"><span>${esc(title)}</span><button data-l="x" aria-label="${LAND.shut}">&#10005;</button></div>`, bad = said === null ? '' : `<div class="what bad">${esc(said)}</div>`
    if (area !== undefined) {
      const selling = drawn.length > 0 && area.squares!.includes(drawn[0]!), out = drawn.length === 0 ? null : selling ? withLess(isle, area, drawn) : withMore(isle, area, drawn)
      const line = drawn.length > 0 ? LAND.squares(drawn.length) : `${LAND.squares(area.squares?.length ?? 6)}.${moreFor(isle, area).length > 0 ? ` ${LAND.drag}` : ''}`
      card.innerHTML = `${top(areaName(isle, area.id))}<input maxlength="${ZONE_NAME}" value="${esc(areaName(isle, area.id))}" aria-label="${LAND.name}" spellcheck="false"><div class="what">${line}</div>${bad}${out === null ? '' : 'why' in out ? `<div class="what bad">${esc(LAND_NO(out.why, out.least))}</div>`
        : `<button class="buy" data-l="buy"${'priceM' in out && out.priceM > isle.cashM ? ' disabled' : ''}>${'backM' in out ? LAND.back(money(out.backM)) : `${LAND.more}, ${money(out.priceM)}`}</button>${'priceM' in out ? borrow(out.priceM) : ''}`}`
      return
    }
    if (drawn.length === 0) {
      const at = hover < 0 || !can(hover) ? { says: LAND.drag, bad: false } : plotSays(isle, hover, use)
      card.innerHTML = `${top(LAND.title)}<div class="what${at.bad ? ' bad' : ''}">${esc(at.says)}</div>${bad}${use === null ? '' : kindRow(use, null)}`
      return
    }
    // No kind can ever stand on ground that is refused, nor one that lacks something once a zone has all the plots it can have.
    const says = landSays(isle, drawn), full = drawn.length >= BLOCK.w * BLOCK.h, rows = says.uses.map((u) => kindRow(u.use, u.lacks !== null ? null : u.priceM, says.no !== null || (full && u.lacks !== null))).join('')
    // The kind he has picked stays picked while he draws, and is bought once the plots do for it and he can pay.
    const picked = says.uses.find((u) => u.use === use && u.lacks === null && u.priceM <= isle!.cashM), now = picked ?? null
    // The one he has picked, or while he can pay for none the least there is.
    const could = says.no !== null ? [] : says.uses.filter((u) => u.lacks === null), dear = now ? undefined : could.find((u) => u.use === use) ?? (could.some((u) => u.priceM <= isle!.cashM) ? undefined : [...could].sort((a, b) => a.priceM - b.priceM)[0])
    // Each kind has the price of the whole; the land's alone stood over them, and looked like something to buy (2026-12-29).
    card.innerHTML = `${top(LAND.title)}<div class="what">${LAND.squares(drawn.length)}</div>${says.no === null ? bad : `<div class="what bad">${esc(LAND_NO(says.no))}</div>`}${rows}${now === null ? '' : `<input maxlength="${ZONE_NAME}" placeholder="${esc(nameFor(isle, now.use))}" value="${esc(name ?? '')}" aria-label="${LAND.name}" spellcheck="false"><button class="buy" data-l="buy">${LAND.buy}, ${money(now.priceM)}</button>`}${dear ? borrow(dear.priceM, dear.use) : ''}`
  }

  const clear = (): void => { drawn = []; zone = null; use = null; name = null; said = null; again() }
  let pressed = -1
  const tool: LandTool = {
    root,
    on: () => open,
    open(had) { if (open) return; open = true; clear(); drawn = had?.squares ?? []; zone = had?.zone ?? null; use = had?.use ?? null; card.hidden = false; root.visible = true; on.opened(true) },
    shut() { if (!open) return; open = false; clear(); card.hidden = true; root.visible = false; on.opened(false) },
    press(p) {
      const q = squareOf(p), whose = mine().get(q)
      pressed = q
      said = null
      if (document.activeElement instanceof HTMLElement && card.contains(document.activeElement)) document.activeElement.blur()
      // His own ground: that zone's card; and in it, once it is up, its own empty squares.
      if (whose !== undefined && whose !== zone) { drawn = []; use = null; name = null; zone = whose; again(); return }
      if (zone !== null && !can(q)) { if (whose === undefined && squareIs(q) === 'land' && drawn.length === 0) { zone = null; drawn = [q] } again(); return }
      drawn = drawnOver(drawn, q, can, true)
      again()
    },
    drag(p) {
      const q = squareOf(p)
      hover = q
      if (q < 0 || q === pressed) return
      pressed = -1
      const next = drawnOver(drawn, q, can, false)
      if (next !== drawn) { drawn = next; again() }
    },
    over(p) { hover = squareOf(p) },
    back() { if (drawn.length > 0) { drawn = []; use = null; again() } else if (zone !== null) clear(); else tool.shut() },
    frame(now, origin) {
      if (!open) return
      isle = now
      if (zone !== null && areaOf(isle, zone) === undefined) clear()
      root.position.set(-origin.x, 0, -origin.z)
      draw()
      write()
    },
    state: () => ({ squares: drawn, zone, use }),
    dispose() { style.remove(); card.remove(); wash.geometry.dispose(); wash.material.dispose(); root.removeFromParent() },
  }
  return tool
}
