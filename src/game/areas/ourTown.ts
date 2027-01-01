/**
 * The town at the end of the road, and since it is his what he has made of it (R398; core/areas/ourTown.ts): its houses, its gate with its name, one of his animals on the square; and
 * the card on which he does it. No rule in it.
 */
import { Group } from 'three'
import { coatInk, guestOutfits, guestScale, lettering, lookStock, type Coat } from '../../assets/looks/brochure/index.ts'
import { gardenAsset, statueVariant } from '../../assets/looks/brochure/garden/index.ts'
import { town } from '../../assets/looks/brochure/island/arrival.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { TownAct, TownIs } from '../../core/areas/ourTown.ts'
import type { Owned } from '../../core/areas/bred.ts'
import { TOWN, TOWN_NAME } from '../../core/data/areas.ts'
import { lookOf } from '../../core/data/genes.ts'
import { gateName } from '../../core/data/journey.ts'
import { TOWN_GATE } from '../../core/squares/marks.ts'
import { createCrowd } from '../builder/crowd.ts'
import { esc } from '../builder/panels.ts'
import { SAY_TOWN } from './areasWords.ts'
import { townFolk } from './townLife.ts'

/** Where on the square it stands, metres from the town's middle, and how many times the size of one in a garden: as tall as the hall beside it. */
const SQUARE = { x: -4, z: 6, times: 2.7 } as const

/** The gate where the road ends and the town begins, its leaves folded back: its name over it, to be read from either side. */
function gate(m: Cut, name: string): void {
  for (const s of [-1, 1]) {
    m.box('#8fa3a8', s * 13, 7, 0, 3, 14, 3)
    m.box('#6d8288', s * 13, 14.4, 0, 3.8, 1, 3.8)
    for (let i = 0; i < 4; i++) m.box('#a9babd', s * (15.6 + 0.1 * i), 5.4, -2.4 - i * 2.1, 0.5, 9, 1.7)
  }
  m.box('#6d8288', 0, 15.2, 0, 29, 1.4, 2)
  m.box('#123849', 0, 18.4, 0, 27, 5, 0.9)
  // The street behind it goes to the first houses between two walls, and the lamp is the one that burns there at night (far-8, D277: "no letters, no walled street, no lamp").
  for (const s of [-1, 1]) { m.box('#d8c9a4', s * 15.5, 2.6, 17, 1.6, 5.2, 31); m.box('#b9a67e', s * 15.5, 5.4, 17, 2.4, 0.7, 31.6) }
  m.box('#123849', -10.5, 8, 8, 0.9, 16, 0.9)
  m.box('#123849', -8.6, 15.6, 8, 4.6, 0.7, 0.7)
  m.box('#ffdf7e', -6.8, 14.2, 8, 2.2, 2.2, 2.2)
  m.box('#123849', -6.8, 15.5, 8, 2.9, 0.6, 2.9)
  const wide = Math.min(24, name.length * 2.7)
  for (const turn of [0, Math.PI]) m.at([0, 0, 0], turn, () => lettering(m, name, 0, 18.4, 0.55, wide, 3.4))
}

export interface TownScene {
  /** All that stands of it. */
  readonly root: Group
  /** `is`: null while it is not his. */
  set(is: TownIs | null): void
  /** Its people at an hour, for a view `half` metres half-high (townLife.ts): from high up they are too small to see. */
  live(hour: number, half: number, time: number): void
  dispose(): void
}
export function createTown(parent: Group): TownScene {
  const root = new Group(), folk = createCrowd(root, 'person.guest', guestOutfits, 16)
  parent.add(root)
  let was: TownIs | null | undefined, up: AssetInstance[] = []
  const clear = (): void => { for (const a of up) { a.root.removeFromParent(); a.dispose() } up = [] }
  return {
    root,
    set(is) {
      if (is === was) return
      was = is
      clear()
      const m = new Cut(lookStock('builder')), g = TOWN_GATE
      m.at([TOWN.x, 0, TOWN.z], 0, () => town(m, true, is?.roofs ? coatInk[is.roofs as Coat] : undefined))
      m.at([g.x, 0, g.z], g.turn, () => gate(m, (is?.name ?? gateName('town')).toUpperCase()))
      up.push(instance(m.finish()))
      const s = is?.statue
      if (s) {
        const a = getAsset(gardenAsset('statue'), assetSpec(gardenAsset('statue')).size, statueVariant(2, { pen: -1, ...s }), 'builder', s.genes ? lookOf(s.species, s.genes) : undefined)
        a.root.position.set(TOWN.x + SQUARE.x, 0, TOWN.z + SQUARE.z)
        a.root.rotation.y = Math.PI / 4
        a.root.scale.setScalar(SQUARE.times)
        up.push(a)
      }
      for (const a of up) root.add(a.root)
    },
    live(hour, half, time) { folk.draw(half <= 330 ? townFolk(hour, time) : [], time, guestScale(half)) },
    dispose() { clear(); folk.dispose(); root.removeFromParent() },
  }
}

