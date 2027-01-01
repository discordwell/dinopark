// What he goes for with the mouse is there when he comes (four newcomers of 2027-01-01): the pointer goes over the built page in small steps, as a hand takes it, and each press is the mouse's.
//   node tools/areas/onTheWay.ts plates zoos 1-4 | isles 1-4     with a pen in the hand, from thirty places of the ground in a straight line to the plate that is not lit: it stands there, and a press lights it
//   node tools/areas/onTheWay.ts rides zoos 1-4 | isles 1-4      the coaster's "Build" from eight sides; a ride's card under the wheel; "Extend from here" and what its tray offers; the roof, the track and the towers, each pressed where it is drawn (on the island these alone)
//   node tools/areas/onTheWay.ts names zoos 1-4                  with a viewing tower, a track and a pen in the hand: what lies under the pointer on each animal's name sign
//   node tools/areas/onTheWay.ts first isles 1-4                 "Move to another zone" on a card: what its price says in every picture of its first four seconds
//   node tools/areas/onTheWay.ts glass zoos 1-4                  a track half laid by a pen that its glass does not get into from there: what the hand says, a ring pressed, and the glass again
//   The same flags as tools/areas/twoRules.ts (--dist=DIR: a build that lies there; --jobs=N; --list; --json=FILE). SHOTS=DIR: pictures of each, with the ground drawn.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { act } from '../../src/core/frontback/actions.ts'
import { headM, postAt } from '../../src/core/frontback/line.ts'
import { runFor } from '../../src/core/frontback/coaster.ts'
import { cellOf, sideOf, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { stood } from '../../src/core/frontback/coasterAct.ts'
import { goesOn, nextPieces, type Half } from '../../src/core/frontback/coasterWay.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import { glassTo, leadsIn, waysLeft } from '../../src/core/frontback/tunnelWay.ts'
import { areaSpec } from '../../src/core/data/areas.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { createRng } from '../../src/core/rng.ts'
import { runRules, type Asked, type Hooked } from './twoRules/harness.ts'
import { LISTS, clear, isleOf, open, parkOf, press, text } from './twoRules/page.ts'
import { clickAt, over, purse } from './twoRules/prices.ts'

const M = 24, BACK = 1.2247, STEP = 12
interface At { readonly x: number; readonly y: number }
const shots = process.env.SHOTS
/** A picture with the ground in it: the other tools paint none. */
async function shot({ page, seed, step }: Asked, name: string): Promise<void> {
  if (!shots) return
  mkdirSync(shots, { recursive: true })
  await page.evaluate(() => { (window as Hooked).__blind = false })
  await step(0.05)
  await page.screenshot({ path: join(shots, `${name}-${seed}.jpg`), type: 'jpeg', quality: 82 })
  await page.evaluate(() => { (window as Hooked).__blind = true })
}
/** The pointer goes there in a straight line, so many dots between two pictures; `each`: asked at every one. */
async function goes({ page, step }: Asked, from: At, to: At, each?: () => Promise<void>): Promise<void> {
  const n = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP))
  for (let i = 1; i <= n; i++) { await page.mouse.move(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n); await step(0.017); await each?.() }
}
const boxOf = ({ page }: Asked, sel: string): Promise<(At & { readonly top: number; readonly left: number; readonly w: number; readonly h: number }) | null> => page.evaluate((s) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, left: r.left, w: r.width, h: r.height } }, sel)
/** Whether what lies under a place of the page is one of these. */
const isOn = ({ page }: Asked, at: At, sel: string): Promise<boolean> => page.evaluate(([x, y, s]) => !!document.elementFromPoint(x as number, y as number)?.closest(s as string), [at.x, at.y, sel] as const)
const click = async ({ page, step }: Asked): Promise<void> => { await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.15) }

// ---------------------------------------------------------------- the two ways to serve a pen

