/**
 * Rule 3 of tools/areas/threeRules.ts: every piece of the garden and every house, at places drawn by lot over one zone of his. At each: what the ground shows there while the pointer is somewhere else, what the hand says as
 * it comes there, and what the click does. `unseen`: it stands there, and nothing on the ground had said so; `red`: it stands on ground that was red; `lit`: the ground had said that it may, and it is refused;
 * `mute`: refused without a word; `nameless`: refused for something in its way, which is not named.
 */
import type { Isle } from '../../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { H, N, W, cellOf, inParcel, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { createRng } from '../../../src/core/rng.ts'
import type { Asked, Hooked } from './harness.ts'
import { LISTS, TIP, again, clear, isleOf, keep, open, parkOf, type List } from './page.ts'
import { over, purse } from './prices.ts'

const M = 24, PLACES = 10
/** Colours the ground says yes and no in, and that a thing would go hungry there. */
const NO = ['#ed4034', '#b3261e'], HUNGRY = ['#0c3f52']
interface Tried { readonly was: 'no' | 'dark' | 'yes' | ''; /** The colours that lay there. */ readonly inks: string; /** What the hand would build covers the place; else it stands beside the pointer, where it is seen. */ readonly on: boolean; /** A path or a staff path runs over that square. */ readonly way: boolean; readonly tip: string; readonly red: boolean; readonly stood: boolean; readonly off: boolean }

