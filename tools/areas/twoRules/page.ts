/** What tools/areas/twoRules.ts asks of the page: the sums that stand on it, what is held, and the state to hold against before. */
import type { Page } from 'playwright'
import type { HeartId } from '../../../src/core/data/areas.ts'
import type { Isle } from '../../../src/core/areas/state.ts'
import type { FbPark } from '../../../src/core/frontback/park.ts'
import type { Asked, Hooked } from '../twoRules.ts'

/** Typed arrays go over from the page as lists with their name. */
const unpack = (_: string, v: unknown): unknown => { const x = v as { $?: string; cells?: number[] } | null; return x?.$ && x.cells ? (x.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(x.cells) : v }
export const isleOf = async (page: Page): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), unpack) as Isle
export const parkOf = async (page: Page): Promise<FbPark> => JSON.parse(await page.evaluate(() => { const r = (window as Hooked).__run!.run(); return JSON.stringify({ ...r.park, cashM: r.park.cashM + r.flowM }, (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v)) }), unpack) as FbPark

/** The first sum in a text, $M; null with none. "$40K" is 0.04. */
export function sumIn(text: string): number | null {
  const m = /([+−-]?)\$([\d,.]+)\s*(M|K)/.exec(text)
  return m ? Number(m[2]!.replaceAll(',', '')) * (m[3] === 'K' ? 0.001 : 1) : null
}
/** Half of the last place a sum is printed with. */
export const near = (text: string, m: number): boolean => { const x = /\$([\d,]+)(\.\d+)?\s*(M|K)/.exec(text), said = sumIn(text); return said !== null && Math.abs(said - m) <= (x![3] === 'K' ? 0.0006 : x![2] ? 0.051 : 0.51) }
export const says$ = (m: number): string => `$${m.toFixed(2)}M`

export interface State { readonly ground: string; readonly cashM: number; readonly view: readonly [number, number, number]; readonly card: string; readonly held: string }
/** The park with all that is his in it, the money, the view, the card that is open, and what he holds. The numbers things are given go on, whatever is taken back. */
export const stateOf = (page: Page): Promise<State> => page.evaluate(() => {
  const w = window as Hooked, skip = new Set(['cashM', 'nextId', 'nextPiece', 'nextCrate', 'coasterBack', 'lineBack', 'tick', 'gone', 'chalk', 'bred', 'wishes', 'sold', 'host', 'looks', 'looked', 'seen', 'cared'])
  const flat = (_: string, v: unknown): unknown => (skip.has(_) ? undefined : ArrayBuffer.isView(v) ? [...(v as Uint8Array)].join() : v)
  const seen = (s: string): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>(s)].find((e) => !e.hidden && e.getBoundingClientRect().width > 0)
  const card = seen('.run-animal, .ar .card, .run-ride, .fb-card'), box = card?.querySelector<HTMLInputElement>('input'), title = card ? box?.value || box?.placeholder || card.innerText.split('\n')[0]! : ''
  const v = w.__areas ? w.__areas.view() : w.__run!.viewNow(), run = w.__run?.run()
  return {
    ground: JSON.stringify(w.__areas ? w.__areas.isle() : run!.park, flat), cashM: w.__areas ? w.__areas.isle().cashM : run!.park.cashM + run!.flowM, view: [v.x, v.z, v.half], card: title,
    held: ['.ar .just.held', '.fb-pal .turn', '.fb-line-next', '.ways-at', '.ar .tools .tile.on', '.ar .tools .dp-tile.on', '.fb-pal .dp-tile.on'].filter(seen).join(),
  }
})

/** Where two grounds begin to differ, for whoever looks into a fault. */
export const differ = (a: string, b: string): string => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && i >= b.length ? '' : `...${a.slice(Math.max(0, i - 60), i + 50)} | ${b.slice(i, i + 50)}` }
/** The state kept in the page, and there again: so that one press after another is asked of the same park. */
export const keep = (page: Page): Promise<void> => page.evaluate(() => { const w = window as Hooked, r = (w.__areas ?? w.__run)!.run() as unknown as Record<string, unknown>; w.__kept = { ...r, events: Array.isArray(r.events) ? [...(r.events as unknown[])] : r.events } })
export const again = (page: Page): Promise<void> => page.evaluate(() => { const w = window as Hooked, r = (w.__areas ?? w.__run)!.run() as unknown as Record<string, unknown>; Object.assign(r, w.__kept as object) })

