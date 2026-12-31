/** Rule 2 of tools/areas/twoRules.ts: Escape, and the right button, is one step back and costs nothing. */
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { KIND, N, cellOf, sideOf, xOf, yOf } from '../../../src/core/frontback/park.ts'
import type { Asked, Hooked, Row } from './harness.ts'
import { LISTS, clear, differ, isleOf, open, parkOf, press as pressed, says$, text, stateOf, type List, type State } from './page.ts'
import { over } from './prices.ts'

const M = 24
/** What is another than it was; '' for nothing. */
function changed(was: State, now: State, card: boolean, under: string): readonly [Row['fault'], string] {
  if (now.ground !== was.ground) return ['ground', differ(was.ground, now.ground)]
  if (Math.abs(now.cashM - was.cashM) > 0.004) return ['money', `${says$(was.cashM - now.cashM)} gone`]
  if (now.held !== was.held) return ['hand', `held ${now.held}, before ${was.held}; under the pointer ${under}`]
  if (card && now.card !== was.card) return ['card', `the card was "${was.card}" and is "${now.card}"`]
  const off = Math.hypot(now.view[0] - was.view[0], now.view[1] - was.view[1])
  return off > 6 || Math.abs(now.view[2] / was.view[2] - 1) > 0.05 ? ['view', `the view is ${off.toFixed(0)} m off, ${(now.view[2] / was.view[2]).toFixed(2)} times as high`] : ['', '']
}
export interface Taken { readonly kind: string; readonly what: string; /** What has to be there before. */ readonly first: () => Promise<boolean>; /** Takes it up; false where it is not to be had. */ readonly take: () => Promise<boolean>; /** Something done with it that costs nothing yet; false where it did not come to that, and nothing is asked. */ readonly then?: () => Promise<boolean>; readonly card?: true }

/** What he may do himself with a thing in his hand, before he puts it away (tools/areas/threeRules.ts moves). */
export const OWN = {
  'wheel in': async ({ page, step }: Asked) => { await page.mouse.move(640, 400); await page.mouse.wheel(0, -100); await step(0.1) },
  'wheel out': async ({ page, step }: Asked) => { await page.mouse.move(640, 400); await page.mouse.wheel(0, 100); await step(0.1) },
  key: async ({ page, step }: Asked) => { await page.keyboard.down('d'); await step(0.5); await page.keyboard.up('d'); await step(0.1) },
} as const
/** Taken up, the view moved by himself, put away: the view he had then is held against the one he is left with. */
async function eachMoved(asked: Asked, all: readonly Taken[]): Promise<void> {
  const { page, step, row, only, seed } = asked, hows = Object.keys(OWN) as (keyof typeof OWN)[]
  for (const [n, t] of all.filter((x) => !only || x.kind.includes(only)).entries()) for (const by of ['Escape', 'right button'] as const) {
    await clear(asked)
    if (!(await t.first())) continue
    await page.mouse.move(700, 420); await step(0.2)
    if (!(await t.take())) continue
    await step(1.4)
    if (t.then) { const did = await t.then(); await step(0.3); if (!did) continue }
    const how = hows[(n + seed + (by === 'Escape' ? 0 : 1)) % hows.length]!
    await OWN[how](asked); await step(0.3)
    const his = await stateOf(page)
    if (!his.held) continue
    await page.mouse.move(700, 420); await step(0.2)
    for (let k = t.kind.includes('begun') && by === 'right button' ? 4 : 1; k > 0; k--) { if (by === 'Escape') await page.keyboard.press('Escape'); else { await page.mouse.down({ button: 'right' }); await step(0.1); await page.mouse.up({ button: 'right' }) } await step(0.2) }
    await step(1.6)
    const now = await stateOf(page), [fault, says] = changed({ ...his, held: now.held, card: now.card }, now, false, '')
    row(t.kind, `${t.what}, ${how}, ${by}`, fault === 'view' ? 'moved back' : fault, says)
  }
  await clear(asked)
}