async function plates(asked: Asked, list: typeof LISTS.animals, tile: string, way: string): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 80)
  await open(asked, list)
  if (!(await press(asked, tile))) return row('plates', 'a pen in the hand', 'none', `no tile ${tile}`)
  const starts: At[] = Array.from({ length: 30 }, (_, i) => ({ x: 340 + (i % 6) * 160, y: 100 + Math.floor(i / 6) * 105 }))
  // Where the two stand, if ever they do: in a build that lets them go they come over ground that offers both.
  let stood: At | null = null
  const see = async (): Promise<void> => { stood ??= await boxOf(asked, `${way}:not(.on)`) }
  for (const s of starts) { await page.mouse.move(s.x, s.y); await step(0.1); await see(); if (stood) break }
  await shot(asked, 'plates-ground')
  for (const s of starts) {
    await page.mouse.move(s.x, s.y)
    await step(0.1)
    await see()
    const to = (await boxOf(asked, `${way}:not(.on)`)) ?? stood
    if (!to) { row('plates, no choice here', `from ${s.x},${s.y}`, '', `the hand: ${(await text(page, '.run-hand, .ar .tip')).slice(0, 120)}`); continue }
    await goes(asked, s, to)
    const there = await isOn(asked, to, way)
    row('plates, the way there', `from ${s.x},${s.y}`, there ? '' : 'gone', there ? '' : 'the ground lies under the pointer')
    if (s === starts[14]) await shot(asked, 'plates-there')
  }
  // And pressed, the other is lit, with the pointer still on it.
  const other = await boxOf(asked, `${way}:not(.on)`), name = (): Promise<string | null> => page.evaluate((w) => document.querySelector<HTMLElement>(`${w}.on`)?.dataset.v ?? null, way), was = await name()
  if (other) { await page.mouse.move(other.x, other.y); await step(0.05); await click(asked); const now = await name(); row('plates, pressed', `${was} to ${now}`, now !== was ? '' : 'dark') } else if (stood) row('plates, pressed', 'the other', 'gone')
  await clear(asked)
}

// ---------------------------------------------------------------- rides

/** So many metres east and south of the site's corner, `up` over the ground, as a place of the page. */
async function onPage({ page }: Asked): Promise<(x: number, z: number, up?: number) => At> {
  // A square that lies on the page with the one east of it and the one south.
  const [o, a, b, c] = await page.evaluate(() => { const g = (window as Hooked).__run!; for (let k = 0; k < 570; k++) { if (k % 30 > 27) continue; const all = [k, k + 1, k + 30].map((q) => g.screenAt(q)); if (all.every((p) => p !== null)) return [k, ...all] as const } return [0, null, null, null] as const }) as readonly [number, At, At, At]
  return (x, z, up = 0) => { const gx = (x - BACK * up) / 24 - 0.5 - (o % 30), gz = (z - BACK * up) / 24 - 0.5 - Math.floor(o / 30); return { x: a!.x + (b!.x - a!.x) * gx + (c!.x - a!.x) * gz, y: a!.y + (b!.y - a!.y) * gx + (c!.y - a!.y) * gz } }
}
const say = (o: At): string => `${o.x.toFixed(0)},${o.y.toFixed(0)}`

/** Places of what is drawn of a coaster and a gondola: its raised track, its roof, its towers. Metres from the site's corner, `up` over the ground. */
interface Place { readonly what: string; readonly id: number; readonly x: number; readonly z: number; readonly up: number }
function drawnOf(park: FbPark, c: NonNullable<FbPark['coasters']>[number] | undefined, l: NonNullable<FbPark['lines']>[number] | undefined): readonly Place[] {
  const places: Place[] = [], put = (what: string, id: number, x: number, z: number, up: number): void => void places.push({ what, id, x: x * M, z: z * M, up })
  if (c) {
    const run = runFor(c)!, high = run.points.filter((p) => p.h > 7)
    for (let i = 0; i < 10; i++) { const p = high[Math.floor((i + 0.5) * high.length / 10)]; if (p) put('a coaster, its raised track', c.id, p.x, p.y, p.h) }
    // The roof lies over the rails, on that side of the station's middle the train goes by, whichever way it is turned (coasterScene.ts STATION_YAW, which only the page can load).
    const yaw = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[c.station.turn], cos = Math.cos(yaw), sin = Math.sin(yaw)
    for (const b of [-6, -15]) for (const a of [-12, 0, 12]) places.push({ what: 'a coaster, its roof', id: c.id, x: (xOf(c.station.corner) + 1) * M + a * cos + b * sin, z: (yOf(c.station.corner) + 1) * M - a * sin + b * cos, up: 15 })
  }
  for (const p of l?.posts ?? []) if (p.what === 'mast') { const q = postAt(p); put('a gondola, its tower', l!.id, q.x, q.y, headM(park, p) * 0.6) }
  return places
}
/** The ride whose card is open, by its name. */
const rideOpen = ({ page }: Asked): Promise<string | null> => page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>('.run-ride')].find((x) => x.getBoundingClientRect().width > 0); return e ? e.querySelector('input')?.value ?? 'a ride' : null })

