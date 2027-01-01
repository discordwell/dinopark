/** day-7, 2026-12-27 (D361): "A click for the golden statue seemed to do nothing, and a second one bought another." From high up a statue is a few pixels, and the hand went on holding it. */
import { afterEach, expect, it, vi } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { reading } from '../../core/frontback/hand.ts'
import { TURNS, type FbPark } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { tunnelFeeds } from '../../core/frontback/serves.ts'
import { playRunning } from '../../core/running/play.ts'
import { NOT_HERE, STATUE_STANDS } from '../../core/view/gardenWords.ts'
import { createGardenHand } from './gardenHand.ts'
import { firstWith } from '../../core/testing/isleWith.ts'

/** What hears a click, with the panel it was given to. */
const hears: { readonly on: Record<string, unknown>; readonly click: (e: unknown) => void }[] = []
/** A button of a card pressed. */
function presses(card: string, action: string): void {
  const button = { dataset: { action }, closest: () => button }
  for (const h of hears) if (String(h.on.className).split(' ').includes(card)) { h.on.contains = () => true; h.click({ target: button }) }
}

/** As much of a page as the hand needs. */
function fakePage(): HTMLElement {
  hears.length = 0
  const el = (): Record<string, unknown> => {
    const on: Record<string, unknown> = { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, addEventListener(what: string, click: (e: unknown) => void) { if (what === 'click') hears.push({ on, click }) }, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null, matches: () => false, contains: () => false }
    return on
  }
  vi.stubGlobal('HTMLSelectElement', class {})
  vi.stubGlobal('document', { createElement: el, activeElement: null })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 800)
  return el() as unknown as HTMLElement
}
afterEach(() => vi.unstubAllGlobals())

/** 2026-12-29: "Nothing to remove here." stood under the pointer right after the click that had removed something, and read as if it had failed. */
it('after a piece is taken away the hand says nothing till the pointer has gone on, and then again that nothing is there', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  hand.hold('lamp')
  let at = { x: 0, z: 0 }
  for (let n = 0; n < 4000; n += 7) { at = { x: (n % 110) * 6 + 30, z: Math.floor(n / 110) * 12 + 60 }; const now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) break }
  hand.click(at)
  const lamp = middleOf(park.decor!.at(-1)!), many = park.decor!.length, says = (p: { x: number; z: number }): string[] => hand.frame(p)!.lines.map((l) => l.text)
  hand.hold('take')
  expect(says(lamp).join()).not.toBe(NOT_HERE.taken)
  hand.click(lamp)
  expect(park.decor!).toHaveLength(many - 1)
  expect(says(lamp)).toEqual([])
  expect(says({ x: lamp.x + 2, z: lamp.z })).toEqual([])
  expect(says({ x: lamp.x + 30, z: lamp.z + 30 })).toEqual([NOT_HERE.taken])
  expect(says(lamp)).toEqual([NOT_HERE.taken])
}, 60_000)

/** 2026-12-29, found by hand (tools/areas/hands.ts): a row began at the first place the mouse told of after the press. A quick pull lost its first hedges, and one that left the zone all of them, without a word. */
it('a row begins where he pressed, however far the mouse is when it first tells of the pull; and one that leaves his ground lies as far as that goes', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  hand.hold('hedge')
  const good = (p: { x: number; z: number }): boolean => { const now = hand.frame(p); return now !== null && now.ghost.length > 0 && !now.lines.some((l) => l.bad) }
  const rows: { x: number; z: number }[] = []
  for (let n = 0; n < 6000 && rows.length < 2; n++) { const p = { x: (n % 100) * 6 + 33, z: Math.floor(n / 100) * 6 + 33 }; if ([0, 6, 12, 18, 24].every((dx) => good({ x: p.x + dx, z: p.z })) && rows.every((r) => Math.abs(r.z - p.z) > 40)) rows.push(p) }
  const [a, b] = rows as [{ x: number; z: number }, { x: number; z: number }], near = (p: { x: number; z: number }): number => park.decor?.filter((d) => d.kind === 'hedge' && Math.hypot(middleOf(d).x - p.x, middleOf(d).z - p.z) < 5).length ?? 0
  hand.drawn({ x: a.x + 24, z: a.z }, true, a)
  expect([0, 6, 12, 18, 24].map((dx) => near({ x: a.x + dx, z: a.z }))).toEqual([1, 1, 1, 1, 1])
  // Out over the fence at the zoo's north end: what lies before it stands, and the first of it is where he pressed.
  const had = park.decor!.length
  hand.drawn({ x: b.x, z: 1 }, false, b)
  hand.drawn({ x: b.x, z: 1 }, true, b)
  expect(near(b)).toBe(1)
  expect(park.decor!.length).toBeGreaterThan(had)
}, 60_000)

