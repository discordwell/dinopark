/**
 * The Threat window answers the hand. Two strangers of 2026-12-29 pressed "Electric fence $1.0M" with money enough, five times, and nothing was bought: a row had come under the
 * pointer, and near that place the window took no click any more for as long as it was open.
 */
import { afterEach, expect, it, vi } from 'vitest'
import type { StormRow, ThreatRow } from '../../core/view/threatRows.ts'
import { createThreatCard, type ThreatCardView } from './threatCard.ts'

interface Fake { innerHTML: string; matches(s: string): boolean; readonly heard: Map<string, ((e: unknown) => void)[]> }
/** The window's element, whether the pointer is on it, and what the page itself is told. */
let made: Fake[] = [], over = false
const page = new Map<string, ((e: unknown) => void)[]>()
const hears = (on: Map<string, ((e: unknown) => void)[]>) => ({ addEventListener: (kind: string, f: (e: unknown) => void) => void on.set(kind, [...(on.get(kind) ?? []), f]), removeEventListener() {} })
function fakePage(): HTMLElement {
  const el = (): unknown => {
    const heard: Fake['heard'] = new Map(), inside = new Map<string, unknown>()
    const it = {
      style: { setProperty() {} }, dataset: {}, className: '', innerHTML: '', textContent: '', hidden: false, offsetWidth: 0, offsetHeight: 0, heard, ...hears(heard),
      append() {}, prepend() {}, before() {}, remove() {}, contains: () => true, insertAdjacentHTML() {}, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 320, height: 300 }),
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, closest: () => null, matches: (s: string) => s === ':hover' && over,
      querySelector(s: string) { if (!inside.has(s)) inside.set(s, el()); return inside.get(s) },
    }
    made.push(it as unknown as Fake)
    return it
  }
  vi.stubGlobal('window', { ...hears(page), innerWidth: 1280, innerHeight: 800 })
  vi.stubGlobal('document', { createElement: el, activeElement: null, documentElement: el(), body: el(), ...hears(new Map()) })
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '1' }))
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 800)
  for (const kind of ['HTMLInputElement', 'HTMLSelectElement', 'Element', 'HTMLElement']) vi.stubGlobal(kind, class {})
  return el() as HTMLElement
}
afterEach(() => { vi.unstubAllGlobals(); made = []; over = false; page.clear() })

const row = (key: string, more: Partial<ThreatRow> = {}): ThreatRow => ({ key, name: key, species: 'velociraptor', where: 'Zoo', when: 'any time now', soon: true, lacks: null, way: null, why: null, fence: { priceM: 1, affordable: true }, fenced: false, ...more })
/** The window over a ground whose animals can be fenced, and what there is to press on it. */
function opened(names: string[], cashM = 60, quiet: readonly string[] = [], next: readonly string[] = []) {
  const wired = new Set<string>(), helped: string[] = [], overlay = fakePage()
  let storm: StormRow | null = null
  const card = createThreatCard(overlay, { fence: (keys) => { for (const k of keys) { wired.add(k); cashM -= 1 } }, open() {}, helps: (key, how) => void helped.push(`${key}:${how}`), closes(shut) { storm = storm && { ...storm, shut } }, station: () => void helped.push('station') })
  const of = (key: string): ThreatRow => (wired.has(key) ? row(key, { fence: null, fenced: true, when: null, soon: false }) : row(key, { fence: { priceM: 1, affordable: cashM >= 1 }, next: next.includes(key) }))
  const draw = (): void => { const view: ThreatCardView = { rows: names.filter((n) => !wired.has(n)).map(of), pens: () => quiet.map(of), of, cashM, storm }; card.frame(view, 0.1) }
  const el = card.el as unknown as Fake
  card.toggle()
  draw()
  const buttons = () => [...el.innerHTML.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, says, text]) => ({ text: text!.replace(/<[^>]*>/g, ''), live: !/ disabled|aria-disabled/.test(says!), data: Object.fromEntries([...says!.matchAll(/data-([a-z]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!])) }))
  /** A press where the pointer has been all the while, as a hand that does not move gives it. */
  const press = (b: { readonly data: Record<string, string> }): void => {
    over = true
    for (const kind of ['pointermove', 'pointerdown']) for (const f of page.get(kind) ?? []) f({ clientX: 1088, clientY: 655, target: null })
    const target = { dataset: b.data, closest: () => target }
    for (const f of el.heard.get('click') ?? []) f({ target })
    draw()
  }
  return { card, el, wired, helped, names, draw, buttons, press, storms(s: StormRow | null) { storm = s; draw() }, rows: () => [...el.innerHTML.matchAll(/data-action="open" data-key="([^"]*)"/g)].map((m) => m[1]) }
}