async function rides(asked: Asked): Promise<void> {
  const { page, step, row, seed } = asked
  // The view from far enough that the first three squares lie on the page for the measure of it.
  await purse(asked, 900)
  const start = await parkOf(page), rich: FbPark = { ...start, cashM: 900, round: Math.max(start.round, 3) }
  await page.evaluate(() => { const r = (window as Hooked).__run!.run() as { park: { round: number; opened?: number }; coaster?: number }; r.park = { ...r.park, round: Math.max(r.park.round, 3) }; r.coaster ??= 1 })
  const lay = [seed, seed + 7, seed + 14].map((n) => goodCoaster(rich, createRng(n), 90, 60)).find((a) => a?.type === 'coaster' && a.do === 'lay' && act(rich, a).ok)
  const line = [1, 2, 3, 4, 5, 6].map((k) => goodLine(rich, createRng(seed + k), 60, 0)).find((l) => l?.type === 'line' && l.do === 'lay' && !l.ring && l.posts.every((p) => p.what !== 'mouth') && act(rich, l).ok)

  // ---- the coaster's "Build": half laid in chalk, taken up, and brought home.
  if (lay?.type === 'coaster' && lay.do === 'lay') {
    await page.evaluate((chalk) => { const r = (window as Hooked).__run!.run() as { park: object }; r.park = { ...r.park, chalk } }, { station: lay.station, before: lay.track.slice(0, Math.max(2, Math.floor(lay.track.length * 0.6))), after: [] })
    await step(0.3)
    await open(asked, LISTS.rides)
    await press(asked, '[data-id="coaster:lay"]')
    await step(0.3)
    if (!(await press(asked, '[data-action="co-home"]'))) row('coaster, Build', 'the way home', 'none', await text(page, '.b-tray, .fb-pal'))
    await step(0.4)
    const YES = '.run-hand [data-action="co-yes"]', first = await boxOf(asked, YES)
    if (!first) row('coaster, Build', 'the button', 'none', await text(page, '.run-hand'))
    else for (let k = 0; k < 8; k++) {
      const from = { x: Math.min(1270, Math.max(10, first.x + 330 * Math.cos((k * Math.PI) / 4))), y: Math.min(620, Math.max(12, first.y + 260 * Math.sin((k * Math.PI) / 4))) }
      await page.mouse.move(from.x, from.y)
      await step(0.1)
      const was = (await boxOf(asked, YES))!
      let most = 0
      await goes(asked, from, was, async () => { const b = await boxOf(asked, YES); most = Math.max(most, b ? Math.hypot(b.x - was.x, b.y - was.y) : 999) })
      const on = await isOn(asked, was, YES)
      if (k === 2) await shot(asked, 'build-there')
      row('coaster, Build', `from ${say(from)}`, on && most < 1 ? '' : 'walks', `moved ${most.toFixed(0)} dots, and the pointer is ${on ? 'on it' : 'on the ground'}`)
    }
    // Pressed, it stands: its card under the wheel, and what is drawn of it, are asked of this one.
    if (first) { const yes = (await boxOf(asked, YES))!; await page.mouse.move(yes.x, yes.y); await step(0.05); await click(asked); await step(0.3); row('coaster, Build pressed', 'it stands', (await parkOf(page)).coasters?.length ? '' : 'plan', await text(page, '.run-ride')) }
    await clear(asked)
  }
  if (line) await page.evaluate((a) => (window as Hooked).__run!.act(a as never), line)
  await step(0.3)
  const park = await parkOf(page), c = park.coasters?.at(-1), l = park.lines?.at(-1)
  for (const [kind, id] of [['coaster', c?.id], ['gondola', l?.id]] as const) {
    if (id === undefined) { row('ride, card under the wheel', kind, 'none', 'none could be laid'); continue }
    await page.evaluate(([k, n]) => { const r = (window as Hooked).__run!; r.act({ type: k === 'coaster' ? 'coaster' : 'line', do: 'set', id: n, set: { open: true } } as never) }, [kind, id] as const)
    await open(asked, LISTS.rides)
    await press(asked, kind === 'coaster' ? `[data-id="coaster:${id}"]` : `[data-id="${id}"], [data-id="line:${id}"]`)
    await step(1.5)
    const card = await boxOf(asked, '.run-ride')
    if (!card) { row('ride, card under the wheel', kind, 'none', 'no card'); continue }
    await goes(asked, { x: card.x - 260, y: card.y }, { x: card.x, y: card.y + card.h * 0.25 })
    await step(0.2)
    const top = (await boxOf(asked, '.run-ride'))!.top
    let most = 0
    for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, 90); for (let i = 0; i < 12; i++) { await page.waitForTimeout(12); await step(0.017) } most = Math.max(most, Math.abs((await boxOf(asked, '.run-ride'))!.top - top)) }
    await shot(asked, `wheel-${kind}`)
    const went = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.run-ride .paper')].map((e) => e.scrollTop)))
    row('ride, card under the wheel', kind, most < 2 ? '' : 'slides', `its text went ${went.toFixed(0)} dots, the card ${most.toFixed(0)}`)
    await clear(asked)
  }
  // ---- "Extend from here"
  if (l && !l.ring) {
    await open(asked, LISTS.rides)
    await press(asked, `[data-id="${l.id}"], [data-id="line:${l.id}"]`)
    await step(1.2)
    // The tray shut, as it is for whoever opened the card from the ground.
    await page.evaluate(() => document.querySelector<HTMLElement>('.b-sign[data-sign="rides"].on')?.click())
    await step(0.3)
    if (!(await boxOf(asked, '.run-ride'))) { await page.evaluate((id) => { void id }, l.id) }
    const at = await onPage(asked), end = l.posts.at(-1)!, q = postAt(end), p = at(q.x * M, q.y * M, 5)
    await page.mouse.move(p.x - 30, p.y - 20); await step(0.05); await goes(asked, { x: p.x - 30, y: p.y - 20 }, p); await click(asked); await step(0.3)
    if (!(await boxOf(asked, '[data-action="onward"]'))) row('gondola, Extend from here', 'the button', 'none', `pressed ${say(p)}: ${(await text(page, '.run-ride')).slice(0, 160)}`)
    else {
      await press(asked, '[data-action="onward"]')
      await step(0.4)
      const has = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-action="next"]')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.dataset.next))
      await page.mouse.move(640, 380); await step(0.2)
      await shot(asked, 'extend')
      row('gondola, Extend from here', 'its tray', has.length >= 4 ? '' : 'shut', `offers ${has.join(', ') || 'nothing'}; the hand: ${await text(page, '.run-hand')}`)
    }
    await clear(asked)
  }
  // ---- what is drawn of them, pressed
  await page.evaluate(() => document.querySelector<HTMLElement>('.b-sign.on[data-b^="sign:"]')?.click())
  await step(0.2)
  // Asked anew for each: a card that opens has the map go aside for it.
  const places = drawnOf(park, c, l)
  for (const { what, id, x, z, up } of places) {
    await clear(asked)
    await step(0.6)
    const p = (await onPage(asked))(x, z, up)
    if (p.x < 20 || p.y < 20 || p.x > 1260 || p.y > 640 || !(await isOn(asked, p, 'canvas'))) continue
    await page.mouse.move(p.x - 6, p.y - 4); await page.mouse.move(p.x, p.y); await step(0.1)
    await click(asked)
    const title = await rideOpen(asked), name = (what.startsWith('a coaster') ? c! : l!).name
    row(what, `${id} at ${say(p)}`, title === name ? '' : 'mute', title === name ? '' : `${title ?? 'no card of a ride'}; open: ${(await text(page, '.run-animal, .fb-card, .b-win')).slice(0, 60)}`)
  }
  await shot(asked, 'clicked')
}

