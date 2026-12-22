/**
 * The areas' panels in plain DOM (builder/panels.ts's look): the letter at the top with what holds the guests back, the
 * money and the clock, the tools of the area in view down the left, the one who speaks at the bottom, cards beside what
 * they are about, and small signs that stand over the ground. It draws the model and hands back clicks; no rule is here.
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { LOOKOUT_ICON, MAST_ICON, NET_ICON, flyerHead } from '../../assets/looks/brochure/areas/cliffs/icons.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { advisor as faces } from '../../assets/looks/brochure/ui/advisor.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { councilSeal, seal, type Party } from '../../assets/looks/brochure/ui/letters.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { AREAS, CLOCK, HEARTS, LETTERS, LOAN, LOTS, NET, PLANES, RANGE, RESORT, RIDE, areaSpec, type AreaId, type HeartId, type LetterId } from '../../core/data/areas.ts'
import { FB_BUILDING, FB_FENCE, FB_PLAYERS, FB_SPECIES, MOVE, TOWER, type FenceKind, type Tag } from '../../core/data/frontBack.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { animalPriceM, flyerPriceM, loanMostM, lotPriceM, resortPriceM, tryAct } from '../../core/areas/acts.ts'
import { givenMasts } from '../../core/areas/net.ts'
import { herdMonth, starvesIn } from '../../core/areas/range.ts'
import { readIsle, type AreaReading, type IsleReading, type RangeReading } from '../../core/areas/reading.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import type { Wish } from '../../core/areas/wishes.ts'
import { PART_NAME, animalName } from '../../core/view/fbWords.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'
import { BROOD_CSS, lineHtml, yardChip, youngCard, youngTab } from './broodUi.ts'
import { parentSays } from './broodWords.ts'
import { ANIMAL_PLURAL, HEAD, HEART_SAYS, HELD_BY, KIND_SEEN, LETTER_FROM, LETTER_SAYS, SIGHT_NAME, VIEW_NAME, WILD_SAYS, WISH_SHORT, showsSay } from './areasWords.ts'

export type Tab = 'animals' | 'build' | 'range' | 'loop' | 'net' | 'young'
export type Tool =
  | { readonly kind: 'crate'; readonly key: number }
  | { readonly kind: 'pen'; readonly species: SpeciesId }
  | { readonly kind: 'building'; readonly what: 'yard' | 'station' }
  | { readonly kind: 'resort'; readonly moving?: number }
  | { readonly kind: 'move'; readonly id: number }
  | { readonly kind: 'range'; readonly id: number | null; readonly give: boolean }
  | { readonly kind: 'loop' }
  /** The cliffs' (R275): a mast for the net, a lookout to watch it from. */
  | { readonly kind: 'mast' }
  | { readonly kind: 'lookout'; readonly moving?: number }
export type Inspect = { readonly kind: 'pen' | 'range' | 'resort' | 'building' | 'flyer' | 'mast' | 'lookout' | 'young'; readonly id: number } | { readonly kind: 'loop' } | { readonly kind: 'heart'; readonly key: string }

/** What a tower at this pen's front would see: the kind it could be themed on, whom, and the guests that brings. */
function towerSees(isle: Isle, area: HeartId, id: number): { readonly tag: Tag | null; readonly names: readonly string[]; readonly guests: number } {
  const out = tryAct({ ...isle, cashM: TOWER.priceM[0] + 1 }, { do: 'site', area, action: { type: 'tower', id } })
  if (!out.ok) {
    const pens = areaOf(isle, area)?.site.pens ?? [], own = pens.find((p) => p.id === id), at = own ? penEnds(own).front : -1
    const near = pens.filter((p) => { const f = penEnds(p).front; return at >= 0 && f >= 0 && Math.max(Math.abs(xOf(f) - xOf(at)), Math.abs(yOf(f) - yOf(at))) <= TOWER.view[0] })
    return { tag: null, names: near.map((p) => p.name), guests: 0 }
  }
  const now = readIsle(out.isle), site = now.areas.find((a) => a.area.id === area)!.site
  const t = site.towers.find((q) => q.pen === id)
  const names = (t?.animals ?? []).flatMap((n) => site.pens.filter((p) => p.pen.id === n).map((p) => p.pen.name))
  return { tag: t?.tag ?? null, names, guests: Math.round(now.wanted - readIsle(isle).wanted) }
}

export interface UiModel {
  readonly isle: Isle
  readonly reading: IsleReading
  readonly active: HeartId
  /** The whole island is in view, not one area's ground. */
  readonly whole: boolean
  readonly tab: Tab
  readonly tool: Tool | null
  readonly inspect: Inspect | null
  readonly speed: number
  readonly wishes: readonly Wish[]
  readonly line: { readonly who: HeartId | null; readonly text: string } | null
  /** The hand's words at the pointer. */
  readonly tip: { readonly x: number; readonly y: number; /** Pixels to the right of the pointer it stands, clear of what is held. */ readonly off: number; readonly lines: readonly string[]; readonly bad: boolean } | null
  readonly hoverArea: AreaId | null
  readonly floats: readonly { readonly x: number; readonly y: number; readonly text: string; readonly good: boolean; readonly age: number }[]
  readonly toScreen: (x: number, z: number, y?: number) => { x: number; y: number }
  /** Where a pen's animal stands, island metres. */
  readonly cashShown: number
  /** The pteranodon the view follows. */
  readonly watching: number | null
}

export interface UiHandlers {
  tab(t: Tab): void
  hold(t: Tool | null): void
  speed(n: number): void
  whole(): void
  enter(id: AreaId): void
  buy(id: AreaId): void
  close(): void
  act(name: string, data: DOMStringMap): void
  line(): void
  /** The wheel turned over a sign that stands on the ground: the view's, as on the ground beside it. */
  wheel(e: WheelEvent): void
}

