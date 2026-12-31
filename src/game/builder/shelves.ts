/**
 * The palette's tabs in the zoo (11 section 9): *Animals* as the palette has always been, keepers' yards and the Act's
 * buildings with them; *Rides*; *Garden*. A tab stands only while it has something in it, and with the animals alone there
 * is no row of tabs at all. Whoever owns a tab hands its tiles in (RunningPart.shelves) and hears every click on it.
 */
import { unpaid } from './no.ts'
import { esc } from './panels.ts'

export type ShelfTab = 'rides' | 'garden'
export type PaletteTab = 'animals' | ShelfTab

export interface ShelfTile {
  /** It stands already, and a press opens its card: with the others of his, before what can be had (grouped). */
  readonly his?: true
  /** Handed back by a click (`data.id`). */
  readonly id: string
  readonly name: string
  /** The picture: an svg, 36 pixels square. */
  readonly icon: string
  /** Under the name, at its right: the price, or a few words. */
  readonly price: string
  /** The purse is too light for it, whose price in $M this is. */
  readonly shut?: number
  /** It costs more than he has, at the least, and can be taken in hand all the same: what he has stands under its price. */
  readonly dear?: boolean
  /** In hand. */
  readonly on?: boolean
  /** Ringed gold: the assistant just named it. */
  readonly wanted?: boolean
  /** It came this morning, and the player has not had it in hand. */
  readonly fresh?: string
  /** The tooltip, when it says more than the name. */
  readonly title?: string
  /** Said over it at once while it is pointed at (bar.ts tips). */
  readonly tip?: string
  /** How much of its price the purse holds, 0 to 1, while it is shut for money: the tile fills as the money comes in. */
  readonly has?: number
  /** A few words over the row this tile begins. */
  readonly under?: string
}

export interface Shelf {
  readonly tab: ShelfTab
  readonly tiles: readonly ShelfTile[]
  /** Under the tiles: what the thing in hand asks (its turn, its height). Any `data-action` in it is handed back with its `data-*`. */
  readonly under?: string
  /** Small tiles, three to a row: many cheap things. */
  readonly small?: boolean
}

export const TAB_NAME: Readonly<Record<PaletteTab, string>> = { animals: 'Animals', rides: 'Rides', garden: 'Garden' }

/** The tabs that have something in them, in their order; none at all when only the animals do. */
export function tabsShown(shelves: readonly Shelf[]): readonly PaletteTab[] {
  const full = (['rides', 'garden'] as const).filter((t) => shelves.some((s) => s.tab === t && s.tiles.length > 0))
  return full.length ? ['animals', ...full] : []
}

/** The tab that is open: the one chosen while it stands, else the animals'. */
export const tabOpen = (shelves: readonly Shelf[], chosen: PaletteTab): PaletteTab => (tabsShown(shelves).includes(chosen) ? chosen : 'animals')

/** Under two words where he has some already: his by their names, and what can be had. One group needs none. */
export function grouped(tiles: readonly ShelfTile[], words: { readonly his: string; readonly fresh: string }): readonly ShelfTile[] {
  const his = tiles.filter((t) => t.his), rest = tiles.filter((t) => !t.his), first = (of: readonly ShelfTile[], under: string): readonly ShelfTile[] => of.map((t, i) => (i ? t : { ...t, under }))
  return his.length && rest.length ? [...first(his, words.his), ...first(rest, words.fresh)] : tiles
}

/** The row of tabs; one that holds something the assistant named is ringed while another is open. */
export const tabRow = (shelves: readonly Shelf[], open: PaletteTab, animalsWanted: boolean): string => {
  const tabs = tabsShown(shelves)
  if (!tabs.length) return ''
  const wanted = (t: PaletteTab): boolean => (t === 'animals' ? animalsWanted : shelves.some((s) => s.tab === t && s.tiles.some((x) => x.wanted && !x.on)))
  const fresh = (t: PaletteTab): boolean => t !== open && shelves.some((s) => s.tab === t && s.tiles.some((x) => x.fresh))
  return `<div class="fb-tabs" role="tablist">${tabs.map((t) => `<button role="tab" aria-selected="${t === open}" data-action="tab" data-tab="${t}" class="${t === open ? 'on' : wanted(t) ? 'wanted' : ''}">${esc(TAB_NAME[t])}${fresh(t) ? '<s></s>' : ''}</button>`).join('')}</div>`
}