/** On the island: a coaster and a gondola set in one of his zones by the act, and what is drawn of them pressed. */
async function isleRides(asked: Asked): Promise<void> {
  const { page, step, row, seed } = asked
  await purse(asked, 900)
  let laid = 0
  for (const a of (await isleOf(page)).areas.filter((x) => x.site.pens.length)) {
    if (laid) break
    const site = { ...a.site, cashM: 900 }, acts = [[seed, seed + 7, seed + 14, seed + 21].map((n) => goodCoaster(site, createRng(n), 60, 40)).find((x) => x && act(site, x).ok), Array.from({ length: 24 }, (_, k) => goodLine(site, createRng(seed + k), 40, 0)).find((x) => x && act(site, x).ok)]
    for (const x of acts) if (x && (await page.evaluate(([area, action]) => (window as Hooked).__areas!.act({ do: 'site', area, action } as never), [a.id, x] as const))) laid++
    await step(0.3)
    const now = (await isleOf(page)).areas.find((x) => x.id === a.id)!.site, c = now.coasters?.at(-1), l = now.lines?.at(-1), s = areaSpec(a.id)
    for (const { what, id, x, z, up } of drawnOf(now, c, l)) {
      await clear(asked)
      await over(asked, a.id, cellOf(Math.floor(x / M), Math.floor(z / M)), 150)
      const p = await page.evaluate(([px, pz]) => (window as Hooked).__areas!.pageOf(px!, pz!), [s.x + x - BACK * up, s.z + z - BACK * up])
      if (p.x < 20 || p.y < 20 || p.x > 1260 || p.y > 640 || !(await isOn(asked, p, 'canvas'))) continue
      await page.mouse.move(p.x - 6, p.y - 4); await page.mouse.move(p.x, p.y); await step(0.1)
      await click(asked)
      const title = await rideOpen(asked), name = (what.startsWith('a coaster') ? c! : l!).name
      if (title !== name) await shot(asked, `mute-${a.id}-${Math.round(p.x)}-${Math.round(p.y)}`)
      row(what, `${a.id} ${id} at ${say(p)}`, title === name ? '' : 'mute', title === name ? '' : `${title ?? 'no card of a ride'}; open: ${(await text(page, '.run-animal, .fb-card, .b-win, .ar .card')).slice(0, 60)}`)
    }
  }
  if (!laid) row('a ride on the island', 'any', '', 'none could be laid')
}