/** Each place in turn, by the pointer, all of it in the page. `spots`: points of the ground, metres of the island or of the zoo. */
const tries = ({ page }: Asked, points: readonly { readonly x: number; readonly z: number; readonly cell: number; readonly spot: number }[], tipSel: string, tile: readonly [box: string, key: string, zone: string]): Promise<readonly Tried[]> => page.evaluate(async ([all, sel, no, hungry, [box, key, zone]]) => {
  const w = window as Hooked, g = (w.__areas ?? w.__run)!, canvas = document.querySelector('canvas')!
  const move = (type: string, x: number, y: number, buttons = 0): void => { const to = document.elementFromPoint(x, y) ?? canvas; to.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons })) }
  const says = (): string => [...document.querySelectorAll<HTMLElement>(sel as string)].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ')).join(' || ')
  const red = (): boolean => [...document.querySelectorAll<HTMLElement>(sel as string)].some((e) => !e.hidden && e.getBoundingClientRect().width > 0 && e.querySelector('.bad') !== null)
  const inks = (cell: number, spot: number): string[] => (g.washes() as readonly { cells?: readonly number[]; cell?: number; spot?: number; metres?: number; colour: string | number; opacity?: number }[]).filter((x) => (x.cells ? x.cells.includes(x.metres ? spot : cell) : x.spot === undefined ? x.cell === cell : x.spot === spot)).map((x) => `${x.colour}${x.opacity === undefined ? '' : ` at ${x.opacity}`}`)
  const lies = (cell: number, spot: number): Tried['was'] => {
    const on = inks(cell, spot).map((x) => x.split(' ')[0]!)
    return on.some((c) => (no as string[]).includes(c)) ? 'no' : on.some((c) => (hungry as string[]).includes(c)) ? 'dark' : on.length ? 'yes' : ''
  }
  const held = (cell: number, spot: number): boolean => (g.washes() as readonly { cells?: readonly number[]; cell?: number; spot?: number; metres?: number; colour: string | number }[]).some((x) => ['#ffd23f', '#7bd389', '#ffb928'].includes(String(x.colour)) && (x.cells ? x.cells.includes(x.metres ? spot : cell) : x.spot === undefined ? x.cell === cell : x.spot === spot))
  const his = (): string => (w.__areas ? `${w.__areas.acts().length}` : `${w.__run!.log().entries.length}`)
  // Of a house nothing stays in the hand once it stands: taken up anew for the next place.
  const takes = (): void => { if (document.querySelector('.ar .tools .tile.on, .ar .tools .dp-tile.on, .fb-pal .dp-tile.on')) return; [...document.querySelectorAll<HTMLElement>(`${box} *`)].find((x) => JSON.stringify({ ...x.dataset }) === key)?.click(); g.step(0.05) }
  const pens = w.__run ? [...w.__run.run().park.kind.keys()].filter((c) => w.__run!.run().park.kind[c] === 3) : [], mid = { x: (pens.reduce((n, c) => n + (c % 30), 0) / Math.max(1, pens.length)) * 24, z: (pens.reduce((n, c) => n + Math.floor(c / 30), 0) / Math.max(1, pens.length)) * 24 }
  const out: Tried[] = [], start = (g.run() as unknown as Record<string, unknown>), kept = { ...start }
  for (const p of all as readonly { x: number; z: number; cell: number; spot: number }[]) {
    // The pointer to one side of it, off the ground it would stand on; the hand is asked what lies there.
    if (w.__areas) w.__areas.look({ x: p.x, z: p.z, half: 130 }); else { w.__run!.look(p.x - mid.x, p.z - mid.z, 5); for (let k = 0; k < 10; k++) g.step(0.1) }
    takes(); g.step(0.05)
    const at = w.__areas ? w.__areas.pageOf(p.x, p.z) : w.__run!.screenAt(p.cell)
    if (!at) { out.push({ was: '', inks: '', on: false, way: false, tip: '', red: false, stood: false, off: true }); continue }
    // Beside it over the same zone: next door the hand is for that one, and what is lit there is told in its squares (a field lit for a pool, 2026-12-31).
    const sides = at.x > 640 ? [-260, 260] : [260, -260], over = (): boolean => !w.__areas || w.__areas.zones().hand === (zone as string)
    for (const [dx, dy] of [[sides[0]!, 0], [sides[1]!, 0], [0, -200], [0, 200], [sides[0]! / 2, 0], [sides[1]! / 2, 0]] as const) { move('pointermove', at.x + dx, at.y + dy); g.step(0.05); g.step(0.05); if (over()) break }
    const was = lies(p.cell, p.spot), ink = [`${p.cell % 30},${Math.floor(p.cell / 30)}`, ...new Set(inks(p.cell, p.spot))].join(' ')
    if (!(document.elementFromPoint(at.x, at.y) instanceof HTMLCanvasElement)) { out.push({ was, inks: ink, on: false, way: false, tip: '', red: false, stood: false, off: true }); continue }
    move('pointermove', at.x - 3, at.y - 2); move('pointermove', at.x, at.y); g.step(0.05); g.step(0.05)
    const tip = says(), bad = red(), before = his(), on = held(p.cell, p.spot), kind = (w.__areas ? w.__areas.isle().areas.find((a) => a.id === (zone as string))!.site : w.__run!.run().park).kind[p.cell]!, way = kind > 0 && kind < 4
    move('pointerdown', at.x, at.y, 1); g.step(0.03); move('pointerup', at.x, at.y); g.step(0.03)
    const stood = his() !== before
    // Of a statue the hand waits to hear whose the next one is, and holds none.
    const said = tip || says()
    out.push({ was, inks: ink, on, way, tip: said, red: bad, stood, off: !stood && said === '' && key.includes('statue') })
    if (stood) { Object.assign(start, kept); g.step(0.03) }
    await new Promise((r) => setTimeout(r, 0))
  }
  return out
}, [points, tipSel, NO, HUNGRY, tile] as const)

/** What stands in the way has a name: these words say none. */
const NAMELESS = /something is in the way|fits nowhere/i, NO_PATH = /too close to the (staff )?path\b/i
function tell({ row }: Asked, kind: string, what: string, all: readonly Tried[]): void {
  for (const t of all) {
    if (t.off) continue
    // A price in red, or "Too far from a path": it may stand, and does nothing there; the ground need not be lit for that.
    const idle = t.red && t.stood, nameless = NAMELESS.test(t.tip) || (NO_PATH.test(t.tip) && !t.way)
    const fault = t.stood ? (t.was === 'no' ? 'red' : t.was === '' && t.on && !idle ? 'unseen' : '') : /you have/i.test(t.tip) ? '' : t.tip.trim() === '' ? 'mute' : nameless ? 'nameless' : t.was === 'yes' ? 'lit' : ''
    row(`${kind}: ${what}`, what, fault, `the ground ${t.was || 'bare'}${t.inks && ` (${t.inks})`}, "${t.tip.slice(0, 110)}", ${t.stood ? 'stands' : 'refused'}`)
  }
}