/** 2026-12-28, found by hand (tools/areas/hands.ts): the hand still waited to hear whose the next statue is, so whatever he then took up by its card to move could be set down nowhere. */
it('a statue set down, and Escape: it is moved by its card, and so is a lamp', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  let from = 0
  const free = (): { x: number; z: number } => { for (; from < 4000; from += 7) { const at = { x: (from % 110) * 6 + 30, z: Math.floor(from / 110) * 12 + 60 }, now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) { from += 7; return at } } throw new Error('no free place') }
  for (const kind of ['lamp', 'statue'] as const) { hand.hold(kind); hand.click(free()) }
  for (const escape of [true, false]) for (const kind of ['lamp', 'statue'] as const) {
    if (escape) hand.putDown()
    else { hand.hold('statue'); hand.click(free()) }
    const was = park.decor!.find((d) => d.kind === kind)!, many = park.decor!.length
    hand.open(was.id)
    presses('run-piece', 'move')
    expect(hand.holding()).toBe(kind)
    hand.click(free())
    expect(park.decor!.some((d) => d.id === was.id)).toBe(false)
    expect(park.decor!).toHaveLength(many)
    expect(hand.holding()).toBe(null)
  }
}, 60_000)

it('one press sets one statue: the hand waits to hear whose the next is, and holds other things as it did', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const heard: string[] = [], hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play: (s) => void heard.push(s), screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  const of =(kind: string): number => (park.decor ?? []).filter((d) => d.kind === kind).length, words = (): string => hand.shelf(null).under ?? ''
  /** The next free place from here on: where the hand says that a press sets it. */
  let from = 0
  const free = (): { x: number; z: number } => { for (; from < 4000; from += 7) { const at = { x: (from % 110) * 6 + 30, z: Math.floor(from / 110) * 12 + 60 }, now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) { from += 40; return at } } throw new Error('no free place') }
  hand.hold('statue')
  const first = free(), chosen = /class="on" data-action="whose" data-i="(\d+)"/.exec(words())![1]!
  expect(hand.click(first)).toBe(true)
  expect(of('statue')).toBe(1)
  // It is said, in the list and at the pointer; and nobody is in the hand.
  expect(words()).toContain(STATUE_STANDS)
  expect(words()).not.toMatch(/class="on" data-action="whose"/)
  expect(hand.frame({ x: first.x + 60, z: first.z })).toMatchObject({ ghost: [], lines: [{ text: STATUE_STANDS }] })
  for (const dx of [0, 6, 30, 90]) hand.click({ x: first.x + dx, z: first.z + dx })
  expect(of('statue')).toBe(1)
  expect(hand.holding()).toBe('statue')
  // Whose the next is, he says: the same animal's again, if he likes.
  hand.pressed('whose', { i: chosen } as unknown as DOMStringMap)
  expect(words()).not.toContain(STATUE_STANDS)
  hand.click(free())
  expect(of('statue')).toBe(2)
  // A lamp stays in the hand for the next, as it did.
  hand.hold('lamp')
  const lamps = of('lamp')
  hand.click(free())
  hand.click(free())
  expect(of('lamp')).toBe(lamps + 2)
  // One that came along for nothing and the next that is paid for alike (2026-12-29: the hedge was put away the first time and stayed the second).
  park = { ...park, brought: [{ key: 1, kind: 'bench', look: 0, ink: 0, turn: 'south', n: 1 }] }
  hand.hold('bench')
  from = 0
  const cash = park.cashM
  hand.click(free())
  park = { ...park, brought: [] }
  expect([hand.holding(), park.cashM]).toEqual(['bench', cash])
  hand.click(free())
  expect(hand.holding()).toBe('bench')
  expect(park.cashM).toBeLessThan(cash)
  hand.putDown()
  // With nothing in the hand one that stands is pulled to where it is let go, and is back where it was if that is no place for it.
  const lamp = park.decor!.findLast((d) => d.kind === 'lamp')!, stood = middleOf(lamp)
  expect(hand.pulls({ x: 2, z: 2 })).toBe(false)
  hand.hold('lamp')
  from = 0
  const to = free()
  hand.putDown()
  expect(hand.pulls(stood)).toBe(true)
  hand.drawn({ x: to.x - 12, z: to.z }, false)
  expect(hand.holding()).toBe('lamp')
  hand.drawn(to, true)
  const now = park.decor!.findLast((d) => d.kind === 'lamp')!
  expect([of('lamp'), hand.holding(), hand.pulling()]).toEqual([lamps + 2, null, false])
  expect(Math.hypot(middleOf(now).x - to.x, middleOf(now).z - to.z)).toBeLessThan(30)
  expect(hand.pulls(middleOf(now))).toBe(true)
  hand.drawn({ x: to.x + 30, z: to.z }, false)
  hand.drawn(null, true)
  expect([park.decor!.some((d) => d.id === now.id), hand.holding(), hand.pulling()]).toEqual([true, null, false])
  // What is built for somebody (13 "People") is on no tile before the first of it; from then on its tile is there. The hand holds it as any other.
  const tiles = (): readonly string[] => hand.shelf(null).tiles.map((t) => t.id)
  expect(tiles()).not.toContain('telescope')
  hand.hold('telescope', true)
  expect(hand.forOne()).toBe(true)
  const at = free()
  // It comes with its front to the player, and nothing is said but what it costs, and what of the walk's own goes for it.
  expect(hand.frame(at)!.lines.filter((l) => !/way for it/.test(l.text)).map((l) => l.text)).toEqual(['Telescope $300K'])
  hand.click(at)
  expect(['south', 'east']).toContain(park.decor!.at(-1)!.turn)
  expect([of('telescope'), hand.holding(), hand.forOne()]).toEqual([1, 'telescope', false])
  expect(tiles()).toContain('telescope')
  hand.click(free())
  expect([of('telescope'), hand.holding()]).toEqual([2, 'telescope'])
}, 60_000)

