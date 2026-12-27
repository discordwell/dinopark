/** What the running zoo says of itself (R259, R268 to R270). */
import { PEN_SAYS } from './runWords.ts'
import { describe, expect, it } from 'vitest'
import { MOVE } from '../data/frontBack.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { TURNS, penEnds, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import { penOptions } from '../frontback/players.ts'
import { DAY_TICKS, ofDay, tickAt } from '../running/clock.ts'
import { threatNow } from '../running/escapes.ts'
import { playRunning } from '../running/play.ts'
import { drawsOf } from '../running/sights.ts'
import { startRun, tickRun } from '../running/step.ts'
import type { Run } from '../running/state.ts'
import { animalView, crossedOut, handSays, offerUnread, penSays, thoughtSays, threatView } from './runView.ts'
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
      expect(handSays(run, run.park, hand)[0]!.text).toContain('$' + priceM.toFixed(1) + 'M in all')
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
  const run = open(1, 3)
  const made = penOptions(run.park, ['velociraptor', 'dilophosaurus', 'diplodocus'], () => 'wire', 60, false, false).map((a) => act(run.park, a)).find((o) => o.ok && o.park.pens.some((p) => towerCard(o.park, p.id).offer))
  expect(made?.ok).toBe(true)
  run.park = { ...(made?.ok ? made.park : run.park), cashM: 0 }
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
  for (const seed of [3, 5, 7, 9, 11, 13]) {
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

it('names the animal the THREAT needle means', () => {
  const run = open(3, 3)
  const t = threatView(run, 1000)!
  expect(t.says).toContain(run.park.pens.find((p) => p.id === t.pen)!.name)
  expect(threatNow(run, 1000)).toBeGreaterThan(0)
  expect(threatNow(run, 0)).toBe(0)
})

// day-1, 2026-12-23, step 1667: "19 came to look today, 447 yesterday" at 13:05 with 988 guests in: most who come for a far pen reach it in the afternoon.
it('counts with those who have looked at a pen by one o’clock those who are on their way to it', () => {
  let seen = 0
  playRunning(2, 'careful', { days: 7, onTick(run) {
    if (ofDay(run.tick) !== tickAt(13) || run.escape || run.stage !== 'rounds' || run.past.length < 4) return
    for (const p of run.park.pens) {
      const says = penSays(run, p.id)!, coming = run.parties.filter((q) => q.pen === p.id && q.doing !== 'look').reduce((n, q) => n + q.size, 0)
      expect(says.count).toContain('so far today')
      if (coming > 40) { seen++; expect(says.count).toContain(`${coming} on their way`) }
    }
  } })
  expect(seen).toBeGreaterThan(0)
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
  expect(says).toBe(`${POINTED.thoughts.full} ${can ? ROOM_HELPS.tower : ROOM_HELPS.towerLater}`)
}, 60_000)

// day-6, 2026-12-26 (D267): "Do NOT let a cheap offer pass unread: offers time out while the game runs."
it('knows an offer that is going home unread, late in its month and not before', () => {
  const offer = { kind: 'film', month: 2, until: 0, pen: 1, species: 'stegosaurus', m: 12, nth: 0 } as const, at = (hour: number) => 20 * DAY_TICKS + tickAt(hour)
  expect(offerUnread({ offer, tick: at(12) }, 0)).toBe(false)
  expect(offerUnread({ offer, tick: at(18) }, 0)).toBe(true)
  expect(offerUnread({ offer, tick: at(18) }, 9)).toBe(false)
  expect(offerUnread({ offer: { ...offer, taken: 'Bramble' }, tick: at(18) }, 0)).toBe(false)
  expect(offerUnread({ offer: null, tick: at(18) }, 0)).toBe(false)
  // Whoever asks for the animal, its sign or its statue does not go home: he waits (D339).
  for (const kind of ['buyer', 'company', 'sign', 'museum'] as const) expect(offerUnread({ offer: { ...offer, kind }, tick: at(18) }, 0)).toBe(false)
})

// day-6, 2026-12-26, s1698 (D252): "All they saw was lanes and yards." "Never found who said it or about what."
it('says with a crossed eye whose guests they are', () => {
  const { run } = playRunning(4, 'optimiser', { days: 5 }), pen = run.park.pens.at(-1)!, door = penEnds(pen).front
  const says = thoughtSays(run, 'works', { x: (xOf(door) + 0.5) * CELL_WORLD_METRES, z: (yOf(door) + 0.5) * CELL_WORLD_METRES })
  expect(says).toContain(`They came to see ${pen.name}`)
  expect(says).toContain('from its rail')
}, 60_000)

// day-5, 2026-12-26 (039, 098, 243): the first sentence under a new animal's name was cut at top and bottom on its card. Its row holds four lines of some thirty letters (.run-held, animalCard.ts).
it('what a card says of a pen fits the row it stands in', () => {
  const said = Object.entries(PEN_SAYS).filter(([key]) => key !== 'looked').map(([key, say]) => [key, typeof say === 'string' ? say : key === 'same' ? (say as typeof PEN_SAYS.same)('dilophosaurus', 0.5) : (say as typeof PEN_SAYS.rising)(1280, 2960)] as const)
  expect(said.length).toBeGreaterThan(10)
  expect(said.filter(([, text]) => text.length > 118).map(([key, text]) => `${key}: ${text.length}`)).toEqual([])
})