const CSS = `
.town-card{--foot:44px;--top:clamp(8px,calc(100cqh - 640px),62px);position:absolute;left:8px;top:var(--top);z-index:8;pointer-events:auto;width:258px;max-height:calc(100cqh - var(--top) - var(--foot) - 8px);overflow:hidden auto;scrollbar-width:thin;box-sizing:border-box;padding:10px 12px 12px;background:var(--b-paper);border-radius:var(--b-round);box-shadow:var(--b-shade);color:var(--b-ink);font:14px/1.35 var(--b-type);user-select:none;-webkit-user-select:none}
.town-card[hidden]{display:none}
.town-card .top{display:flex;align-items:center;gap:8px}.town-card .top input{flex:1;min-width:0;font:700 20px var(--b-type);color:var(--b-ink);background:var(--b-sunk);border:0;border-radius:var(--b-round-key);padding:4px 8px}.town-card .top .x{flex:none;font-size:16px;padding:5px 9px}

.town-card .ln{padding:9px 0 0}.town-card .ln>b{display:block;font:700 15px var(--b-type);margin-bottom:5px}.town-card .opts{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.town-card button{font:700 14px var(--b-type);color:var(--b-ink);background:var(--b-sunk);border:0;border-radius:var(--b-round-key);padding:5px 11px;cursor:pointer}.town-card button:hover{border-color:#ffb928;background:#fff}.town-card button.on{background:#ffe7a8;border-color:#123849}
.town-card .tin{width:32px;height:32px;padding:0;border:2px solid #123849;border-radius:50%}.town-card .tin.on{outline:3px solid #ffb928;outline-offset:1px}
.town-card .who{display:flex;flex-direction:column;align-items:center;box-sizing:border-box;width:73px;padding:2px 2px 3px;font-size:12px}.town-card .who svg{width:36px;height:36px}
@container page (max-width:1180px){.town-card{--foot:86px}}
`
export interface TownCard { /** Null: it is shut. `who`: those that could stand on the square. */ frame(is: TownIs | null, who: () => readonly Owned[]): void; dispose(): void }
/** Its card. What is clicked comes back as an act; a name with Enter, or as he leaves the box. */
export function createTownCard(overlay: HTMLElement, on: { act(a: TownAct): void; shut(): void }): TownCard {
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), el = Object.assign(document.createElement('div'), { className: 'town-card' })
  el.hidden = true
  el.innerHTML = `<div class="top"><input maxlength="${TOWN_NAME}" placeholder="${esc(SAY_TOWN.none)}" aria-label="Its name" spellcheck="false"><button class="x" data-t="x" aria-label="Close">&#10005;</button></div><div class="body"></div>`
  overlay.append(style, el)
  const input = el.querySelector('input')!, body = el.querySelector<HTMLElement>('.body')!
  let was: TownIs | null = null, all: readonly Owned[] = []
  const named = (): void => { if (was) on.act({ do: 'ourTown', name: input.value }) }
  input.addEventListener('blur', named)
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target === input) input.blur(); if (e.key === 'Escape') on.shut() })
  el.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-t]') : null, v = b?.dataset.v
    if (!b) return
    if (b.dataset.t === 'x') on.shut()
    else if (b.dataset.t === 'roofs') on.act({ do: 'ourTown', roofs: v || null })
    else { const o = v ? all[Number(v)] : null; on.act({ do: 'ourTown', statue: o?.at ?? null }) }
  })
  for (const kind of ['pointerdown', 'wheel'] as const) el.addEventListener(kind, (e) => e.stopPropagation())
  return {
    frame(is, who) {
      if (el.hidden !== (is === null)) el.hidden = is === null
      if (is === was) return
      // Who could stand there is asked as it opens, and stays in its place while it is open: a head must not go from under a click.
      if (is && !was) { all = who(); input.value = is.name ?? '' }
      was = is
      if (!is) return
      if (document.activeElement !== input) input.value = is.name ?? ''
      const mark = (b: boolean, cls = ''): string => ` class="${cls}${b ? ' on' : ''}" aria-pressed="${b}"`, line = (name: string, opts: string): string => `<div class="ln"><b>${esc(name)}</b><div class="opts">${opts}</div></div>`
      body.innerHTML = line(SAY_TOWN.roofs, (Object.keys(coatInk) as Coat[]).map((c) => `<button data-t="roofs" data-v="${c}"${mark(is.roofs === c, 'tin')} style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('') + `<button data-t="roofs" data-v=""${mark(!is.roofs)}>${esc(SAY_TOWN.asWas)}</button>`) +
        line(SAY_TOWN.square, all.map((o, i) => `<button data-t="who" data-v="${i}"${mark(is.statue !== undefined && is.statue.species === o.species && is.statue.name === o.name, 'who')}>${animalHead(o.species, o.coat, o.genes)}${esc(o.name)}</button>`).join('') + `<button data-t="who" data-v=""${mark(!is.statue)}>${esc(SAY_TOWN.nobody)}</button>`)
    },
    dispose() { style.remove(); el.remove() },
  }
}