// far-faults 696, 2026-12-29: on the island the hand works on the zone he points at, and every zone numbers its own animals.
it('over the ground next door it holds what it held: the same animal’s statue, and a lamp that is moved at the price it has at home', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' }), next = playRunning(6, 'careful', { days: 8, gardens: 'none' }).run
  const parks: Record<string, FbPark> = { here: { ...run.park, cashM: 90 }, there: { ...next.park, cashM: 90 } }, went: unknown[] = []
  let on = 'here'
  const far = (of: string, pen: number): number => -(of === 'here' ? 1000 : 2000) - pen, other = (): string => (on === 'here' ? 'there' : 'here')
  const hand = createGardenHand(fakePage(), {
    park: () => parks[on]!, run: () => run, act(a) { const out = act(parks[on]!, a); if (out.ok) parks[on] = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => on, look() {}, aside() {}, covered: () => false,
    others: () => parks[other()]!.pens.map((p) => ({ pen: far(other(), p.id), species: p.species, name: p.name })), asHere: (of, pen) => (of === on ? pen : far(of, pen)),
    over: { worthM: () => 0.03, act: (...all) => { went.push(all); return true } },
  })
  const goes = (is: string): void => { hand.keeps(); on = is }
  let from = 0
  const free = (): { x: number; z: number } => { for (; from < 4000; from += 7) { const at = { x: (from % 110) * 6 + 30, z: Math.floor(from / 110) * 12 + 60 }, now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) { from += 40; return at } } throw new Error('no free place') }

  hand.hold('statue')
  const id = Number(/class="on" data-action="whose" data-i="(\d+)"/.exec(hand.shelf(null).under ?? '')![1]!), who = parks.here!.pens.find((p) => p.id === id)!.name
  goes('there')
  hand.click(free())
  expect(parks.there!.decor!.at(-1)).toMatchObject({ kind: 'statue', of: { name: who } })
  expect((parks.here!.decor ?? []).filter((d) => d.kind === 'statue')).toHaveLength(0)

  on = 'here'
  hand.putDown()
  hand.hold('lamp')
  hand.click(free())
  hand.putDown()
  const lamp = parks.here!.decor!.at(-1)!, many = (parks.there!.decor ?? []).length
  hand.open(lamp.id)
  presses('run-piece', 'move')
  expect(hand.bound(0)).toBe(false)
  goes('there')
  const at = free()
  expect(hand.frame(at)!.lines[0]!.text).toMatch(/^Lamp \$50K/)
  hand.click(at)
  // One click for the page to do in both zones, and not one act here with a number of over there.
  expect(went).toEqual([['here', lamp.id, expect.objectContaining({ kind: 'lamp' })]])
  expect((parks.there!.decor ?? []).length).toBe(many)
  expect(hand.holding()).toBe(null)
}, 60_000)