/** Letters of one word that stand on a tile at full size. */
const NAME_FITS = 9
/** A name is broken between its words only: one long word is set smaller, and past that it ends in dots ("KEVMAGEDDO N", 09:05Z). */
const nameOn = (name: string): string => { const long = Math.max(...name.split(' ').map((w) => w.length)); return `<b${long > NAME_FITS ? ` style="font-size:${Math.max(9.5, (13 * NAME_FITS) / long).toFixed(1)}px"` : ''}>${esc(name)}</b>` }
/** Path and tunnel out of the garden's shelf, to stand first among the houses too: of three who had to lay a path all three looked elsewhere first, two of them under the house, whose picture has one (2026-12-30). */
export const waysOf = (garden: Shelf | null | undefined): Shelf | null => { const tiles = garden?.tiles.filter((t) => t.id === 'path' || t.id === 'tunnel').map(({ under: _, ...t }) => t) ?? []; return tiles.length ? { tab: 'garden', tiles, small: true } : null }
/** `sort`: of which page of the bar's tray they are, where one list holds two. */
export const shelfTiles = (shelf: Shelf, sort?: 'house'): string =>
  shelf.tiles.map((t) => {
    const fills = t.shut !== undefined && t.has !== undefined ? ` style="--has:${Math.floor(Math.max(0, Math.min(1, t.has)) * 50) * 2}%"` : ''
    return `${t.under ? `<i>${esc(t.under)}</i>` : ''}<button class="dp-tile${t.on ? ' on' : t.wanted ? ' wanted' : ''}${fills ? ' saving' : ''}"${fills} data-action="shelf" data-id="${esc(t.id)}" ${sort ? `data-sort="${sort}" ` : ''}${t.shut === undefined ? (t.dear ? 'data-dear' : '') : unpaid(t.shut)} ${t.tip ? `data-tip="${esc(t.tip)}"` : `title="${esc(t.title ?? t.name)}"`}>${t.fresh ? `<em>${esc(t.fresh)}</em>` : ''}${t.icon}<span class="nm">${shelf.small ? `<b>${esc(t.name)}</b>` : nameOn(t.name)}<span class="sub"><span class="pr">${esc(t.price)}</span></span></span></button>`
  }).join('')

export const SHELF_CSS = `
.fb-tabs{display:flex;gap:3px}
.fb-tabs button{position:relative;flex:1 1 0;min-width:0;padding:5px 0;font-size:12px;letter-spacing:-.02em}
.fb-tabs button s{position:absolute;right:-3px;top:-4px;width:11px;height:11px;border-radius:50%;background:#ed4034;border:2px solid var(--ink)}
.fb-pal .dp-tile{position:relative}
.fb-pal .dp-tile em{position:absolute;right:-5px;top:-7px;padding:0 4px;border-radius:6px;background:#ed4034;color:#fff8e0;border:1.5px solid var(--ink);font:800 9px/11px system-ui,sans-serif}
.fb-tabs button.wanted{box-shadow:inset 0 0 0 3px var(--gold);animation:fb-want 1.6s ease-in-out infinite}
.fb-pal .dp-tile svg{width:36px;height:36px;flex:none}
.fb-pal .dp-tiles.small{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.fb-pal .small>i{grid-column:1/-1;font:700 11px system-ui;color:var(--dim);margin-top:2px}
.fb-pal .small .dp-tile{min-height:0;padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center}
.fb-pal .small .dp-tile svg{width:30px;height:28px}
.fb-pal .small .dp-tile .nm{display:block;width:100%;line-height:1.1}
.fb-pal .small .dp-tile .nm b{display:block;font-size:11px;white-space:nowrap;overflow:visible}
.fb-pal .small .dp-tile .sub{display:block;font-size:11px;justify-content:center;text-align:center}
/* In a small window, or with large words: everything a little smaller, and each name whole. */
@container page (max-width:1100px){
  .fb-pal{width:174px}
  .fb-pal .dp-tile{gap:5px;padding-right:5px}
  .fb-pal .dp-tile .ic,.fb-pal .dp-tile svg{width:28px;height:28px}
  .fb-pal .dp-tile .nm{font-size:12.5px;letter-spacing:-.01em}
  .fb-pal .small .dp-tile .nm b,.fb-pal .small .dp-tile .sub{font-size:10px;letter-spacing:-.04em;text-overflow:clip}
  .fb-tabs button{flex:1 1 auto}
}
`