const CSS = `
.ar{position:fixed;inset:0;pointer-events:none;z-index:3;color:#123849;font:14px/1.35 system-ui,sans-serif;user-select:none;-webkit-user-select:none;--ink:#123849;--stock:#fff5d5;--gold:#ffb928;--bad:#b3261e;--good:#007b4f}
.ar [hidden]{display:none!important}
.ar .p{position:absolute;pointer-events:auto;background:var(--stock);border:2px solid var(--ink);border-radius:9px;box-shadow:2px 3px 0 #0326334d}
.ar button{font:inherit;color:var(--ink);background:#fffaea;border:1.5px solid #12384933;border-radius:7px;cursor:pointer;padding:3px 8px;font-weight:700}
.ar button:hover:not(:disabled){border-color:var(--gold);background:#fff}
.ar button:disabled{opacity:.42;cursor:default}
.ar button.on{background:var(--gold);border-color:var(--ink)}
.ar svg{display:block;width:100%;height:100%}
.ar .n{font-variant-numeric:tabular-nums}
.ar .bad{color:var(--bad)}.ar .good{color:var(--good)}.ar .dim{color:#123849a6}
.ar .letter{top:8px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:5px 14px 6px 7px;white-space:nowrap}
.ar .letter .seal{width:44px;height:44px;flex:none}
.ar .letter b{font:700 17px Georgia,serif}
.ar .letter .hold{font-weight:600;font-size:13px}
.ar .letter .hold.beds,.ar .letter .hold.seats{color:var(--bad)}
.ar .letter .by{font:800 13px Arial,sans-serif;text-align:center;border-left:2px solid #12384933;padding-left:10px;line-height:1.1}
.ar .letter .by b{display:block;font:800 20px Georgia,serif}
.ar .cash{top:8px;right:8px;padding:6px 10px 7px;min-width:196px}
.ar .cash .m{font-size:23px;font-weight:800;text-align:right}
.ar .cash .net{text-align:right;font-weight:700;font-size:13px;margin-top:-2px}
.ar .cash .t{display:flex;align-items:center;gap:7px;margin-top:4px}
.ar .cash .t b{white-space:nowrap}
.ar .cash .bar{flex:1;height:7px;border-radius:4px;background:#12384926;overflow:hidden}
.ar .cash .bar i{display:block;height:100%;background:var(--gold)}
.ar .cash .loan{display:flex;align-items:center;gap:4px;margin-top:6px;font-size:12.5px}.ar .cash .loan span{flex:1}.ar .cash .loan button{padding:1px 9px;font-weight:800}
.ar .cash .sp{display:flex;gap:4px;margin-top:6px}
.ar .cash .sp button{flex:1;padding:3px 0;font-size:12px;letter-spacing:-1px}
.ar .home{top:8px;left:8px;display:flex;gap:6px;padding:5px;align-items:center}
.ar .home button{display:flex;align-items:center;gap:6px;height:34px}
.ar .home .ic{width:24px;height:24px}
.ar .home b{padding:0 8px 0 4px;font:700 17px Georgia,serif;white-space:nowrap}
.ar .tools{top:62px;left:8px;width:214px;padding:7px;display:flex;flex-direction:column;gap:5px;max-height:calc(100% - 150px);overflow:auto;scrollbar-width:thin}
.ar .tabs{display:flex;gap:4px}
.ar .tabs button{flex:1 1 auto;padding:4px 3px;font-size:12px;letter-spacing:-.3px}
.ar .tile{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:3px 7px 3px 4px;min-height:34px}
.ar .tile .ic{width:28px;height:28px;flex:none}
.ar .tile span{flex:1;min-width:0}
.ar .tile .pr{flex:none;font-weight:600;color:#123849a6;font-size:13px}
.ar .tile.on .pr{color:var(--ink)}
.ar .tile.poor{opacity:.62}.ar .tile.poor .pr{color:var(--bad)}
.ar .crates{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ar .crates .tile{padding-right:3px;font-size:13px;gap:5px;overflow:hidden}
.ar .crates .tile .ic{width:26px;height:26px}
.ar .crates .tile span{overflow:hidden;text-overflow:ellipsis}
.ar .sub{font-size:12px;font-weight:800;color:#136372;margin:3px 2px 0}
.ar kbd{font:700 11px system-ui;border:1.5px solid var(--ink);border-radius:4px;padding:0 5px;margin-left:auto}
.ar .say{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:9px;align-items:flex-end;pointer-events:auto;max-width:min(660px,calc(100% - 420px));cursor:pointer}
.ar .say .face{width:56px;height:56px;flex:none;border-radius:50%;overflow:hidden}
.ar .say .badge{width:52px;height:52px;flex:none;border-radius:50%;background:var(--gold);border:2.5px solid var(--ink);padding:8px;box-sizing:border-box}
.ar .say .t{background:var(--stock);border:2px solid var(--ink);border-radius:14px;padding:8px 14px;font-weight:600;font-size:15px;box-shadow:2px 3px 0 #0326334d;margin-bottom:5px;text-wrap:balance}
.ar .say .t b{display:block;font:700 13px Georgia,serif;color:#136372}
.ar .wish{right:8px;top:180px;width:228px;padding:7px 9px;display:flex;flex-direction:column;gap:7px}
.ar .wish .w{display:flex;gap:7px;align-items:center;font-size:13px;line-height:1.25}
.ar .wish .w .ic{width:28px;height:28px;flex:none}
.ar .wish .w>span{flex:1}
.ar .wish .w small{display:block;font:700 12px Georgia,serif;color:#136372}
.ar .wish .w em{font-style:normal;font-weight:800;color:var(--good);white-space:nowrap}
/* The page's own .card (index.html) stands in the middle of the window by a transform: here a card stands beside its thing. */
.ar .card{transform:none;width:246px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;z-index:4}
.ar .card .h{display:flex;align-items:center;gap:8px}
.ar .card .h .ic{width:36px;height:36px;flex:none}
.ar .card .h b{flex:1;font:700 16px Georgia,serif}
.ar .card .h input{flex:1;min-width:0;font:700 16px system-ui;padding:2px 6px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink);text-transform:uppercase}
.ar .card .x{border:0;background:none;padding:0 4px}
.ar .card .r{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ar .card .r>span{flex:1}
.ar .card .stars{font-size:18px;letter-spacing:1px;color:#507883;flex:none!important}
.ar .card .stars i{font-style:normal;color:#ffca28;-webkit-text-stroke:1px #123849}
.ar .card .coat{width:20px;height:20px;padding:0;border-radius:50%;border:2px solid var(--ink)}
.ar .card .coat.on{outline:3px solid var(--gold)}
.ar .tip{position:absolute;pointer-events:none;background:var(--stock);border:2px solid var(--ink);border-left:6px solid var(--gold);border-radius:7px;padding:4px 9px;font-weight:600;white-space:nowrap;box-shadow:2px 3px 0 #0326334d;z-index:5}
.ar .tip.no{border-left-color:#ed4034}
.ar .tip div:first-child{font-weight:800}
.ar .chips{position:absolute;inset:0}
.ar .chip{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:5px;background:var(--stock);border:2px solid var(--ink);border-radius:6px;padding:1px 7px;font-weight:700;font-size:13px;white-space:nowrap;box-shadow:1px 2px 0 #0326334d;pointer-events:auto;cursor:pointer}
.ar .chip .ic{width:20px;height:20px}
.ar .chip.warn{border-color:var(--bad);color:var(--bad)}
.ar .area{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:auto;cursor:pointer;text-align:center}
.ar .area .nm{background:var(--stock);border:2px solid var(--ink);border-radius:8px;padding:2px 11px 3px;font:700 16px Georgia,serif;box-shadow:2px 3px 0 #0326334d}
.ar .area .nm small{display:block;font:700 13px system-ui;line-height:1.25}
.ar .area.wild .nm{background:#ffffffb8;border-color:#12384966;color:#123849b0;font-size:13px;padding:0 8px;box-shadow:none}
.ar .area:hover .nm{border-color:var(--gold)}
.ar .area button{background:var(--gold);border:2px solid var(--ink);box-shadow:1px 2px 0 #0326334d;font-size:15px}
.ar .float{position:absolute;transform:translate(-50%,-50%);font:900 18px system-ui;color:#fff;background:var(--bad);border-radius:7px;padding:1px 9px;white-space:nowrap}
.ar .float.good{background:var(--good)}
.ar .acct{right:8px;bottom:56px;width:300px;padding:8px 10px}
.ar .acct table{border-collapse:collapse;width:100%}.ar .acct td{padding:1px 2px}.ar .acct td.n{text-align:right}
.ar .acct tr.sum td{border-top:1.5px solid var(--ink);font-weight:800}
`