// ---------------------------------------------------------------- glass that does not get in from there

interface Shut { readonly station: Half['station']; readonly before: Half['before']; readonly at: At; readonly pen: string; readonly rings: readonly number[] }
/** Tracks half laid whose glass does not get in at the first asking: one that does when every way in is looked through, and one that does not and can be led to where it does. */
function shutOnes(park: FbPark, seed: number, seen: (at: At) => boolean): { readonly late?: Shut; readonly shut?: Shut } {
  const rng = createRng(seed), spots = stationSpots(park), out: { late?: Shut; shut?: Shut } = {}
  for (let k = 0; k < 2500 && !(out.late && out.shut); k++) {
    const pen = park.pens[k % park.pens.length]!, half = Math.floor(sideOf(pen) / 2) + 0.5, at = { x: xOf(pen.corner) + half, y: yOf(pen.corner) + half }, { corner, turn, door } = spots[rng.int(spots.length)]!.post, station = { corner, turn, door, flip: k % 2 === 0 }
    if (Math.hypot(xOf(corner) - at.x, yOf(corner) - at.y) > 9 || !seen(at)) continue
    const on = stood(park, station)
    if ('code' in on) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    for (let i = 0; i < 1 + (k % 3); i++) { const next = nextPieces(on.park, h, 2).filter((n) => !n.closes); if (next.length) h = { ...h, before: [...h.before, next[rng.int(next.length)]!.to] } }
    if (!h.before.length || !goesOn(on.park, h, 3)) continue
    const no = glassTo(on.park, h, at)
    if (!('code' in no) || no.code !== 'glass' || no.why !== 'reach') continue
    let more: ReturnType<typeof glassTo> = no
    while ('code' in more && waysLeft(h.before)) more = glassTo(on.park, h, at)
    const steps = leadsIn(on.park, h, at, h.before.at(-1)!.up)
    let s = steps.next()
    while (!s.done) s = steps.next()
    const one: Shut = { station, before: h.before, at, pen: pen.name, rings: s.value }
    if (!('code' in more)) out.late ??= one
    else if (one.rings.length) out.shut ??= one
  }
  return out
}
async function glass(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900)
  await page.evaluate(() => { const r = (window as Hooked).__run!.run() as { park: { round: number }; coaster?: number }; r.park = { ...r.park, round: Math.max(r.park.round, 3) }; r.coaster ??= 1 })
  await step(0.2)
  const spot = await onPage(asked), clear = (at: At): boolean => { const p = spot(at.x * M, at.y * M); return p.x > 120 && p.x < 1160 && p.y > 80 && p.y < 560 }
  const { late, shut } = shutOnes({ ...(await parkOf(page)), cashM: 900 }, asked.seed, clear), no = /Cannot get in|cannot get in|Must go through/
  // Each on a page of its own: the hand keeps the track it has.
  const isLate = asked.only === 'late', what = isLate ? 'glass that gets in after all' : 'glass, no way in from there', found = isLate ? late : shut
  if (!found) return row(what, 'a track', '', 'none found on this site')
  await page.evaluate((chalk) => { const r = (window as Hooked).__run!.run() as { park: object }; r.park = { ...r.park, chalk } }, { station: found.station, before: found.before, after: [] })
  await step(0.3)
  await open(asked, LISTS.rides)
  await press(asked, '[data-id="coaster:lay"]')
  await step(0.3)
  if (!(await page.evaluate(() => document.querySelector('[data-action="co-glass"]')?.matches('.on, [aria-pressed="true"]')))) await press(asked, '[data-action="co-glass"]')
  let frames = 0
  /** Till the hand has looked through what there is: that it gets in, or that a ring is to be clicked. */
  const into = async (): Promise<string> => {
    const p = (await onPage(asked))(found.at.x * M, found.at.y * M)
    await page.mouse.move(p.x - 8, p.y - 6); await step(0.05); await page.mouse.move(p.x, p.y); await step(0.05)
    let said = await text(page, '.run-hand')
    for (frames = 0; frames < 400 && no.test(said) && !/ring/.test(said); frames += 10) { for (let i = 0; i < 10; i++) await step(0.017); said = await text(page, '.run-hand') }
    return said
  }
  const says = await into(), after = frames
  await shot(asked, isLate ? 'glass-late' : 'glass-refused')
  if (isLate) row(what, found.pen, no.test(says) || !says ? 'refused' : '', `"${says}" after ${after} frames`)
  else {
    // The rings are the scene's: where they are is asked of the rules, by which the hand has them too.
    const ring = found.rings[0]!, p = (await onPage(asked))((xOf(ring) + 0.5) * M, (yOf(ring) + 0.5) * M)
    await page.mouse.move(p.x - 8, p.y - 6); await step(0.05); await page.mouse.move(p.x, p.y); await step(0.1); await click(asked); await step(0.2)
    const then = await into()
    await shot(asked, 'glass-in')
    row(what, found.pen, no.test(then) || !then ? 'shut' : '', `"${says}" after ${after} frames; the ring at ${Math.round(p.x)},${Math.round(p.y)} pressed, and then "${then}"`)
  }
}

