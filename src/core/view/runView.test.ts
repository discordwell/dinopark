/** What the running zoo says of itself (R259, R268 to R270). */
import { SCREENS_OF } from './gardenWords.ts'
import { PEN_SAYS } from './runWords.ts'
import { describe, expect, it } from 'vitest'
import { MOVE } from '../data/frontBack.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { TURNS, penEnds, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import { penOptions } from '../frontback/players.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { isAt, months } from '../running/clock.ts'
import { isAbout, threatRows } from './threatRows.ts'
import { playRunning } from '../running/play.ts'
import { drawsOf } from '../running/sights.ts'
import { startRun, tickRun } from '../running/step.ts'
import type { Run } from '../running/state.ts'
import { firstWith } from '../testing/isleWith.ts'
import { whyHeld } from './penReason.ts'
import { animalView, crossedOut, handSays, offerUnread, penSays, thoughtSays, threatView, worksSays } from './runView.ts'
import { POINTED, ROOM_HELPS } from './runWords.ts'
import { towerCard, type HandFrame } from './fbView.ts'

const open = (seed: number, round: number): Run => {
  const run = startRun({ seed, endsAt: null, park: { ...parkAtRound(seed, 'follower', round), cashM: 400 } })
  for (let i = 0; i < 300; i++) tickRun(run)
  return run
}
const inHand = (run: Run, action: Extract<Action, { type: 'move' }>): HandFrame =>
  ({ corner: action.corner, side: 4, turn: action.turn, held: { kind: 'moving', id: action.id }, preview: preview(run.park, action) })

describe('what is in hand', () => {
  // whole-1 (2026-12-22): "The labels and the button added up to $1.8M", and $4.0M went: the labels were summed over the park before the click.
  it('says the whole price of the click, which the path, the lane and the move make up', () => {
    const run = open(1, 2)
    let looked = 0
    for (const pen of run.park.pens) for (let corner = 0; corner < 600; corner += 23) for (const turn of TURNS) {
      const action = { type: 'move', id: pen.id, corner, turn } as const
      const hand = inHand(run, action)
      if (!hand.preview.ok) continue
      const out = act(run.park, action)
      const priceM = out.ok ? out.priceM : NaN
      looked++
      expect(MOVE.priceM + hand.preview.laid.pathM + hand.preview.laid.laneM).toBeCloseTo(priceM, 6)
      expect(handSays(run, run.park, hand)[0]!.text).toContain(`${pen.name} $${priceM.toFixed(1)}M`)
    }
    expect(looked).toBeGreaterThan(20)
  })

  it('says why every place it cannot go is refused', () => {
    const run = open(1, 3)
    const pen = run.park.pens[0]!
    let refused = 0
    for (let corner = 0; corner < 600; corner += 11) for (const turn of TURNS) {
      const hand = inHand(run, { type: 'move', id: pen.id, corner, turn })
      if (hand.preview.ok) continue
      refused++
      expect(handSays(run, run.park, hand)[0]?.text ?? hand.preview.refusal.code).toMatch(/\.$/)
    }
    expect(refused).toBeGreaterThan(5)
  })
})

it('crosses out the views of clicked pens whose guests see lanes or yards, in the round where that counts', () => {
  const views = [3, 7, 11].flatMap((seed) => {
    const { park } = open(seed, 3)
    return park.pens.map((p) => crossedOut(park, p.id).length)
  })
  expect(views).toContain(1)
  expect(views).toContain(0)
  const early = open(3, 1).park
  for (const p of early.pens) expect(crossedOut(early, p.id)).toEqual([])
})

it('offers a tower for the cash the clock has earned, not the cash of the last click', () => {
  const frame = { signs: [], mends: [], need: { kind: 'open' } } as const
  // A pen of a third kind beside two of a kind, as a player makes one: the first place that gives a platform its three.
  const { run, park } = firstWith(1, (seed) => {
    const run = open(seed, 3), made = penOptions({ ...run.park, cashM: 1000 }, ['velociraptor', 'dilophosaurus', 'diplodocus'], () => 'wire', 60, false, false).map((a) => act({ ...run.park, cashM: 1000 }, a)).find((o) => o.ok && o.park.pens.some((p) => towerCard(o.park, p.id).offer))
    return made?.ok ? { run, park: made.park } : null
  }, 24, 'a place for a pen of a third kind by which a platform sees three')
  run.park = { ...park, cashM: 0 }
  run.flowM = 0
  const pen = run.park.pens.find((p) => animalView(run, p.id, null, frame)!.tower.offer)!.id
  expect(animalView(run, pen, null, frame)!.tower.offer!.affordable).toBe(false)
  run.flowM = 50
  expect(animalView(run, pen, null, frame)!.tower.offer!.affordable).toBe(true)
})