const ISLAND = `<svg viewBox="0 0 32 32"><path d="M2 20Q5 11 14 9T29 14Q32 21 22 25T4 25Z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M9 17l5 3 6-4 5 2" fill="none" stroke="#fff5d5" stroke-width="2.4"/><circle cx="20" cy="13" r="2.6" fill="#ed4034"/></svg>`
const FENCE = `<svg viewBox="0 0 32 32"><path d="M3 11l13-7 13 7v11l-13 7-13-7z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M3 15l13 7 13-7M3 20l13 7 13-7M16 20v9M9 17v8M23 17v8" fill="none" stroke="#fff5d5" stroke-width="2.2"/></svg>`
const LOOP = `<svg viewBox="0 0 32 32"><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#123849" stroke-width="7" stroke-linecap="round"/><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#ffe2ad" stroke-width="4" stroke-linecap="round"/><circle cx="9" cy="27" r="3" fill="#ed4034"/><circle cx="14" cy="27" r="3" fill="#2ec4c7"/></svg>`
const EGG = `<svg viewBox="0 0 32 32"><path d="M3 24Q7 18 16 18t13 6q-3 6-13 6T3 24Z" fill="#edb635" stroke="#123849" stroke-width="2"/><path d="M16 3q8 7 8 14t-8 8-8-8 8-14Z" fill="#fff5d5" stroke="#123849" stroke-width="2"/><circle cx="13" cy="13" r="2" fill="#ac44b7"/><circle cx="19" cy="17" r="2.4" fill="#ac44b7"/><circle cx="14" cy="20" r="1.5" fill="#ac44b7"/><path d="M4 25q12-4 24 0" fill="none" stroke="#123849" stroke-width="1.6"/></svg>`
const HERO: Readonly<Record<HeartId, string>> = { landing: buildIcon('resort'), stables: buildIcon('stable'), safari: buildIcon('track'), aviary: NET_ICON, hatchery: EGG }
const PARTY: Readonly<Record<LetterId, () => string>> = { council: councilSeal, tourism: () => seal('tourism' as Party), investors: () => seal('investors' as Party), airline: () => seal('underwriters' as Party) }
const TURN = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12a8 8 0 1 1 3 6" fill="none" stroke="#123849" stroke-width="2.6"/><path d="M3 21l3-5 4 4z" fill="#123849"/></svg>`

const names = (species: SpeciesId): string => animalName(species)
const head = (species: SpeciesId, coat?: string): string => animalHead(species, coat ?? null)
const sameTool = (a: Tool | null, b: Tool): boolean => JSON.stringify(a) === JSON.stringify(b)

export interface AreasUi { draw(m: UiModel): void; readonly el: HTMLElement; dispose(): void }

