/** day-7, 2026-12-27 (D314): "bought the yellow strip, 6M: half of it is a wood, I want a raptor to hide in it ... 'Hungry here', every way round, tried 12 places. REGRET." */
import { beforeAll, describe, expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { stepsWithFood } from '../frontback/facing.ts'
import { reading } from '../frontback/hand.ts'
import { H, TURNS, W, cellOf, endsOf, plotOnOffer, type FbPark, type Turn } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { heldAction, type HandFrame, type Held } from './fbView.ts'
import { LAND_HUNGRY } from './fbWords.ts'
import { richOf } from './bestTurn.ts'
import { handSays } from './runView.ts'
import { hungryThere, yardFor, yardForHand } from './yardSpot.ts'
import { preview } from '../frontback/hand.ts'

const RAPTOR: Held = { kind: 'part', part: { type: 'pen', species: 'velociraptor', fence: 'wire' } }, { side, reach } = FB_SPECIES.velociraptor
let run: Run
/** Every place of a park where a raptor's pen fits and no keeper gets to it. */
function hungry(park: FbPark, from = 0): { readonly corner: number; readonly turn: Turn }[] {
  const walk = stepsWithFood(park), out: { corner: number; turn: Turn }[] = []
  for (let x = from; x + side <= W; x++) for (let y = 0; y + side <= H; y++) for (const turn of TURNS) {
    const corner = cellOf(x, y), n = walk[endsOf(corner, side, turn).back] ?? -1
    if ((n < 0 || n > reach) && act(park, heldAction(RAPTOR, corner, turn)).ok) out.push({ corner, turn })
  }
  return out
}
const handAt = (park: FbPark, { corner, turn }: { readonly corner: number; readonly turn: Turn }): HandFrame => ({ corner, side, turn, held: RAPTOR, preview: preview(park, heldAction(RAPTOR, corner, turn)) })

beforeAll(() => {
  // The first day on which hunters can be had, some ground is out of the keepers' reach and the strip next door is still for sale.
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) for (const days of [7, 9]) {
    run = playRunning(seed, 'careful', { days }).run
    if (run.park.round >= FB_SPECIES.velociraptor.round && plotOnOffer(run.park) && hungry(richOf(run.park)).length) return
  }
  throw new Error('no such zoo')
}, 240_000)

describe('an animal held where nobody feeds it', () => {
  it('is told where a yard would, and there it does', () => {
    const rich = richOf(run.park), places = hungry(rich)
    let found = 0
    for (const at of places.filter((_, i) => i % Math.ceil(places.length / 12) === 0)) {
      const spot = yardFor(run.park, RAPTOR, at.corner, at.turn)
      if (!spot) continue
      found++
      const pen = act(rich, heldAction(RAPTOR, at.corner, at.turn))
      if (!pen.ok) throw new Error('it did stand there')
      const yard = act(pen.park, { type: 'building', kind: 'yard', corner: spot.corner, turn: spot.turn })
      expect(yard.ok && yard.priceM).toBeCloseTo(spot.priceM, 6)
      expect(yard.ok && reading(yard.park).pens.find((p) => p.pen.id === rich.nextId)?.kept).toBe(true)
      expect(handSays(run, rich, handAt(rich, at), true, false, spot).map((l) => l.text).join(' ')).toMatch(/keepers’ yard on the blue ground would feed it here: \$\d/)
    }
    expect(found).toBeGreaterThan(0)
  })

  it('and the same on land that is for sale, before it is paid for', () => {
    const plot = plotOnOffer(run.park)!, bought = act(richOf(run.park), { type: 'land' })
    if (!bought.ok) throw new Error(bought.refusal.code)
    const there = hungry({ ...bought.park, cashM: 1e6 }, plot.x), hands = there.map((at) => ({ at, hand: handAt(run.park, at) })).filter(({ hand }) => !hand.preview.ok && hand.preview.refusal.code === 'parcel-closed')
    expect(hands.length).toBeGreaterThan(0)
    const one = hands.map(({ hand }) => ({ hand, spot: yardForHand(run.park, hand) })).find((x) => x.spot)
    expect(one).toBeDefined()
    const says = handSays(run, run.park, one!.hand, true, false, one!.spot).map((l) => l.text)
    expect(says[0]).toBe('This land is not ours yet.')
    expect(says[1]).toMatch(/^And it would go hungry here, unless a keepers’ yard stood on the blue ground: \$[\d.]+M\.$/)
    // The sign that sells it names those nobody could feed anywhere on it, and no others.
    const his: FbPark = { ...bought.park, cashM: 1e6 }, walk = stepsWithFood(his)
    for (const species of ['velociraptor', 'gallimimus', 'triceratops'] as const) {
      const { side: across, reach: far } = FB_SPECIES[species]
      let eats = false
      for (let x = Math.max(0, plot.x - across + 1); x + across <= W; x++) for (let y = 0; y + across <= H; y++) for (const turn of TURNS) { const corner = cellOf(x, y), n = walk[endsOf(corner, across, turn).back] ?? -1; if (n >= 0 && n <= far && act(his, { type: 'pen', species, corner, turn, fence: 'wire' }).ok) eats = true }
      if (eats) expect(hungryThere(run.park, [species])).toEqual([])
    }
    expect(LAND_HUNGRY([], 2)).toBe('')
    expect(LAND_HUNGRY(['velociraptor', 'gallimimus'], 2)).toBe('No keeper gets there with their food yet: it wants another keepers’ yard beside it.')
    expect(LAND_HUNGRY(['velociraptor'], 2)).toBe('Keepers do not get that far with the food for a velociraptor: it wants another keepers’ yard beside it.')
  })
})