/** One of the game's lists, by the sign on the bar and the leaf in its tray. */
export type List = readonly [sign: string, leaf: string]
export const LISTS: Readonly<Record<'animals' | 'build' | 'net' | 'range' | 'rides' | 'garden', List>> = { animals: ['animals', 'animals'], build: ['houses', 'build'], net: ['houses', 'net'], range: ['animals', 'range'], rides: ['rides', 'rides'], garden: ['garden', 'garden'] }
export async function open({ page, step }: Asked, [sign, leaf]: List): Promise<void> {
  const press = (s: string): Promise<void> => page.evaluate((q) => void document.querySelector<HTMLElement>(q)?.click(), s)
  await press(`.b-sign[data-sign="${sign}"]:not(.on)`)
  await step(0.2)
  await press(`.b-pages [data-b="page:${leaf}"]:not(.on)`)
  await step(0.2)
}
/** Whatever is held and open is put away. */
export async function clear({ page, step }: Asked): Promise<void> {
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
  await step(0.1)
}

/** A thing with a price on the page, with all the words on it, those the style writes too. */
export interface Priced { readonly at: number; readonly key: string; readonly says: string; readonly name: string; readonly price: string; readonly grey: boolean; readonly asks: boolean }
/** Every button of `within` that has a sum on it. */
export const pricedIn = (page: Page, within: string, all = false): Promise<Priced[]> => page.evaluate(([sel, every]) => [...document.querySelectorAll<HTMLElement>(sel as string)].flatMap((box) => [...box.querySelectorAll<HTMLElement>('button')]).flatMap((b, at) => {
  const box = b.getBoundingClientRect(), after = getComputedStyle(b, '::after').content, says = `${b.innerText.replace(/\s+/g, ' ').trim()} ${/^"/.test(after) ? after.slice(1, -1) : ''}`.trim()
  // A price it was marked down from is none any more.
  if (!box.width || (!every && !/\$[\d.,]+\s*[MK]/.test(says))) return []
  return [{ at, key: JSON.stringify({ ...b.dataset }), says, name: (b.querySelector('b, span')?.textContent ?? says).trim().slice(0, 30), price: ((of) => { const now = of?.cloneNode(true) as HTMLElement | undefined; for (const old of now?.querySelectorAll('s') ?? []) old.remove(); return now?.textContent ?? says })(b.querySelector('.pr, .price, .num')).trim(), grey: b.getAttribute('aria-disabled') === 'true' || (b as HTMLButtonElement).disabled, asks: b.dataset.asks !== undefined || b.dataset.sure !== undefined }]
}), [within, all] as const)
/** A press with the mouse, as he makes it, on the first of these that can be seen: brought into its list's window, and the button held while the page draws. False where there is none. `key`: the one with these data. */
export async function press({ page, step }: Pick<Asked, 'page' | 'step'>, sel: string, key?: string): Promise<boolean> {
  const at = await page.evaluate(([q, k]) => {
    const b = [...document.querySelectorAll<HTMLElement>(q!)].find((e) => e.getBoundingClientRect().width > 0 && (k === undefined ? e.getAttribute('aria-disabled') !== 'true' && !e.dataset.in : JSON.stringify({ ...e.dataset }) === k))
    if (!b) return null
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const r = b.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }, [sel, key] as const)
  if (!at) return false
  await page.mouse.move(at.x - 4, at.y - 2); await page.mouse.move(at.x, at.y); await step(0.1)
  await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.1)
  return true
}
/** The one of `within` with these data. */
export const pressIn = (asked: Pick<Asked, 'page' | 'step'>, within: string, key: string): Promise<boolean> => press(asked, within.split(',').map((w) => `${w.trim()} button`).join(), key)

export const text = (page: Page, sel: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ').trim()).join(' || '), sel)
/** What stands beside the hand, on the island and in the zoo. */
export const TIP = '.ar .tip, .run-hand, .fb-hand'
/** What he has is said there. */
export const saysPurse = (t: string): boolean => /you have/i.test(t)

export type { HeartId }
