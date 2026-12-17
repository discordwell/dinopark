/**
 * Unit `shell`: the cards (demo day, the IPO, the ending) and the sounds events make, pure and in
 * Node. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { EndingAct } from '../../contract/game.ts'
import { memberId, relayId, seedOf } from '../ids.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { cardView } from './cardView.ts'
import { IDLE_UI, viewOf } from './screen.ts'
import { soundsFor } from './sounds.ts'

const LIVE = false
const test = pending('shell', LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const ending: EndingAct = {
  version: 1,
  seed: seedOf(1),
  act: 'ending',
  park,
  risk: riskOf(PLANS.THRILL_SEEKER),
  card: {
    ending: 'escape',
    valuationM: 900,
    sold: false,
    sharePercent: 25,
    fates: [
      { member: memberId(0), name: 'Okafor', fate: 'died' },
      { member: memberId(2), name: 'Dana', fate: 'survived' },
    ],
    hits: [],
    reloads: 0,
    breachSeconds: 600,
    causedShare: 0,
  },
}

describe('cards', () => {
  test('the ending card names the share and every death', () => {
    const v = cardView(ending)
    if (v.card !== 'ending') throw new Error(`got the ${v.card} card`)
    expect(v.score).toContain('25%')
    expect(v.deaths.join(' ')).toContain('Okafor')
    expect(viewOf(ending, IDLE_UI, [])).toEqual({ screen: 'card', view: v })
  })

  test('a relay turning on and a station save make their sounds', () => {
    const cues = soundsFor([
      { kind: 'relayOn', relay: relayId(0) },
      { kind: 'saved', at: cell(10, 10) },
    ])
    expect(cues.map((c) => c.sound)).toEqual(expect.arrayContaining(['relay.on', 'station.save']))
  })
})