const TILE = '[data-a="hold"], [data-action="hold"], [data-action="shelf"], [data-action="tower"]'
async function lists(asked: Asked, zone: string, points: Parameters<typeof tries>[1], look: () => Promise<void>): Promise<void> {
  const { page, step, only } = asked, isle = zone !== '', box = isle ? '.ar .tools' : '.fb-pal'
  const of: readonly (readonly [string, List])[] = isle ? [['garden', LISTS.garden], ['house', LISTS.build], ['house', LISTS.net]] : [['garden', ['garden', 'garden']], ['house', ['houses', 'houses']]]
  for (const [kind, list] of of) {
    if (only && !only.startsWith(kind)) continue
    await clear(asked); await open(asked, list); await step(0.3)
    const tiles = (await page.evaluate(([b, t]) => [...document.querySelectorAll<HTMLElement>(b!)].filter((e) => e.getBoundingClientRect().width > 0).flatMap((e) => [...e.querySelectorAll<HTMLElement>(t!)]).filter((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('aria-disabled') !== 'true' && !e.dataset.in && !['take', 'path', 'tunnel'].includes(e.dataset.id ?? '')).map((e) => ({ key: JSON.stringify({ ...e.dataset }), name: (e.querySelector('b, span')?.firstChild?.textContent ?? e.title ?? '').trim().slice(0, 24) })), [box, TILE] as const)).filter((_, i) => !only.startsWith('garden ') || i % 2 === Number(only.slice(-1)) % 2)
    for (const t of tiles) {
      await clear(asked); await look(); await open(asked, list); await step(0.2)
      const has = await page.evaluate(([b, key]) => { const e = [...document.querySelectorAll<HTMLElement>(`${b} *`)].find((x) => x.dataset && JSON.stringify({ ...x.dataset }) === key); e?.click(); return e !== undefined }, [box, t.key] as const)
      if (!has) continue
      await step(0.5)
      if (!(await page.evaluate(() => document.querySelector('.ar .tools .tile.on, .ar .tools .dp-tile.on, .fb-pal .dp-tile.on') !== null))) continue
      tell(asked, kind, t.name, await tries(asked, points, isle ? '.ar .tip' : TIP, [box, t.key, zone]))
      await again(page)
    }
  }
  await clear(asked)
}
/** `middle`: the zoo's page knows where a square's middle is, and nothing finer. */
const some = (seed: number, cells: readonly number[], at: { readonly x: number; readonly z: number }, middle = false): Parameters<typeof tries>[1] => {
  const rng = createRng(seed).fork('stands')
  return Array.from({ length: PLACES }, () => { const c = cells[rng.int(cells.length)]!, i = middle ? 2 : rng.int(4), j = middle ? 2 : rng.int(4); return { cell: c, spot: (yOf(c) * 4 + j) * W * 4 + xOf(c) * 4 + i, x: at.x + xOf(c) * M + (i + 0.5) * 6, z: at.z + yOf(c) * M + (j + 0.5) * 6 } })
}
export async function isleStands(asked: Asked): Promise<void> {
  const { page, seed } = asked, isle: Isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length), home = zones[seed % zones.length]!, id: HeartId = home.id
  await purse(asked, 900); await keep(page)
  await lists(asked, id, some(seed, Array.from({ length: N }, (_, c) => c).filter((c) => inParcel(home.site, c)), areaSpec(id)), () => over(asked, id, cellOf(W >> 1, H >> 1), 170))
}
export async function zooStands(asked: Asked): Promise<void> {
  const { page, seed } = asked, park = await parkOf(page)
  await purse(asked, 900); await keep(page)
  await lists(asked, '', some(seed, Array.from({ length: N }, (_, c) => c).filter((c) => inParcel(park, c)), { x: 0, z: 0 }, true), async () => {})
}