async function each(asked: Asked, all: readonly Taken[]): Promise<void> {
  const { page, step, row, only } = asked
  for (const t of all.filter((x) => !only || x.kind.includes(only))) for (const by of ['Escape', 'right button'] as const) {
    await clear(asked)
    if (!(await t.first())) continue
    await page.mouse.move(700, 420); await step(0.2)
    const was = await stateOf(page)
    if (!(await t.take())) continue
    await step(1.2)
    await page.mouse.move(700, 420); await step(0.2)
    if (t.then) { const did = await t.then(); await page.mouse.move(700, 420); await step(0.3); if (!did) continue }
    const lies = await page.evaluate(() => { const e = document.elementFromPoint(700, 420); return `${e?.tagName.toLowerCase()}.${e?.className} in ${e?.parentElement?.className}`.slice(0, 90) })
    if (by === 'Escape') await page.keyboard.press('Escape')
    // Of a ride that is begun each press takes back the last thing drawn, those of a plan he had left among them, and the last one the ride.
    else for (let k = t.kind.includes('begun') ? 4 : 1; k > 0 && (k === 4 || (await stateOf(page)).held !== was.held || !t.kind.includes('begun')); k--) { await page.mouse.down({ button: 'right' }); await step(0.1); await page.mouse.up({ button: 'right' }); await step(0.2) }
    await step(1.6)
    const [fault, says] = changed(was, await stateOf(page), t.card === true, lies)
    row(t.kind, `${t.what}, ${by}`, fault, says)
  }
  await clear(asked)
}

export async function isleBack(asked: Asked): Promise<void> { await each(asked, await isleTaken(asked)) }
export async function isleMoved(asked: Asked): Promise<void> { await eachMoved(asked, await isleTaken(asked)) }
export async function isleTaken(asked: Asked): Promise<readonly Taken[]> {
  const { page, step, seed } = asked, isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length), home = zones[seed % zones.length]!
  const press = (sel: string): Promise<boolean> => pressed(asked, sel)
  const spot = (id: HeartId, c: number): Promise<{ x: number; y: number }> => page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(id).x + (xOf(c) + 0.5) * M, areaSpec(id).z + (yOf(c) + 0.5) * M])
  const click = async (id: HeartId, c: number): Promise<void> => { const p = await spot(id, c); await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.3) }
  const mid = (corner: number, side: number): number => cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1)), at = home.site.pens[0]!
  const tray = (list: List, sel: string, kind: string, what: string, then?: () => Promise<boolean>): Taken => ({ kind, what, first: async () => { await over(asked, home.id, mid(at.corner, sideOf(at))); await open(asked, list); return true }, take: () => press(`.ar .tools ${sel}`), ...(then ? { then } : {}) })
  const card = (id: HeartId, cell: number, sel: string, kind: string, what: string, leaf = '', then?: () => Promise<boolean>): Taken => ({
    kind, what, card: true, take: () => press(sel), ...(then ? { then } : {}),
    first: async () => { await over(asked, id, cell, 130); await click(id, cell); await step(0.4); if (leaf) await press(`.run-animal [data-action="leaf"][data-of="${leaf}"]`); await step(0.2); return (await stateOf(page)).card !== '' },
  })
  // Squares for a station near the middle of what is in view.
  const m = mid(at.corner, sideOf(at)), free = Array.from({ length: N }, (_, c) => c).filter((c) => home.site.kind[c] === KIND.free && home.site.terrain[c] === 'open').sort((a, b) => Math.hypot(xOf(a) - xOf(m), yOf(a) - yOf(m)) - Math.hypot(xOf(b) - xOf(m), yOf(b) - yOf(m))).slice(0, 40)
  const pens = zones.flatMap((a) => a.site.pens.map((p) => ({ id: a.id, p }))), one = pens[seed % pens.length]!, house = isle.areas.flatMap((a) => a.site.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station').map((b) => ({ id: a.id, b })))[0], hotel = isle.areas.flatMap((a) => a.resorts.filter((r) => !r.given).map((r) => ({ id: a.id, r })))[0]
  const zone = async (): Promise<boolean> => { await page.evaluate(() => { const g = (window as Hooked).__areas!; const other = g.isle().areas.find((a) => a.id !== g.zones().tray); if (other) g.enter(other.id) }); await step(1.4); return true }
  return [
    tray(LISTS.animals, '[data-a="hold"][data-v*="pen"]', 'from a tray: an animal', 'new'), tray(LISTS.build, '[data-v*="resort"]', 'from a tray: a house', 'hotel'), tray(LISTS.build, '[data-v*="yard"]', 'from a tray: a house', 'yard'), tray(LISTS.build, '[data-v*="tower"]', 'from a tray: a house', 'tower'),
    tray(LISTS.range, '[data-v*="range"]', 'from a tray: a field', 'new'), tray(LISTS.net, '[data-v*="mast"]', 'from a tray: the net', 'mast'),
    tray(LISTS.garden, '[data-id="path"]', 'from a tray: the garden', 'path'), tray(LISTS.garden, '[data-id="trees"]', 'from a tray: the garden', 'tree'), tray(LISTS.garden, '[data-id="hedge"]', 'from a tray: the garden', 'hedge'), tray(LISTS.garden, '[data-id="take"]', 'from a tray: the garden', 'remove'),
    tray(LISTS.rides, '[data-id="coaster:lay"]', 'from a tray: a ride', 'coaster'), tray(LISTS.rides, '[data-id="lay"]', 'from a tray: a ride', 'gondola'), tray(LISTS.rides, `[data-v='{"kind":"loop"}']`, 'from a tray: a ride', 'trail'),
    ...(free.length ? [tray(LISTS.rides, '[data-id="lay"]', 'from a tray: a ride begun', 'gondola', async () => { for (let k = 0; k < free.length; k += 7) { await click(home.id, free[(seed + k) % free.length]!); if (/Keep editing/.test(await text(page, '.ar .tools .dp-tile.on'))) return true } return false })] : []),
    card(one.id, mid(one.p.corner, sideOf(one.p)), '.run-animal [data-action="move"]', 'from a card: move', one.p.name, 'animal'), card(one.id, mid(one.p.corner, sideOf(one.p)), '.run-animal [data-action="crate"]', 'from a card: to another zone', one.p.name, 'animal'),
    card(one.id, mid(one.p.corner, sideOf(one.p)), '.run-animal [data-action="crate"]', 'from a card: held over a zone', one.p.name, 'animal', zone),
    ...(house ? [card(house.id, mid(house.b.corner, 2), '.ar .card [data-a="move"]', 'from a card: move', 'a house')] : []), ...(hotel ? [card(hotel.id, mid(hotel.r.corner, hotel.r.side), '.ar .card [data-a="moveResort"]', 'from a card: move', 'a hotel')] : []),
    ...isle.areas.flatMap((a) => (a.nursery ? [card(a.id, mid(a.nursery.corner, 3), '.ar .card [data-a="moveNursery"], .b-hall [data-a="moveNursery"]', 'from a card: move', 'the nursery')] : [])),
    ...isle.areas.flatMap((a) => (a.sky?.lookouts[0] ? [card(a.id, a.sky.lookouts[0].corner, '.ar .card [data-a="moveLookout"]', 'from a card: move', 'a lookout')] : [])),
    ...isle.areas.flatMap((a) => (a.ride ? [card(a.id, a.ride[Math.floor(a.ride.length / 2)]!, '.ar .card [data-a="hold"]', 'from a card: redraw', 'the trail')] : [])),
  ]
}