it('answers every live button it has, wherever the pointer stands and whatever has come to it since', () => {
  const w = opened(['Frank'])
  w.press(w.buttons().find((b) => b.data.action === 'fence')!)
  expect([...w.wired]).toEqual(['Frank'])
  // Others come while it is open; the pointer goes away and comes back to where it was.
  w.names.push('Otto', 'Nell', 'Rosie')
  over = false
  w.draw()
  expect(w.rows()).toEqual(['Frank', 'Otto', 'Nell', 'Rosie'])
  for (const name of ['Otto', 'Nell', 'Rosie']) {
    const button = w.buttons().find((b) => b.data.action === 'fence' && b.data.key === name)!
    expect(button.live).toBe(true)
    w.press(button)
    expect(w.wired.has(name), name).toBe(true)
  }
  expect(w.buttons().filter((b) => b.live && b.data.action === 'fence')).toEqual([])
})

it('moves no row under the pointer: the fenced keep theirs, and whoever comes waits till it has gone', () => {
  const w = opened(['Frank', 'Otto'])
  w.press(w.buttons().find((b) => b.data.key === 'Frank' && b.data.action === 'fence')!)
  w.names.unshift('Louie')
  w.draw()
  expect(w.rows()).toEqual(['Frank', 'Otto'])
  over = false
  w.draw()
  expect(w.rows()).toEqual(['Frank', 'Otto', 'Louie'])
  // Shut and opened again it is a new one.
  w.card.toggle()
  w.draw()
  w.card.toggle()
  w.draw()
  expect(w.rows()).toEqual(['Louie', 'Otto'])
})

it('has the storm over all of them, with the zone to close, and to open again, and a station where none stands', () => {
  const w = opened([]), of = (action: string) => w.buttons().find((b) => b.data.action === action)
  expect(w.el.innerHTML).toContain('All fences hold.')
  w.storms({ where: 'Stables', month: 'June', station: false, shut: false, closingM: 6.2 })
  expect(w.el.innerHTML).toContain('Storm in June: fences without power')
  expect(w.el.innerHTML).not.toContain('All fences hold.')
  w.press(of('closes')!)
  expect(of('closes')).toMatchObject({ text: 'Closed &#10003;', data: { shut: 'yes' } })
  w.press(of('closes')!)
  expect(of('closes')).toMatchObject({ text: 'Close it about −$6M', data: { shut: 'no' } })
  w.storms({ where: 'The zoo', month: null, station: null, shut: false, closingM: 6.2 })
  expect(of('station')).toBeUndefined()
  w.storms({ where: 'Stables', month: null, station: false, shut: false, closingM: 6.2 })
  w.press(of('station')!)
  expect(w.helped).toEqual(['station'])
  expect(w.card.isOpen()).toBe(false)
})

it('lists the pens while nobody is named, and the one he fences keeps its row', () => {
  const w = opened([], 60, ['Frank', 'Otto'])
  expect(w.rows()).toEqual(['Frank', 'Otto'])
  expect(w.el.innerHTML).toContain('All fences hold.')
  expect(w.buttons().some((b) => b.text.startsWith('Fence all'))).toBe(false)
  w.press(w.buttons().find((b) => b.data.action === 'fence' && b.data.key === 'Frank')!)
  expect([...w.wired]).toEqual(['Frank'])
  expect(w.rows()).toEqual(['Frank', 'Otto'])
  expect(w.el.innerHTML).toContain('Electric fence')
})