// play-run-2 (2026-12-22): "Both towers got a small tag right after I built the second. The button had promised 48 more guests."
it('says of a second tower whose tower it takes from, and what it brings with that taken off', () => {
  const frame = { signs: [], mends: [], need: { kind: 'open' } } as const
  let shared = 0
  for (const seed of [15, 17, 19, 3, 5, 7]) {
    if (shared) break
    const { run } = playRunning(seed, 'optimiser', { leaves: true })
    const built = { ...run.park, cashM: 1000 }
    for (const t of reading(built).towers.filter((x) => x.shared)) {
      // The zoo before this one was built.
      run.park = { ...built, pens: built.pens.map((p) => (p.id === t.pen ? { ...p, tower: undefined } : p)) }
      const card = animalView(run, t.pen, null, frame)!, out = act(run.park, { type: 'tower', id: t.pen })
      const other = built.pens.find((p) => p.name === card.towerShares)
      if (!out.ok || !other) continue
      const guests = (park: FbPark): number => reading(park).towers.find((x) => x.pen === other.id)!.guests
      expect(guests(out.park)).toBeLessThanOrEqual(guests(run.park))
      expect(card.towerBrings).toBe(Math.round(drawsOf(out.park) - drawsOf(run.park)))
      shared++
    }
  }
  expect(shared).toBeGreaterThan(0)
}, 180_000)

// Two strangers of 2026-12-29 read "Restless" on the card of one that was fed and had its strong fence, and could find neither why nor what would help.
it('calls an animal restless only while there is something he can do about it, and says what', () => {
  const row = { key: '1', name: 'Daisy', species: 'stegosaurus' as const, where: null, when: 'any time now', soon: true, lacks: null, way: null, why: null, fence: { priceM: 1, affordable: false }, fenced: false }
  expect(isAbout('gazes', row)).toEqual({ does: 'Restless', doesWhy: 'May escape any time now.' })
  const way = { action: 'feeds', data: { cure: 'yard' }, says: 'Keeper yard', priceM: 6 } as const
  expect(isAbout('gazes', { ...row, fence: null, fenced: true, lacks: 'feed', way, why: 'Hungry' }).doesWhy).toBe('May escape any time now: hungry.')
  for (const none of [null, { ...row, when: null }, { ...row, fence: null, fenced: true }]) expect(isAbout('gazes', none)).toEqual({ does: '' })
  // One that is not fed: the card's first words say so and why, and it is not said twice.
  expect(isAbout('paces', null)).toEqual({ does: '' })
})

it('has the animal that goes next in the Threat window, with its fence or what else would help', () => {
  const run = open(3, 3), t = threatView(run)!, row = threatRows(run).find((r) => r.key === String(t.pen))!
  expect(row.name).toBe(run.park.pens.find((p) => p.id === t.pen)!.name)
  expect(row.fence !== null || row.lacks !== null).toBe(true)
})

// 2026-12-31: "Daisy may escape soon. Click the shield for a stronger fence." stood in the bar, and in the shield's window "No fence stops the first escape."
it('promises a stronger fence in the bar only where one stops it', () => {
  const said = new Set<string>()
  for (const seed of [1, 2, 5]) playRunning(seed, 'careful', { days: 9, onTick(run) {
    if (run.tick % 97) return
    const t = threatView(run), row = t?.warns ? threatRows(run).find((r) => r.key === String(t.pen)) : undefined
    if (!row) return
    const none = row.first === true || row.when === null
    said.add(none ? 'none' : 'some')
    if (none) expect(t!.warns, `${row.name}, ${row.why}`).not.toMatch(/stronger fence|stop them/)
  } })
  expect([...said]).toContain('none')
}, 120_000)

// 2026-12-31: "Staff areas in view." stood on a card with nothing to press, where neither a hedge, a tunnel nor a move takes them out of sight.
it('shows which staff areas its guests see where nothing hides them', () => {
  const says = firstWith(12, (n) => {
    const { park } = playRunning(n, 'careful', { days: 12, gardens: 'none' }).run
    return reading(park).pens.filter((p) => p.lack === 'eye').map((p) => worksSays(park, p.pen.id, 1e3, false)).find((h) => !h.hides && !h.digs) ?? null
  })
  expect(whyHeld({ held: says, broken: false, mendsIn: null })).toEqual({ text: 'Staff areas in view.', press: { action: 'sees', data: {} } })
}, 120_000)