// jobs-4, 2026-12-30 (a 24 to 31): the press on a hungry animal's line gave the plain tile, and $3.3M went into a tunnel that touched no pen.
it('a tunnel taken into the hand for one animal is that one’s wherever he clicks, says what it is, and leaves the hand as it lies', () => {
  const fed = (p: FbPark, id: number): boolean => reading(p).pens.find((x) => x.pen.id === id)!.kept
  // A zoo with ground where a staff path does not feed a new one and a tunnel would.
  const { run, park, id } = firstWith(3, (n) => {
    const { run: r } = playRunning(n, 'careful', { days: 7 }), rich: FbPark = { ...r.park, cashM: 90 }, its = rich.nextId
    for (let i = 0; i < 2400; i++) { const t = act(rich, { type: 'pen', species: 'stegosaurus', corner: i >> 2, turn: TURNS[i % 4]!, fence: 'wire', way: 'back' }); if (t.ok && !fed(t.park, its) && tunnelFeeds(t.park, its)) return { run: r, park: t.park, id: its } }
    return null
  }), isFed = (p: FbPark): boolean => fed(p, id)
  let on = 'here', now = park
  const hand = createGardenHand(fakePage(), {
    park: () => now, run: () => run, act(a) { const out = act(now, a); if (out.ok) now = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => on, look() {}, aside() {}, covered: () => false,
  })
  expect(hand.digsTo(id).length).toBeGreaterThan(0)
  // Before the mouse is over the ground, and wherever it is then; a pull moves the view.
  for (const at of [null, { x: 5, z: 5 }, { x: 600, z: 400 }]) expect(hand.frame(at)!.lines.map((l) => l.text)).toEqual([expect.stringMatching(/^Tunnel \$\d/), expect.stringMatching(/^Feeds /)])
  expect([hand.draws(), hand.bound(0), hand.holding()]).toEqual([false, true, 'tunnel'])
  // Over another zone's ground nothing is laid.
  on = 'there'
  hand.click({ x: 5, z: 5 })
  expect(now).toBe(park)
  on = 'here'
  hand.click({ x: 5, z: 5 })
  expect([isFed(now), hand.holding()]).toEqual([true, null])
  // The tile itself is as it was.
  hand.hold('tunnel')
  expect([hand.draws(), hand.bound(0)]).toEqual([true, false])
}, 60_000)