// ---------------------------------------------------------------- with something in the hand, on a name

async function names(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900)
  await page.evaluate(() => { const r = (window as Hooked).__run!.run() as { park: { round: number }; coaster?: number }; r.park = { ...r.park, round: Math.max(r.park.round, 3) }; r.coaster ??= 1 })
  const signs = (): Promise<(At & { readonly pen: number })[]> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fb-name')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { pen: Number(e.dataset.pen), x: r.left + r.width / 2, y: r.top + r.height / 2 } }))
  for (const [what, list, tile] of [['a viewing tower', LISTS.build, '[data-action="tower"]'], ['a track', LISTS.rides, '[data-id="coaster:lay"]'], ['a gondola', LISTS.rides, '[data-id="lay"], [data-id="line:lay"]']] as const) {
    await open(asked, list)
    // Its tile may lie past the end of the list, which slides.
    await page.evaluate((t) => document.querySelector(t)?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, inline: 'center', block: 'nearest' }), tile)
    await step(0.2)
    if (!(await press(asked, tile)) || !(await boxOf(asked, '.dp-tile.on'))) { row(`on a name, with ${what}`, 'the hand', 'none'); continue }
    await step(0.2)
    for (const pen of (await parkOf(page)).pens.slice(0, 5)) {
      // Near enough that its name hangs there, and the pointer comes to it from the side.
      const spot = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), pen.corner)
      if (!spot || spot.x < 60 || spot.y < 60 || spot.x > 1220 || spot.y > 560) continue
      await page.mouse.move(spot.x, spot.y)
      for (let k = 0; k < 2; k++) { await page.mouse.wheel(0, -100); await step(0.5) }
      const s = (await signs()).find((x) => x.pen === pen.id)
      if (s && s.x > 10 && s.y > 10 && s.x < 1270 && s.y < 560) {
        await goes(asked, { x: s.x - 60, y: s.y + 40 }, s)
        const under = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x!, y!); return e instanceof HTMLCanvasElement ? '' : `${e?.className} ${e?.getAttribute('title') ?? ''}` }, [s.x, s.y])
        // A list or a card may lie there: that is no name.
        if (!under || /fb-name|line-board|fb-sale/.test(under)) row(`on a name, with ${what}`, pen.name, under ? 'takes' : '', under)
      }
      for (let k = 0; k < 2; k++) { await page.mouse.wheel(0, 100); await step(0.3) }
    }
    await shot(asked, `names-${what.split(' ').at(-1)}`)
    await clear(asked)
  }
}