// Out came two, and the mark had stood by one of them (704, home/answers, 2026-12-29).
it('has two that go together in one row, by both names, and fences both with one key', () => {
  const w = opened(['Archie', 'Penny', 'Otto'], 60, [], ['Archie', 'Penny'])
  expect(w.rows()).toEqual(['Archie', 'Penny', 'Otto'])
  expect(w.el.innerHTML.match(/class="who[ "]/g)).toHaveLength(2)
  expect(w.el.innerHTML.match(/>Next</g)).toHaveLength(1)
  const key = w.buttons().find((b) => b.data.action === 'both')!
  expect(key).toMatchObject({ live: true, text: 'Fence both $2.0M' })
  w.press(key)
  expect([...w.wired]).toEqual(['Archie', 'Penny'])
  // They keep their row under the pointer, with a tick; and one alone is what the window is for.
  expect(w.el.innerHTML.match(/class="who[ "]/g)).toHaveLength(2)
  expect(w.buttons().some((b) => b.data.action === 'both')).toBe(false)
  const poor = opened(['Archie', 'Penny'], 1, [], ['Archie', 'Penny'])
  expect(poor.buttons().find((b) => b.data.action === 'both')).toMatchObject({ live: false })
  expect(poor.buttons().some((b) => b.text.startsWith('Fence all'))).toBe(false)
})

// He fenced the first of two, shut the window, opened it again and pressed the second row for the second: the first's card opened (a 44 of the fourth jobs, 2026-12-30).
it('has its rows where they were when it is shut and opened again a moment later, and the weakest fence first after that', () => {
  const pens = ['Bruno', 'Daisy'], w = opened([], 60, pens), again = (seconds: number): void => { w.card.toggle(); for (let t = 0; t < seconds; t += 0.1) w.draw(); w.card.toggle(); w.draw() }
  expect(w.rows()).toEqual(['Bruno', 'Daisy'])
  w.press(w.buttons().find((b) => b.data.action === 'fence' && b.data.key === 'Bruno')!)
  over = false
  pens.reverse()
  again(5)
  expect(w.rows()).toEqual(['Bruno', 'Daisy'])
  pens.push('Ida')
  again(5)
  expect(w.rows()).toEqual(['Bruno', 'Daisy', 'Ida'])
  again(70)
  expect(w.rows()).toEqual(['Daisy', 'Bruno', 'Ida'])
})

it('fences all of them with one button, whose price is theirs together, and says what is missing where it cannot be paid', () => {
  const all = (w: ReturnType<typeof opened>) => w.buttons().find((b) => b.text.startsWith('Fence all'))
  expect(all(opened(['Frank']))).toBeUndefined()
  const poor = opened(['Frank', 'Otto', 'Nell'], 2)
  expect(all(poor)).toMatchObject({ live: false, text: 'Fence all: $3.0M', data: { needs: '3' } })
  const w = opened(['Frank', 'Otto', 'Nell'])
  w.press(all(w)!)
  expect([...w.wired]).toEqual(['Frank', 'Otto', 'Nell'])
  // Then it is said how it stands, in place of a list of ticks (2026-12-30: he pressed on the ticks).
  expect(all(w)).toBeUndefined()
  expect(w.el.innerHTML).toContain('All fences hold.')
})

it('says that all is done for a storm once there is a station, the zone is closed and everybody has a fence, and not how soon guards are there: that was taken for guards on their way (2027-01-02)', () => {
  const w = opened(['Frank']), told: StormRow = { where: 'Stables', month: 'May', station: true, shut: false, closingM: 6.2 }
  w.storms(told)
  expect(w.el.innerHTML).toContain('Close it')
  w.press(w.buttons().find((b) => b.data.action === 'fence')!)
  w.press(w.buttons().find((b) => b.data.action === 'closes')!)
  expect(w.el.innerHTML).toContain('All done.')
  expect(w.el.innerHTML).not.toMatch(/All done[^<]*guards/)
  expect(w.buttons().filter((b) => !b.live).map((b) => b.text)).not.toContain('Security station ✓')
  // He can open it again.
  expect(w.buttons().find((b) => b.data.action === 'closes')!.live).toBe(true)
})