export function mountAreasUi(host: HTMLElement, on: UiHandlers): AreasUi {
  const el = document.createElement('div')
  el.className = 'ar'
  const style = document.createElement('style')
  style.textContent = CSS + BROOD_CSS
  el.append(style)
  host.append(el)
  const panel = (cls: string): HTMLDivElement => { const p = document.createElement('div'); p.className = cls; el.append(p); return p }
  const chips = panel('chips'), home = panel('p home'), tools = panel('p tools'), letter = panel('p letter'), cash = panel('p cash'), wish = panel('p wish'), say = panel('say'), card = panel('p card'), acct = panel('p acct'), tip = panel('tip')
  acct.hidden = true
  let acctOpen = false
  const htmls = new Map<HTMLElement, string>()
  const set = (p: HTMLElement, html: string): void => { if (htmls.get(p) !== html) { htmls.set(p, html); p.innerHTML = html } }
  const hidden = (p: HTMLElement, h: boolean): void => { if (p.hidden !== h) p.hidden = h }

  el.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-a]') : null
    if (!t || (t instanceof HTMLButtonElement && t.disabled)) return
    const d = t.dataset, a = d.a!
    if (a === 'tab') return on.tab(d.v as Tab)
    if (a === 'hold') return on.hold(JSON.parse(d.v!) as Tool)
    if (a === 'speed') return on.speed(Number(d.v))
    if (a === 'whole') return on.whole()
    if (a === 'enter') return on.enter(d.v as AreaId)
    if (a === 'buy') return on.buy(d.v as AreaId)
    if (a === 'x') return on.close()
    if (a === 'say') return on.line()
    if (a === 'acct') { acctOpen = !acctOpen; return }
    on.act(a, d)
  })
  el.addEventListener('change', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return
    const { pen, flyer, young } = e.target.dataset, v = e.target.value
    if (pen) on.act(flyer ? 'nameFlyer' : 'name', { pen, v } as unknown as DOMStringMap)
    else if (young) on.act('nameYoung', { id: young, v } as unknown as DOMStringMap)
  })
  el.addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement) { e.stopPropagation(); if (e.key === 'Enter') e.target.blur() } })
  // A press on a panel is no press on the ground.
  for (const kind of ['pointerdown', 'wheel'] as const) el.addEventListener(kind, (e) => { if ((e.target as Element).closest('.p,.chip,.area,.say')) e.stopPropagation() })

  el.addEventListener('wheel', (e) => { if ((e.target as Element).closest('.chip,.area')) on.wheel(e) }, { passive: false })

  const tile = (t: Tool, icon: string, name: string, priceM: number | null, m: UiModel, cls = ''): string =>
    `<button class="tile ${cls}${sameTool(m.tool, t) ? ' on' : ''}${priceM !== null && priceM > m.isle.cashM ? ' poor' : ''}" data-a="hold" data-v='${JSON.stringify(t)}' title="${esc(name)}"><div class="ic">${icon}</div><span>${esc(name)}</span>${priceM === null ? '' : `<span class="pr n">$${priceM.toFixed(0)}M</span>`}</button>`

  const drawTools = (m: UiModel): void => {
    hidden(tools, m.whole)
    if (m.whole) return
    const a = m.reading.areas.find((x) => x.area.id === m.active)
    if (!a) return hidden(tools, true)
    const has: [Tab, string][] = [['animals', 'Animals'], ['build', 'Build'], ['range', 'Range'], ...(m.active === 'stables' ? [['loop', 'Loop'] as [Tab, string]] : []), ...(a.sky ? [['net', 'Net'] as [Tab, string]] : []), ...(a.brood ? [['young', 'Young'] as [Tab, string]] : [])]
    let body = ''
    if (m.tab === 'animals') {
      if (m.isle.crates.length) body += `<div class="sub">${m.isle.crates.some((c) => c.at) ? 'In their crates' : 'Off the plane'}</div><div class="crates">${m.isle.crates.map((c) => `<button class="tile${m.tool?.kind === 'crate' && m.tool.key === c.key ? ' on' : ''}" data-a="hold" data-v='${JSON.stringify({ kind: 'crate', key: c.key })}' title="${esc(names(c.species))}"><div class="ic">${head(c.species, c.coat)}</div><span>${esc(c.name)}</span></button>`).join('')}</div>`
      body += (m.isle.crates.length ? '<div class="sub">New animals</div>' : '') + (Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => tile({ kind: 'pen', species: s }, head(s), names(s), animalPriceM(m.isle, s), m)).join('')
    } else if (m.tab === 'build') {
      body = tile({ kind: 'resort' }, buildIcon('resort'), 'Resort', resortPriceM(m.isle), m) + tile({ kind: 'building', what: 'yard' }, icons.lab, PART_NAME.yard, FB_BUILDING.yard.priceM, m) + tile({ kind: 'building', what: 'station' }, icons.station ?? icons.lab, PART_NAME.station, FB_BUILDING.station.priceM, m)
      const next = PLANES.bigger[m.isle.planes]
      if (next) body += `<button class="tile" data-a="planes" ${next.priceM > m.isle.cashM ? 'disabled' : ''}><div class="ic">${buildIcon('runway')}</div><span>Larger planes <span class="dim">${next.seats} seats</span></span><span class="pr n">$${next.priceM}M</span></button>`
    } else if (m.tab === 'range') {
      body = tile({ kind: 'range', id: null, give: false }, FENCE, 'Fence new range', null, m)
      for (const r of a.ranges) {
        body += `<div class="sub">${r.jeeps ? 'Jeep range' : 'Range'}, ${r.land.cells} squares</div>` + tile({ kind: 'range', id: r.range.id, give: false }, FENCE, 'Fence more', null, m) +
          LOTS.map((l) => { const p = lotPriceM(l.kind); const lives = isHunterKind(l.kind) ? r.range.pack : r.range.prey; const hungry = isHunterKind(l.kind) && (starvesIn({ ...r.range, pack: { kind: l.kind, n: (r.range.pack?.n ?? 0) + l.heads } }, r.land) ?? 12) < 2; return `<button class="tile" data-a="lot" data-range="${r.range.id}" data-kind="${l.kind}" ${p > m.isle.cashM || (lives && lives.kind !== l.kind) ? 'disabled' : ''}><div class="ic">${head(l.kind)}</div><span>${l.heads} ${esc(ANIMAL_PLURAL[l.kind] ?? l.kind)}${hungry ? '<br><span class="bad">Too little to eat</span>' : ''}</span><span class="pr n">$${p.toFixed(0)}M</span></button>` }).join('')
      }
    } else if (m.tab === 'net' && a.sky) {
      body = netTools(m, a)
    } else if (m.tab === 'young') {
      if (a.brood) body = youngTab(a)
    } else {
      body = tile({ kind: 'loop' }, LOOP, a.ride ? 'Draw it again' : 'Draw a loop', null, m)
      if (a.ride) body += rideRows(a)
    }
    const turns = m.tool && ['crate', 'pen', 'building', 'resort', 'move', 'lookout'].includes(m.tool.kind)
    set(tools, `<div class="tabs">${has.map(([v, n]) => `<button data-a="tab" data-v="${v}" class="${m.tab === v ? 'on' : ''}">${n}</button>`).join('')}</div>${body}${turns ? `<button class="tile turn" data-a="turn"><div class="ic">${TURN}</div><span>Turn it</span><kbd>R</kbd></button>` : ''}`)
  }

  const netRows = (a: AreaReading): string => {
    const s = a.sky!, n = a.area.sky!.flyers.length
    return `<div class="n">${s.cells.length} squares under it. Room for ${s.room}, and ${n} ${n === 1 ? 'flies' : 'fly'}.</div>` +
      (s.shows.length ? `<div class="n">${Math.round(s.wanted)} guests a month see them ${showsSay(s.shows)}.</div>` : `<div class="bad">${a.area.sky!.lookouts.length ? 'No lookout sees them.' : 'Nobody can see them yet.'}</div>`) +
      (s.lookouts.length && s.seen < 0.995 ? `<div class="dim">The lookouts see ${Math.round(s.seen * 100)}% of the net.</div>` : '')
  }
  const netTools = (m: UiModel, a: AreaReading): string => {
    const sky = a.area.sky!, full = sky.flyers.length >= a.sky!.room, p = flyerPriceM(m.isle)
    return tile({ kind: 'mast' }, MAST_ICON, 'Mast', NET.mastM, m) + tile({ kind: 'lookout' }, LOOKOUT_ICON, 'Lookout', NET.lookoutM, m) +
      `<button class="tile${p > m.isle.cashM ? ' poor' : ''}" data-a="flyer" ${full || p > m.isle.cashM ? 'disabled' : ''}><div class="ic">${flyerHead()}</div><span>Pteranodon${full ? '<br><span class="bad">No room under the net</span>' : ''}</span><span class="pr n">$${p}M</span></button>` +
      netRows(a) + `<div class="crates">${sky.flyers.map((f) => `<button class="tile${m.inspect?.kind === 'flyer' && m.inspect.id === f.id ? ' on' : ''}" data-a="inspect" data-kind="flyer" data-id="${f.id}"><div class="ic">${flyerHead(f.coat)}</div><span>${esc(f.name)}</span></button>`).join('')}</div>`
  }

  const rideRows = (a: AreaReading): string => {
    const r = a.ride!
    return `<div class="sub">${Math.round(Math.min(r.wanted, r.saddles))} riders a month</div><div>${Math.round(r.wanted)} want to ride. ${r.saddled.length} ${r.saddled.length === 1 ? 'animal carries' : 'animals carry'} ${r.saddles}.</div><div class="dim">Passes ${r.sights.length ? r.sights.map((s) => SIGHT_NAME[s.sight]).join(', ') : 'nothing'}.${r.crossings ? ` Crossed ${r.crossings} times.` : ''}</div>`
  }

  const drawLetter = (m: UiModel): void => {
    const l = LETTERS[m.isle.letter.open], r = m.reading
    const now = Math.round(m.isle.guests)
    if (!l) { set(letter, `<div class="seal">${councilSeal()}</div><div><b><span class="n">${now}</span> guests in beds</b><div class="hold ${r.heldBy}">${esc(HELD_BY(r))}</div></div>`); return }
    const by = Math.ceil((m.isle.letter.by - m.isle.day) / CLOCK.days)
    set(letter, `<div class="seal">${PARTY[l.id]()}</div><div><b>${esc(LETTER_FROM[l.id])}: <span class="n">${now}</span> of ${l.ask} guests in beds</b><div class="hold ${r.heldBy}">${esc(HELD_BY(r))}</div></div><div class="by">MONTHS<b class="n ${by <= 1 ? 'bad' : ''}">${by}</b></div>`)
    letter.title = LETTER_SAYS[l.id]
  }

  const drawCash = (m: UiModel): void => {
    const net = m.reading.takesM - m.reading.costsM
    const month = Math.floor(m.isle.day / CLOCK.days) + 1, into = (m.isle.day % CLOCK.days) / CLOCK.days
    const sp = ['❚❚', '▶', '▶▶', '▶▶▶']
    set(cash, `<div class="m n ${m.isle.cashM < 0 ? 'bad' : ''}">${money(m.cashShown)}</div><div class="net n ${net < 0 ? 'bad' : 'good'}" data-a="acct" style="cursor:pointer" title="What each area brings and costs">${moneyDelta(net)} a month</div><div class="t"><b>Month ${month}</b><div class="bar"><i style="width:${Math.round(into * 60) / 0.6}%"></i></div></div><div class="sp">${sp.map((s, i) => `<button data-a="speed" data-v="${i}" class="${m.speed === i ? 'on' : ''}" aria-label="${['Pause', 'Slow', 'Fast', 'Fastest'][i]}">${s}</button>`).join('')}</div>` +
      `<div class="loan"><span title="${`${moneyDelta(-LOAN.stepM * LOAN.monthShare)} a month for each $${LOAN.stepM}M`}">Bank loan <b class="n">$${m.isle.loanM}M</b></span><button data-a="loan" data-v="0" ${m.isle.loanM < LOAN.stepM || m.isle.cashM < LOAN.stepM ? 'disabled' : ''} title="Pay back $${LOAN.stepM}M" aria-label="Pay back">−</button><button data-a="loan" data-v="1" ${m.isle.loanM >= loanMostM(m.isle) ? 'disabled' : ''} title="Borrow $${LOAN.stepM}M" aria-label="Borrow">+</button></div>`)
  }

  const drawAcct = (m: UiModel): void => {
    hidden(acct, !acctOpen)
    if (!acctOpen) return
    const r = m.reading
    const row = (name: string, inM: number, outM: number, extra = ''): string => `<tr class="${extra}"><td>${name}</td><td class="n good">${inM ? `+${inM.toFixed(1)}` : ''}</td><td class="n bad">${outM ? `-${outM.toFixed(1)}` : ''}</td><td class="n"><b>${moneyDelta(inM - outM).replace('$', '').replace('M', '')}</b></td></tr>`
    set(acct, `<b>A month, $M</b><table><tr class="dim"><td></td><td class="n">brings</td><td class="n">costs</td><td></td></tr>${r.areas.map((a) => row(`${areaSpec(a.area.id).name}, ${Math.round(a.guests)} guests`, a.takesM, a.costsM)).join('')}${row('The lease', 0, r.leaseM)}${m.isle.loanM ? row('The bank', 0, m.isle.loanM * LOAN.monthShare) : ''}${row('In all', r.takesM, r.costsM, 'sum')}</table>`)
  }

  const drawWishes = (m: UiModel): void => {
    const shown = m.whole ? m.wishes : m.wishes.filter((w) => w.heart === m.active)
    hidden(wish, shown.length === 0)
    set(wish, shown.map((w) => `<div class="w" data-a="wish" data-v="${w.heart}" style="cursor:pointer"><div class="ic">${HERO[w.heart]}</div><span><small>${HEAD[w.heart]}</small>${esc(WISH_SHORT[w.id])}${w.need === null ? '' : `: <b class="n">${Math.floor(w.have ?? 0)} of ${w.need}</b>`}</span><em class="n">+$${w.paysM}M</em></div>`).join(''))
  }

  const drawHome = (m: UiModel): void => {
    set(home, m.whole ? `<div class="ic" style="padding-left:6px">${ISLAND}</div><b>The island</b>` : `<button data-a="whole"><div class="ic">${ISLAND}</div>Island</button><b>${esc(areaSpec(m.active).name)}</b>`)
  }

  const drawSay = (m: UiModel): void => {
    hidden(say, m.line === null)
    if (!m.line) return
    set(say, `${m.line.who ? `<div class="badge">${HERO[m.line.who]}</div>` : `<div class="face">${faces.neutral}</div>`}<div class="t" data-a="say">${m.line.who ? `<b>${HEAD[m.line.who]}</b>` : ''}${esc(m.line.text)}</div>`)
  }

  // ---------------------------------------------------------------- what stands over the ground

  const live = new Map<string, HTMLElement>()
  let seen = new Set<string>()
  const pin = (key: string, cls: string, html: string, at: { x: number; y: number }, attrs: Readonly<Record<string, string>> = {}): void => {
    seen.add(key)
    let e = live.get(key)
    if (!e) { e = document.createElement('div'); chips.append(e); live.set(key, e) }
    if (e.className !== cls) e.className = cls
    set(e, html)
    for (const [k, v] of Object.entries(attrs)) if (e.dataset[k] !== v) e.dataset[k] = v
    const left = `${Math.round(at.x)}px`, top = `${Math.round(at.y)}px`
    if (e.style.left !== left) e.style.left = left
    if (e.style.top !== top) e.style.top = top
  }
  const drawPins = (m: UiModel): void => {
    seen = new Set()
    if (m.whole) {
      for (const a of AREAS) {
        const ours = m.reading.areas.find((x) => x.area.id === a.id)
        const sale = a.priceM !== null && !ours
        // Every heart stands in the north of its site: the words lie below the middle, and cover none.
        const low = ours || sale ? 110 : 0, at = m.toScreen(a.x + 360 + low, a.z + 240 + low)
        // Its words stay while the pointer is on its label or its button: they must not jump away from a click.
        const over = m.hoverArea === a.id || (live.get(`area:${a.id}`)?.matches(':hover') ?? false)
        const net = ours ? ours.takesM - ours.costsM : 0
        const text = ours ? `<small class="n">${Math.round(ours.guests * Math.min(1, m.isle.guests / Math.max(1, m.reading.guests)))} guests <span class="${net < 0 ? 'bad' : 'good'}">${moneyDelta(net)}</span></small>${over ? `<small class="dim">${esc(roadSays(ours))}</small>` : ''}` : sale && over ? `<small style="max-width:230px">${esc(HEART_SAYS[a.id as HeartId])}</small>` : ''
        pin(`area:${a.id}`, `area${!ours && !sale ? ' wild' : ''}`, `<div class="nm" data-a="enter" data-v="${a.id}" title="${ours || sale ? '' : WILD_SAYS[a.id as keyof typeof WILD_SAYS]}">${esc(a.name)}${text}</div>${sale ? `<button data-a="buy" data-v="${a.id}" ${a.priceM! > m.isle.cashM ? 'disabled' : ''}>Buy it, $${a.priceM}M</button>` : ''}`, { x: at.x, y: at.y - (sale ? 0 : 6) })
      }
    } else {
      const a = m.reading.areas.find((x) => x.area.id === m.active), s = areaSpec(m.active)
      const on3 = (x: number, z: number, y = 0): { x: number; y: number } => m.toScreen(s.x + x, s.z + z, y)
      if (a) {
        for (const r of a.resorts) {
          const c = r.resort.corner, k = r.resort.side / 2
          const p = on3(((c % 30) + k) * 24, (Math.floor(c / 30) + k) * 24, 44)
          const full = m.reading.heldBy === 'beds'
          // A resort says something only while it has something to say: rooms nobody takes, no path, or no room left.
          if (!full && !r.loud && r.joined) continue
          pin(`resort:${r.resort.id}`, `chip${r.loud || !r.joined ? ' warn' : ''}`, `<div class="ic">${buildIcon('resort')}</div><span class="n">${r.joined ? `${r.rooms}${r.rooms < r.beds ? ` of ${r.beds}` : ''} rooms${full && !r.loud ? ', full' : ''}${r.loud === 'strip' ? ': the planes' : r.loud === 'guns' ? ': the guns' : ''}` : 'No path to it'}</span>`, p, { a: 'inspect', kind: 'resort', id: String(r.resort.id) })
        }
        for (const r of a.ranges) {
          const c = r.ground.cells
          const x = c.reduce((n, q) => n + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin(`range:${r.range.id}`, `chip${r.starvesIn !== null && r.starvesIn < 4 ? ' warn' : ''}`, rangeChip(r), on3(x * 24, z * 24 + 14, 16), { a: 'inspect', kind: 'range', id: String(r.range.id) })
        }
        const yard = a.brood && yardChip(a)
        if (yard) pin('yard', `chip${yard.warn ? ' warn' : ''}`, `<div class="ic">${EGG}</div>${yard.html}`, on3(14.5 * 24, 7.4 * 24, 12), { a: 'tab', v: 'young' })
        if (a.sky) {
          const c = a.sky.cells, n = Math.round(a.sky.wanted * a.comfort * a.road), x = c.reduce((t, q) => t + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin('sky', `chip${a.sky.wanted > 0 ? '' : ' warn'}`, `<div class="ic">${flyerHead()}</div><span class="n">${a.sky.wanted > 0 ? `${n} come to see them` : 'Nobody can see them'}</span>`, on3(x * 24, z * 24, 64), { a: 'tab', v: 'net' })
          for (const l of a.sky.lookouts) if (l.under || !l.sees.length) { const q = l.lookout.corner; pin(`deck:${l.lookout.id}`, 'chip warn', `<span>${l.under ? 'Under the net: they see rope' : 'Sees none of the net'}</span>`, on3(((q % 30) + 1) * 24, (Math.floor(q / 30) + 1) * 24, 30), { a: 'inspect', kind: 'lookout', id: String(l.lookout.id) }) }
        }
        if (a.ride) {
          const n = Math.round(Math.min(a.ride.wanted, a.ride.saddles) * a.comfort * a.road)
          const g = a.area.ride![0]!
          pin('ride', `chip${a.ride.crossings ? ' warn' : ''}`, `<div class="ic">${LOOP}</div><span class="n">${n} riders${a.ride.saddles < a.ride.wanted - 1 ? ', no more saddles' : ''}</span>`, on3(((g % 30) + 2) * 24, (Math.floor(g / 30) - 1) * 24, 10), { a: 'inspect', kind: 'loop', id: '0' })
        }
      }
    }
    m.floats.forEach((f, i) => pin(`float:${i}`, `float${f.good ? ' good' : ''}`, esc(f.text), { x: f.x, y: f.y - f.age * 26 }))
    for (const [k, e] of live) if (!seen.has(k)) { e.remove(); live.delete(k); htmls.delete(e) }
  }
  const roadSays = (a: AreaReading): string => (a.road >= 0.985 ? 'They sleep here.' : `${Math.round((1 - a.road) * 100)}% stay away: it is far from their beds.`)

  const arrow = (n: number): string => (n > 0 ? '<span class="good">▲</span>' : n < 0 ? '<span class="bad">▼</span>' : '')
  const rangeChip = (r: RangeReading): string => {
    if (!r.range.prey && !r.range.pack) return `<div class="ic">${FENCE}</div><span>Empty: feeds ${r.land.feeds}</span>`
    const n = herdMonth(r.range.prey, r.range.pack, r.land)
    const one = (k: PreyKind | HunterKind, now: number, next: number): string => `<div class="ic">${head(k)}</div><span class="n">${now}${arrow(next - now)}</span>`
    return `${r.range.prey ? one(r.range.prey.kind, r.range.prey.n, n.prey) : ''}${r.range.pack ? one(r.range.pack.kind, r.range.pack.n, n.hunters) : ''}`
  }

  // ---------------------------------------------------------------- the card beside a thing

  const drawCard = (m: UiModel): void => {
    const a = m.reading.areas.find((x) => x.area.id === m.active), i = m.inspect
    const s = areaSpec(m.active)
    let html = '', at: { x: number; y: number } | null = null
    const x = '<button class="x" data-a="x" aria-label="Close">✕</button>'
    if (a && i && !m.whole) {
      const place = (cx: number, cz: number): void => { at = m.toScreen(s.x + cx * 24, s.z + cz * 24) }
      if (i.kind === 'pen') {
        const p = a.site.pens.find((q) => q.pen.id === i.id), row = a.pens.find((q) => q.pen === i.id)
        if (p && row) {
          const side = FB_SPECIES[p.pen.species].side
          place((p.pen.corner % 30) + side, Math.floor(p.pen.corner / 30))
          const why = p.lack === 'path' ? 'No path to its front.' : p.lack === 'bowl' ? 'No keeper yard feeds it: too far by the lane.' : p.lack === 'eye' ? 'Guests see the works from its front.' : ''
          const t = a.site.towers.find((q) => q.pen === i.id)
          const fence: FenceKind | null = p.pen.fence === 'wire' ? 'electric' : p.pen.fence === 'electric' ? 'moat' : null
          const saddle = a.ride?.saddled.includes(i.id)
          const sees = t ? null : towerSees(m.isle, a.area.id, i.id)
          html = `<div class="h"><div class="ic">${head(p.pen.species, p.pen.coat)}</div><input data-pen="${i.id}" maxlength="8" value="${esc(p.pen.name)}" aria-label="Name" spellcheck="false">${x}</div>` +
            `<div class="r"><span class="stars">${[0, 1, 2].map((k) => (k < p.stars ? '<i>★</i>' : '☆')).join('')}</span><span class="n">${row.guests.toFixed(0)} guests a month</span></div>` +
            (why ? `<div class="bad">${why}</div>` : '') + (row.dark ? '<div>Under the net: nothing gets out, and guests see half of it.</div>' : '') + (row.loud ? `<div class="bad">${row.loud === 'strip' ? 'The planes scare it off its front.' : 'The guns scare it off its front.'}</div>` : '') + (row.newCoat ? '<div class="good">Nobody has seen a coat like it: it draws as a first.</div>' : p.nth > 1 ? `<div class="dim">The ${p.nth === 2 ? 'second' : 'third or later'} ${names(p.pen.species)} here draws less.</div>` : '') + (a.brood ? parentSays(a, i.id).map(lineHtml).join('') : '') + (saddle ? '<div class="good">The grooms can saddle it.</div>' : '') +
            `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${p.pen.coat === c ? ' on' : ''}" data-a="paint" data-id="${i.id}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
            `<div class="r"><button data-a="move" data-id="${i.id}">Move $${MOVE.priceM}M</button><button data-a="cratePen" data-id="${i.id}" title="To stand in another area">Crate up $1M</button><button data-a="sell" data-id="${i.id}">Sell +$${(FB_SPECIES[p.pen.species].priceM * MOVE.sellShare).toFixed(0)}M</button></div>` +
            (fence ? `<div class="r"><button data-a="fence" data-id="${i.id}" data-v="${fence}" ${FB_FENCE[fence].priceM > m.isle.cashM ? 'disabled' : ''}>${fence === 'electric' ? 'Electric fence' : 'Moat'} $${FB_FENCE[fence].priceM - FB_FENCE[p.pen.fence].priceM}M</button><span class="dim">gets out less</span></div>` : '') +
            (t ? `<div class="dim">${t.tag ? `Its tower sees ${KIND_SEEN[t.tag]}: +${(t.guests / 18).toFixed(0)} guests` : 'Its tower sees no three that go together.'}</div>`
              : sees?.tag ? `<div class="r"><button data-a="tower" data-id="${i.id}" ${TOWER.priceM[0] > m.isle.cashM ? 'disabled' : ''}>Tower $${TOWER.priceM[0]}M</button><span class="good">sees ${KIND_SEEN[sees.tag]}: +${sees.guests} guests</span></div>` + `<div class="dim">${sees.names.map(esc).join(', ')}.</div>`
                : a.site.pens.length > 2 ? `<div class="dim">A tower here would see ${sees && sees.names.length > 1 ? `${sees.names.map(esc).join(' and ')}` : 'nobody else'}. It wants three that go together, their fronts within ${TOWER.view[0]} squares.</div>` : '')
        }
      } else if (i.kind === 'young' && a.brood) {
        place(17, 7)
        html = youngCard(a, i.id, x)
      } else if (i.kind === 'resort') {
        const r = a.resorts.find((q) => q.resort.id === i.id)
        if (r) {
          place((r.resort.corner % 30) + r.resort.side, Math.floor(r.resort.corner / 30))
          html = `<div class="h"><div class="ic">${buildIcon('resort')}</div><b>${r.resort.given ? 'The hotel' : 'Resort'}</b>${x}</div><div class="n">${r.rooms} rooms let of ${r.beds}, $${r.roomM.toFixed(2)}M each a month</div>` +
            (r.loud ? `<div class="bad">${r.loud === 'strip' ? 'The planes keep half of them away.' : 'The guns keep half of them away.'}</div>` : '') +
            `<div class="${r.views.length ? 'good' : 'dim'}">${r.views.length ? `Looks out on ${r.views.map(VIEW_NAME).join(', ')}.` : 'Looks out on nothing. Water, an animal or a herd before its door is worth more a room.'}</div>` +
            (r.resort.given ? '' : `<div class="r"><button data-a="moveResort" data-id="${i.id}">Move $1M</button><button data-a="pullDown" data-id="${i.id}">Pull down +$${RESORT.priceM / 2}M</button></div>`)
        }
      } else if (i.kind === 'range') {
        const r = a.ranges.find((q) => q.range.id === i.id)
        if (r) {
          const c = r.ground.cells
          place(Math.max(...c.map((q) => q % 30)) + 1, Math.min(...c.map((q) => Math.floor(q / 30))))
          const n = herdMonth(r.range.prey, r.range.pack, r.land)
          const pack = r.range.pack, prey = r.range.prey
          html = `<div class="h"><div class="ic">${FENCE}</div><b>${r.jeeps ? 'Jeep range' : 'Range'}</b>${x}</div><div class="n">${r.land.cells} squares feed ${r.land.feeds} small plant-eaters${r.land.water ? ', more for the water' : '. Water would feed more'}.</div>` +
            (prey ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(prey.kind)}</div><span class="n">${prey.n} of ${r.holds} it feeds</span><b class="n">${n.prey - prey.n >= 0 ? '+' : ''}${n.prey - prey.n}</b></div>` : '') +
            (pack ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(pack.kind)}</div><span class="n">${pack.n}</span><b class="n">${n.hunters - pack.n >= 0 ? '+' : ''}${n.hunters - pack.n}</b></div><div class="r"><span>Keep at most</span><button data-a="keep" data-id="${i.id}" data-v="${Math.max(0, r.keep - 1)}">−</button><b class="n">${r.range.keep ?? 'any'}</b><button data-a="keep" data-id="${i.id}" data-v="${r.keep + 1}">+</button></div><div class="dim">${r.range.keep === undefined || r.range.keep === null ? '' : `The rest are ${r.range.hunted ? 'shot' : a.ranges.some((q) => q.range.hunted) ? 'let into the hunted range beside it, or sold' : 'sold'}. `}${prey ? `The herd can feed ${r.suggests}.` : 'Nothing here for them to eat.'}</div>` : '') +
            (r.starvesIn !== null ? `<div class="bad">${r.starvesIn < 1 ? 'Some starve this month.' : `Some starve in ${r.starvesIn} months.`}</div>` : '') +
            (r.jeeps ? `<div class="r"><button data-a="hunt" data-id="${i.id}" data-v="0" class="${r.range.hunted ? '' : 'on'}">Jeep tours</button><button data-a="hunt" data-id="${i.id}" data-v="1" class="${r.range.hunted ? 'on' : ''}">Hunting</button></div>` : '<div class="dim">Guests look over the fence. Only the range at the jeep gate is driven.</div>') +
            `<div class="n">${Math.round(r.wanted)} guests a month${r.hunters ? `, ${r.hunters} of them to shoot` : ''}</div>` +
            (r.jeeps && r.land.cells < RANGE.roomCells ? `<div class="dim">A longer drive wants ${RANGE.roomCells} squares.</div>` : '') +
            `<div class="r"><button data-a="give" data-id="${i.id}">Give ground back</button><button data-a="openUp" data-id="${i.id}">Take it down</button></div>`
        }
      } else if (i.kind === 'flyer' && a.area.sky) {
        const f = a.area.sky.flyers.find((q) => q.id === i.id)
        if (f) {
          // It never keeps still, so its card does: beside the tools.
          at = { x: 236, y: 96 }
          html = `<div class="h"><div class="ic">${flyerHead(f.coat)}</div><input data-pen="${f.id}" data-flyer="1" maxlength="8" value="${esc(f.name)}" aria-label="Name" spellcheck="false">${x}</div>` +
            `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${f.coat === c ? ' on' : ''}" data-a="paintFlyer" data-id="${f.id}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
            `<div class="r"><button data-a="watch" data-id="${f.id}" class="${m.watching === f.id ? 'on' : ''}">${m.watching === f.id ? 'Stop watching' : 'Watch it fly'}</button><button data-a="sellFlyer" data-id="${f.id}">Sell +$${(NET.flyerM * NET.flyerBack).toFixed(0)}M</button></div>`
        }
      } else if (i.kind === 'mast' && a.area.sky?.masts.includes(i.id)) {
        place((i.id % 30) + 1, Math.floor(i.id / 30))
        const given = givenMasts(a.area.id).includes(i.id)
        html = `<div class="h"><div class="ic">${MAST_ICON}</div><b>Mast</b>${x}</div>${netRows(a)}` + (given ? '' : `<div class="r"><button data-a="unmast" data-id="${i.id}">Take it down +$${(NET.mastM * NET.mastBack).toFixed(0)}M</button></div>`)
      } else if (i.kind === 'lookout' && a.sky) {
        const l = a.sky.lookouts.find((q) => q.lookout.id === i.id)
        if (l) {
          place((l.lookout.corner % 30) + NET.lookoutSide, Math.floor(l.lookout.corner / 30))
          const twice = l.sees.length - l.fresh
          html = `<div class="h"><div class="ic">${LOOKOUT_ICON}</div><b>Lookout</b>${x}</div>` + (l.under ? '<div class="bad">The net hangs over it now. From here they see rope.</div>' : l.sees.length ? `<div class="n">Sees ${l.sees.length} of the ${a.sky.cells.length} squares of net${twice ? `, ${twice} of them seen from another lookout too` : ''}.</div>` : '<div class="bad">None of the net is in its view.</div>') +
            `<div class="r"><button data-a="moveLookout" data-id="${i.id}">Move $1M</button><button data-a="pullDown" data-id="${i.id}">Pull down +$${NET.lookoutM / 2}M</button></div>`
        }
      } else if (i.kind === 'loop' && a.ride) {
        const g = a.area.ride![0]!
        place((g % 30) + 4, Math.floor(g / 30))
        html = `<div class="h"><div class="ic">${LOOP}</div><b>Riding loop</b>${x}</div>${rideRows(a)}<div class="n">$${a.ride.feeM.toFixed(2)}M a ride, ${a.ride.cells} squares long${a.ride.cells < RIDE.full ? `. ${RIDE.full} is a proper ride` : ''}.</div><div class="r"><button data-a="hold" data-v='{"kind":"loop"}'>Draw it again</button></div>`
      } else if (i.kind === 'building') {
        const b = a.area.site.buildings.find((q) => q.id === i.id)
        if (b) {
          place((b.corner % 30) + 2, Math.floor(b.corner / 30))
          const name = b.kind === 'control' ? 'Command center' : b.kind === 'lab' ? 'Keeper yard' : b.kind === 'visitorCenter' ? 'Arrivals' : PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind
          html = `<div class="h"><b>${esc(name)}</b>${x}</div>` + (b.kind === 'station' ? `<div class="n">Safety here is ${a.rating} of 10. Guests like it from 3 to 7.</div>` : b.kind === 'lab' || b.kind === 'yard' ? '<div>Feeds the animals its lanes reach.</div>' : '') + (b.kind === 'yard' || b.kind === 'station' ? `<div class="r"><button data-a="move" data-id="${i.id}">Move $1M</button></div>` : '')
        }
      }
    }
    hidden(card, html === '' || !at)
    if (!html || !at) return
    const typing = document.activeElement instanceof HTMLInputElement && card.contains(document.activeElement)
    if (!typing) set(card, html)
    const p = at as { x: number; y: number }
    card.style.left = `${Math.max(230, Math.min(innerWidth - 256, p.x + 10))}px`
    card.style.top = `${Math.max(66, Math.min(innerHeight - card.offsetHeight - 10, p.y - 30))}px`
  }

  return {
    el,
    draw(m) {
      drawHome(m); drawTools(m); drawLetter(m); drawCash(m); drawAcct(m); drawWishes(m); drawSay(m); drawPins(m); drawCard(m)
      hidden(tip, m.tip === null)
      if (m.tip) {
        const cls = `tip${m.tip.bad ? ' no' : ''}`
        if (tip.className !== cls) tip.className = cls
        set(tip, m.tip.lines.map((l) => `<div>${l}</div>`).join(''))
        const w = tip.offsetWidth, h = tip.offsetHeight
        tip.style.left = `${Math.min(innerWidth - w - 6, m.tip.x + m.tip.off)}px`
        tip.style.top = `${Math.min(innerHeight - h - 6, m.tip.y + 14)}px`
      }
    },
    dispose() { el.remove() },
  }
}
export { HEARTS, HUNTER, PREY, readIsle }
