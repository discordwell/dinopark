/** What the running zoo says of itself (R259, R268 to R270). */
import { describe, expect, it } from 'vitest'
import { MOVE } from '../data/frontBack.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { TURNS } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import { penOptions } from '../frontback/players.ts'
import { threatNow } from '../running/escapes.ts'
import { playRunning } from '../running/play.ts'
import { drawsOf } from '../running/sights.ts'
import { startRun, tickRun } from '../running/step.ts'
import type { Run } from '../running/state.ts'
import { animalView, crossedOut, handSays, threatView } from './runView.ts'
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
    return park.pens.map((p) => crossedOut(park, p.id, { kind: 'open' }).length)
  })
  expect(views).toContain(1)
  expect(views).toContain(0)
  const early = open(3, 1).park
  for (const p of early.pens) expect(crossedOut(early, p.id, { kind: 'open' })).toEqual([])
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
it('says of a second tower whose tower it takes from, and what it brings is what is left', () => {
  const frame = { signs: [], mends: [], need: { kind: 'open' } } as const
  let shared = 0
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { run } = playRunning(seed, 'optimiser')
    run.park = { ...run.park, cashM: 1000 }
    for (const p of run.park.pens) {
      const card = animalView(run, p.id, null, frame)!, before = run.park
      const out = card.tower.offer ? act(before, { type: 'tower', id: p.id }) : null
      if (!out?.ok) continue
      const other = before.pens.find((x) => x.name === card.towerShares)
      const loses = (id: number): number => reading(before).towers.find((t) => t.pen === id)!.guests - reading(out.park).towers.find((t) => t.pen === id)!.guests
      if (other && before.pens.some((x) => x.id === other.id && x.tower)) { shared++; expect(loses(other.id)).toBeGreaterThanOrEqual(0) }
      else expect(before.pens.filter((x) => x.tower).every((x) => Math.abs(loses(x.id)) < 1e-9)).toBe(true)
      expect(card.towerBrings).toBe(Math.round(drawsOf(out.park) - drawsOf(before)))
      run.park = out.park
    }
  }
  expect(shared).toBeGreaterThan(0)
}, 60_000)

it('names the animal the THREAT needle means', () => {
  const run = open(3, 3)
  const t = threatView(run, 1000)!
  expect(t.says).toContain(run.park.pens.find((p) => p.id === t.pen)!.name)
  expect(threatNow(run, 1000)).toBeGreaterThan(0)
  expect(threatNow(run, 0)).toBe(0)
})