export async function zooBack(asked: Asked): Promise<void> { await each(asked, await zooTaken(asked)) }
export async function zooMoved(asked: Asked): Promise<void> { await eachMoved(asked, await zooTaken(asked)) }
export async function zooTaken(asked: Asked): Promise<readonly Taken[]> {
  const { page, step, seed } = asked, park = await parkOf(page)
  const press = (sel: string): Promise<boolean> => pressed(asked, sel)
  const click = async (c: number): Promise<void> => { const p = await page.evaluate((x) => (window as Hooked).__run!.screenAt(x), c); if (!p) return; await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.3) }
  const tray = (sign: string, sel: string, kind: string, what: string): Taken => ({ kind, what, first: async () => { await open(asked, [sign, sign]); return true }, take: () => press(`.fb-pal ${sel}`) })
  const card = (cell: number, sel: string, kind: string, what: string, leaf = ''): Taken => ({ kind, what, card: true, take: () => press(sel), first: async () => { await click(cell); if (leaf) await press(`.run-animal [data-action="leaf"][data-of="${leaf}"]`); await step(0.2); return (await stateOf(page)).card !== '' } })
  const pen = park.pens[seed % Math.max(1, park.pens.length)], house = park.buildings.find((b) => b.kind === 'yard' || b.kind === 'station'), mid = pen ? cellOf(xOf(pen.corner) + 1, yOf(pen.corner) + 1) : 0
  return [
    tray('animals', '[data-action="hold"]', 'from a tray: an animal', 'new'), tray('houses', '[data-action="hold"]', 'from a tray: a house', 'the first'), tray('houses', '[data-action="tower"]', 'from a tray: a house', 'tower'),
    ...(['path', 'trees', 'hedge', 'take'] as const).map((id) => tray('garden', `[data-id="${id}"]`, 'from a tray: the garden', id)), tray('rides', '[data-id="lay"]', 'from a tray: a ride', 'gondola'), tray('rides', '[data-id="coaster:lay"]', 'from a tray: a ride', 'coaster'),
    ...(pen ? [card(mid, '.run-animal [data-action="move"]', 'from a card: move', pen.name, 'animal')] : []), ...(house ? [card(house.corner, '.fb-card [data-action="move"]', 'from a card: move', 'a house')] : []),
  ]
}