// The fifth jobs, 2026-12-30 (a 53): "All fences hold.", and beside each animal "Fence $1.0M"; three were bought, for $3.0M, and nothing changed.
it('offers no fence for one that wire holds, and "Fence all" does not count it', () => {
  const card = createThreatCard(fakePage(), { fence() {}, open() {}, helps() {}, closes() {}, station() {} }), el = card.el as unknown as Fake
  const rows = { calm: [row('Bruno', { when: null, soon: false, holds: true }), row('Rex', { when: null, soon: false })], comes: [row('Otto'), row('Nell'), row('Ada'), row('Gus', { enough: true })] }
  const of = (key: string): ThreatRow | null => [...rows.calm, ...rows.comes].find((r) => r.key === key) ?? null, fences = (): readonly (string | undefined)[] => [...el.innerHTML.matchAll(/data-action="fence" data-key="([^"]*)"/g)].map((m) => m[1])
  card.toggle()
  card.frame({ rows: [], pens: () => rows.calm, of, cashM: 60, storm: null }, 0.1)
  expect(fences()).toEqual(['Rex'])
  card.close(); card.frame({ rows: [], pens: () => [], of, cashM: 60, storm: null }, 60)
  card.toggle()
  card.frame({ rows: rows.comes, pens: () => [], of, cashM: 60, storm: null }, 0.1)
  expect(fences()).toEqual(['Otto', 'Nell', 'Ada'])
  expect(el.innerHTML).toContain('$3.0M')
  expect(el.innerHTML).not.toContain('$4.0M')
})

// Three of seven newcomers bought fences for Daisy, beside "The first escape always comes" (2026-12-31): "It looks as if the money did nothing."
it('offers beside each name what ends its danger, and no fence where none does', () => {
  const w = opened(['Bruno']), helped: string[] = [], overlay = fakePage()
  const ways = { station: { action: 'station', data: {}, says: 'Security station', priceM: 8, from: true }, digs: { action: 'digs', data: { of: '7' }, says: 'Tunnel', priceM: 1.6 }, move: { action: 'move', data: {}, says: 'Move', priceM: 1, from: true } } as const
  const rows = [row('Daisy', { lacks: 'station', way: ways.station, why: 'The first escape always comes', first: true, guards: 27 }), row('Otto', { lacks: 'feed', way: ways.digs, why: 'Hungry' }), row('Toby', { why: 'Only a wire fence', guards: Infinity, road: ways.move }), row('Nell', { why: 'Only a wire fence' })]
  const fenced: string[] = [], card = createThreatCard(overlay, { fence: (keys) => void fenced.push(...keys), open() {}, helps: (key, { action }) => void helped.push(`${key}:${action}`), closes() {}, station() {} })
  card.toggle()
  const draw = (): void => card.frame({ rows, pens: () => [], of: (key) => rows.find((r) => r.key === key) ?? null, cashM: 60, storm: null }, 0.1)
  draw()
  const el = card.el as unknown as Fake, keys = (name: string): string[] => [...el.innerHTML.matchAll(/<button([^>]*)>/g)].map(([, says]) => says!).filter((says) => says.includes(`data-key="${name}"`) && !says.includes('"open"')).map((says) => /data-does="(\w+)"/.exec(says)?.[1] ?? /data-action="(\w+)"/.exec(says)![1]!)
  expect([keys('Daisy'), keys('Otto'), keys('Toby'), keys('Nell')]).toEqual([['station'], ['digs'], ['fence', 'move'], ['fence']])
  expect(el.innerHTML).toContain('No fence stops the first escape.')
  // And the button for all of them is for those whom a fence holds.
  expect(el.innerHTML).toMatch(/Fence the others: \$2\.0M/)
  const press = (data: Record<string, string>): void => { const target = { dataset: data, closest: () => target }; for (const f of el.heard.get('click') ?? []) f({ target }) }
  press({ action: 'all' })
  expect(fenced).toEqual(['Toby', 'Nell'])
  // They are fenced, and two that no fence helps are not: that all fences hold is not said.
  for (const i of [2, 3]) rows[i] = row(rows[i]!.key, { fence: null, fenced: true, when: null, soon: false })
  draw()
  expect(el.innerHTML).not.toContain('All fences hold')
  press({ action: 'helps', key: 'Daisy', does: 'station' })
  expect(helped).toEqual(['Daisy:station'])
  expect(w.rows()).toEqual(['Bruno'])
})