// ---------------------------------------------------------------- a price that is not known yet

async function first(asked: Asked): Promise<void> {
  const { page, step, row } = asked
  const isle = await isleOf(page)
  for (const a of isle.areas) for (const pen of a.site.pens.slice(0, 1)) {
    await clear(asked)
    await over(asked, a.id, pen.corner + 31, 130)
    const at = (await page.evaluate(() => (window as Hooked).__areas!.signs())).find((s) => s.pen === pen.id)
    if (!at) continue
    await clickAt(asked, { x: at.left + at.width / 2, y: at.top + at.height / 2 })
    const said: string[] = []
    // As he sees it: what is hidden is not there, and its room is.
    for (let i = 0; i < 90; i++) { const s = await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.run-animal [data-action="crate"]')].find((e) => /^Move to another zone/.test(e.innerText.trim())); return b && b.getBoundingClientRect().width > 0 ? `${b.innerText.replace(/\s+/g, ' ').trim()} (${b.getBoundingClientRect().width.toFixed(0)} wide)` : '' }); if (s && said.at(-1) !== s) said.push(s); await step(0.045) }
    if (!said.length) continue
    const sums = said.flatMap((s) => /\$[\d.]+[MK]/.exec(s)?.[0] ?? [])
    row('Move to another zone', pen.name, !sums.length ? 'mute' : new Set(sums).size > 1 ? 'changes' : '', said.join(' | '))
  }
}

const none = async (): Promise<void> => {}
const ONE = { isles: [''], zoos: [''] } as const
await runRules(import.meta.filename, {
  plates: { zoos: (a) => plates(a, LISTS.animals, '.fb-pal [data-action="hold"][data-sort="pen"]:not(.roomless)', '.ways-at [data-action="way"]'), isles: (a) => plates(a, LISTS.animals, '.ar .tools [data-a="hold"][data-v*=\'"kind":"pen"\']:not([data-in])', '.ar .just [data-a="way"]'), parts: ONE },
  rides: { zoos: rides, isles: isleRides, parts: ONE },
  glass: { zoos: glass, isles: none, parts: { isles: [''], zoos: ['late', 'shut'] } },
  names: { zoos: names, isles: none, parts: ONE },
  first: { zoos: none, isles: first, parts: ONE },
})