// a11, a16, a36, a40 of the fifteen jobs, 2026-12-29: the first animal went hungry for months, its card had no word of food, and only the handbook said why.
it('says first of every animal whether it is fed, and of one that is not what would feed it', () => {
  const said = new Set<string>()
  playRunning(2, 'careful', { days: 7, onTick(run) {
    if (!isAt(run.tick, 0.4)) return
    for (const p of reading(run.park).pens) {
      const { fed } = penSays(run, p.pen.id)!
      expect(fed.is, p.pen.name).toBe(p.kept)
      expect(fed.text).toMatch(p.kept ? /^Fed$/ : hasKeepers(run.park) ? /^Not fed: / : /^Not fed yet: keepers come at 100 guests\.( Add an animal\.)?$/)
      said.add(fed.text)
      // The sentence that tells him what to build is a button that takes just that into the hand, and no other is (three of five pressed it in vain, 2026-12-29; "build a keeper yard" laid a tunnel, 2026-12-30).
      expect(fed.cure, fed.text).toBe(/build /i.test(fed.text) ? 'yard' : /tunnel/.test(fed.text) ? 'tunnel' : /Add an animal/.test(fed.text) ? 'animal' : undefined)
    }
  } })
  expect(said.size).toBeGreaterThan(1)
}, 60_000)

// day-1, step 358: "No room at the rail. They gave up.", and for three days no word of what to do about it.
it('says with a thought of no room what would hold more, where that can be had', () => {
  const { run } = playRunning(4, 'optimiser', { lines: 'good' }), at = (cell: number) => ({ x: (xOf(cell) + 0.5) * CELL_WORLD_METRES, z: (yOf(cell) + 0.5) * CELL_WORLD_METRES })
  const line = run.park.lines![0]!, pen = run.park.pens.find((p) => !p.tower)!
  const few = { park: { ...run.park, lines: [{ ...line, cabins: 1 }] } }
  // A station of its own path, not one at a pen's very rail.
  const door = line.posts.flatMap((p) => (p.what === 'station' && !run.park.pens.some((q) => penEnds(q).front === p.door) ? [p.door] : []))[0]!
  expect(thoughtSays(few, 'full', at(door))).toBe(`${POINTED.thoughts.fullRide} ${ROOM_HELPS.cabins}`)
  const says = thoughtSays(run, 'full', at(penEnds(pen).front)), can = act({ ...run.park, cashM: 1e6 }, { type: 'tower', id: pen.id }).ok
  expect(says).toBe([POINTED.thoughts.full, can ? ROOM_HELPS.tower : ''].filter(Boolean).join(' '))
}, 60_000)

// day-6, 2026-12-26 (D267): "Do NOT let a cheap offer pass unread: offers time out while the game runs."
it('knows an offer that is going home unread, late in its month and not before', () => {
  const offer = { kind: 'film', month: 2, until: months(20), pen: 1, species: 'stegosaurus', m: 12, nth: 0 } as const, EARLY = months(19.5), LATE = months(19.8)
  expect(offerUnread({ offer, tick: EARLY }, 0)).toBe(false)
  expect(offerUnread({ offer, tick: LATE }, 0)).toBe(true)
  expect(offerUnread({ offer, tick: LATE }, 9)).toBe(false)
  expect(offerUnread({ offer: { ...offer, taken: 'Bramble' }, tick: LATE }, 0)).toBe(false)
  expect(offerUnread({ offer: null, tick: LATE }, 0)).toBe(false)
  // Whoever asks for the animal, its sign or its statue does not go home: he waits (D339).
  for (const kind of ['buyer', 'company', 'sign', 'museum'] as const) expect(offerUnread({ offer: { ...offer, kind }, tick: LATE }, 0)).toBe(false)
})

// day-6, 2026-12-26, s1698 (D252): "All they saw was lanes and yards." "Never found who said it or about what."
it('says with a crossed eye whose guests they are', () => {
  const { run } = playRunning(4, 'optimiser', { days: 5 }), pen = run.park.pens.at(-1)!, door = penEnds(pen).front
  const says = thoughtSays(run, 'works', { x: (xOf(door) + 0.5) * CELL_WORLD_METRES, z: (yOf(door) + 0.5) * CELL_WORLD_METRES })
  expect(says).toContain(`Guests at ${pen.name}’s pen saw staff areas`)
}, 60_000)

// day-5, 2026-12-26 (039, 098, 243): the first sentence under a new animal's name was cut at top and bottom on its card. Its row holds three lines of some thirty letters (.run-held, animalCard.ts).
it('what a card says of a pen fits the row it stands in', () => {
  const said = Object.entries(PEN_SAYS).filter(([key]) => key !== 'looked').map(([key, say]) => [key, typeof say === 'string' ? say : key === 'eye' ? PEN_SAYS.eye({ says: SCREENS_OF('hedge', 12), priceM: 0.6 }, null) : key === 'notYet' ? PEN_SAYS.notYet(100, true) : (say as typeof PEN_SAYS.same)('dilophosaurus', 0.5)] as const)
  expect(said.length).toBeGreaterThan(10)
  expect(said.filter(([, text]) => text.length > 88).map(([key, text]) => `${key}: ${text.length}`)).toEqual([])
})
