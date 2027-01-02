/**
 * Unit `shell`: the cards (demo day, the IPO, the ending) and the sounds events make, pure and in
 * Node. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { DemoDayAct, EndingAct, IpoAct } from '../../contract/game.ts'
import type { GapToGate } from '../../contract/ratings.ts'
import { FUNDING } from '../data/economy.ts'
import { SPECIES } from '../data/species.ts'
import { actorId, memberId, packId, penId, relayId, seedOf, tickOf } from '../ids.ts'
import { pending } from '../../testing/pending.ts'
import { headlinePen } from '../ratings/rate.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { cardView } from './cardView.ts'
import { IDLE_UI, screenOf, viewOf } from './screen.ts'
import { soundsFor } from './sounds.ts'

const LIVE = true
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
  // R335 (two-3): no word of a company nobody had told the player of, on any night's card.
  test('the ending card names every death, and no money', () => {
    const v = cardView(ending)
    if (v.card !== 'ending') throw new Error(`got the ${v.card} card`)
    expect(v.score).toBeNull()
    expect(JSON.stringify(v)).not.toMatch(/IPO|\$|%/)
    expect(v.deaths.join(' ')).toContain('Okafor')
    expect(viewOf(ending, IDLE_UI, [])).toEqual({ screen: 'card', view: v })
  })

  // R223 (night-step-51 to -53: "a picture of a helicopter flying", where they had left on foot and seen only wrecks).
  test("the card of a night left by the town's gate says so to its picture, another's does not", () => {
    expect(cardView({ ...ending, card: { ...ending.card, out: 'town' } })).toMatchObject({ card: 'ending', ending: 'escape', out: 'town' })
    expect(cardView(ending)).not.toHaveProperty('out')
  })

  test('a relay turning on and a station save make their sounds', () => {
    // Sound lane, 2026-12-18 (R115): the horn is the hold's start (the relay's noise), the relay coming on its breaker. Round four: the job's horn (05 rule 6).
    const cues = soundsFor([
      { kind: 'noise', noise: { kind: 'relay', at: { x: 4, z: 4 }, cells: 3 } },
      { kind: 'relayOn', relay: relayId(0), horn: true },
      { kind: 'saved', at: cell(10, 10) },
    ])
    expect(cues.map((c) => c.sound)).toEqual(expect.arrayContaining(['job.horn', 'relay.breaker', 'station.save']))
  })
})

const demoDay = (passed: boolean): DemoDayAct => ({
  version: 1,
  seed: seedOf(1),
  act: 'demoDay',
  park,
  risk: riskOf(PLANS.THRILL_SEEKER),
  result: { demoThrill: passed ? 6.5 : 2.4, gate: 3, passed, seriesAM: passed ? 99.5 : 0 },
})

const gap = (worthM: number, sentence: string): GapToGate => ({ lever: 'proximity', worthM, sentence })
const ipo = (outcome: IpoAct['outcome']): IpoAct => ({
  version: 1,
  seed: seedOf(1),
  act: 'ipo',
  park,
  risk: riskOf(PLANS.THRILL_SEEKER),
  valuation: { ratingM: 520, incidentsM: -40, killsM: 0, afterOperationsM: 480, drillCells: 8, drillLossM: -19, seatM: 0, totalM: 461, lines: [] },
  report: {
    gate: 'ipo',
    targetM: FUNDING.ipoGateM,
    valuationM: 461,
    reached: outcome === 'public',
    gaps: [gap(90, 'guests want to stand closer to a predator'), gap(40, 'the drill took too long')],
  },
  outcome,
})

describe('the demo day card (r7)', () => {
  test('r7: a demo at or past the gate shows the thrill, the gate and the Series A paid', () => {
    const v = cardView(demoDay(true))
    if (v.card !== 'demoDay') throw new Error(`got the ${v.card} card`)
    expect(v.passed).toBe(true)
    expect(v.lines.join(' ')).toContain('6.5')
    expect(v.lines.join(' ')).toContain('$100M')
  })

  test('r7: a demo below the gate asks for a rebuild', () => {
    const v = cardView(demoDay(false))
    if (v.card !== 'demoDay') throw new Error(`got the ${v.card} card`)
    expect(v.passed).toBe(false)
    expect(v.button.toLowerCase()).toContain('rebuild')
  })
})

describe('the IPO card (r58, r59)', () => {
  test('r59: a miss names the two largest gaps in dollars and the bridge round', () => {
    const v = cardView(ipo('bridge'))
    if (v.card !== 'ipo') throw new Error(`got the ${v.card} card`)
    expect(v.outcome).toBe('bridge')
    expect(v.gaps).toHaveLength(2)
    expect(v.gaps[0]).toContain('closer to a predator')
    expect(v.gaps[0]).toContain('$90M')
    expect(v.lines.join(' ')).toContain(`$${FUNDING.bridgeRoundM}M`)
  })

  test('r58: a park past the gate goes public with no gaps', () => {
    const v = cardView(ipo('public'))
    if (v.card !== 'ipo') throw new Error(`got the ${v.card} card`)
    expect(v.outcome).toBe('public')
    expect(v.gaps).toEqual([])
    expect(screenOf(ipo('public'), IDLE_UI)).toBe('card')
  })
})

describe('the ending card (r94, r87)', () => {
  test('r94, r87: each death names what killed him, by its kind, and nothing is said of the park sold', () => {
    const v = cardView({
      ...ending,
      card: {
        ...ending.card,
        sold: true,
        sharePercent: 0,
        fates: [
          { member: memberId(0), name: 'Okafor', fate: 'died' },
          { member: memberId(1), name: 'Reyes', fate: 'culled' },
          { member: memberId(2), name: 'Dana', fate: 'survived' },
        ],
        hits: [
          { tick: tickOf(10), cause: { kind: 'fence', pen: penId(0) }, takenBy: 'player', died: true },
          { tick: tickOf(90), cause: { kind: 'headline' }, takenBy: memberId(0), died: true },
        ],
      },
    })
    if (v.card !== 'ending') throw new Error(`got the ${v.card} card`)
    // R160: a cull death named on the card is the claw's man, taken in your frame. "The claw" and "the big one" were asked after: which? (2026-12-28).
    const big = SPECIES[headlinePen(park)!.species].name.toLowerCase()
    expect(v.deaths).toEqual([`Okafor was killed by a ${big}.`, 'Reyes was killed by an animal.'])
    expect(v.score).toBeNull()
    // 05 section 6: the fates of the living are deleted.
    expect([...v.lines, ...v.deaths].join(' ')).not.toContain('Dana')
    // Found by play: each member was listed twice ("Okafor: died", then "Okafor died: the big one.").
    for (const name of ['Okafor', 'Reyes']) expect([...v.lines, ...v.deaths].filter((l) => l.includes(name))).toHaveLength(1)
  })

  // Look round twenty-two (gameplay's Addendum 21 (g); local-5: "Okafor and Marsh 'died at the control room'. I saw nothing
  // of this."): only a fall the night showed is named. R160 (stranger T: "One more died out of view."): the rest are not
  // counted either; what the cut cost is the morning's to say.
  test('names only the dead whose fall was shown and counts no one out of view', () => {
    const card = {
      ...ending.card,
      fates: [
        { member: memberId(0), name: 'Okafor', fate: 'died', shown: false },
        { member: memberId(1), name: 'Marsh', fate: 'culled', shown: false },
        { member: memberId(2), name: 'Reyes', fate: 'died', shown: true },
        { member: memberId(3), name: 'Dana', fate: 'survived' },
      ],
      hits: [{ tick: tickOf(90), cause: { kind: 'headline' }, takenBy: memberId(2), died: true }],
    } as typeof ending.card
    const v = cardView({ ...ending, card })
    if (v.card !== 'ending') throw new Error(`got the ${v.card} card`)
    expect(v.deaths).toEqual([`Reyes was killed by a ${SPECIES[headlinePen(park)!.species].name.toLowerCase()}.`])
    // Look round twenty-three: each named line has its man's face beside it.
    expect(v.faces).toEqual([memberId(2)])
    // Out by the town's gate: and who of the men on his radio lived.
    expect(v.living).toBeUndefined()
    expect(cardView({ ...ending, card: { ...card, out: 'town' } })).toMatchObject({ living: 'Dana is alive.' })
  })

  // far-5, 2026-12-25: "Reyes, who spoke first, is not on it. I still wonder who he is." Out of sight he was the cut's; he answered the radio, and stood in the square.
  test('names everybody who stands in the town as alive, whatever the cut made of him', () => {
    const card = { ...ending.card, out: 'town' as const, there: [memberId(1), memberId(2)], hits: [], fates: [
      { member: memberId(0), name: 'Okafor', fate: 'culled' as const, shown: true }, { member: memberId(1), name: 'Reyes', fate: 'culled' as const, shown: false },
      { member: memberId(2), name: 'Dana', fate: 'survived' as const }, { member: memberId(5), name: 'Lindqvist', fate: 'culled' as const, shown: false },
    ] }
    expect(cardView({ ...ending, card })).toMatchObject({ living: 'Reyes and Dana are alive.', deaths: ['Okafor was killed by an animal.'] })
  })

  test('05 section 6: the card says nothing of saves, of nights begun again or of how long the breach took', () => {
    const v = cardView({ ...ending, card: { ...ending.card, reloads: 2 } })
    if (v.card !== 'ending') throw new Error(`got the ${v.card} card`)
    expect(v.title).toMatch(/^\w+$/)
    expect(v.lines).toHaveLength(1)
    expect(v.lines.join(' ')).not.toMatch(/\bsaves?\b|again|minutes/i)
  })
})

describe('sounds (r80)', () => {
  // r80: a crouch is silent to the animals (no noise in the rules). Sound round four (brief: "the player's own steps
  // say which they are doing"): you hear your own crouched step as a hush, VOICES.steps.crouch of a walk's loudness.
  test('r80: a crouched footstep is a hush of its own, a walking one is heard', () => {
    expect(soundsFor([{ kind: 'footstep', stance: 'crouch' }]).map((c) => c.sound)).toEqual(['step.crouch'])
    expect(soundsFor([{ kind: 'footstep', stance: 'walk' }]).map((c) => c.sound)).toEqual(['step.walk'])
  })

  test('R90: the strongpoint\'s barred door is heard when tried, as a barred door', () => {
    expect(soundsFor([{ kind: 'doorBarred' }]).map((c) => c.sound)).toEqual(['door.barred'])
  })

  // Found by the proof lane's stranger (notes/play/first-night, 2026-12-17): an animal died and a gun was loaded at every death; the chitter played from the opening on.
  test('R80, R81: you hear yourself die, no gun unarmed; the chitter is a turned pack, heard where it is', () => {
    const hearing = (armed: boolean) => ({ actorAt: () => ({ x: 5, z: 7 }), packAt: () => ({ x: 9, z: 3 }), armed })
    const died = soundsFor([{ kind: 'hit', hit: { tick: tickOf(10), cause: { kind: 'headline' }, takenBy: 'player', died: true }, by: actorId(2), at: { x: 5, z: 7 }, you: { at: { x: 5, z: 9 }, yaw: 0 } }, { kind: 'actorDown', actor: actorId(2) }], hearing(false)).map((c) => c.sound)
    expect(died).toEqual(['player.die'])
    // A member who kills the leaper is heard doing it.
    expect(soundsFor([{ kind: 'hit', hit: { tick: tickOf(10), cause: { kind: 'headline' }, takenBy: memberId(1), died: true }, by: actorId(2), at: { x: 5, z: 7 }, you: { at: { x: 5, z: 9 }, yaw: 0 } }, { kind: 'actorDown', actor: actorId(2) }]).map((c) => c.sound)).toContain('animal.die')
    // Sound lane, 2026-12-18 (R119): the waking is heard every time, the rifle only by a player who carries one.
    expect(soundsFor([{ kind: 'reloaded', at: 'door', armed: false }], hearing(false)).map((c) => c.sound)).toEqual(['player.wake'])
    expect(soundsFor([{ kind: 'reloaded', at: 'door', armed: true }], hearing(true)).map((c) => c.sound)).toEqual(['player.wake', 'rifle.reload'])
    // 2027-01-01 (C 906, D 761: woken with an empty rifle he heard a magazine go in, and trusted it): of hands of his own the gun he has in them, where there is a live round in it.
    const has = (gun: 'pistol' | 'rifle', live: boolean) => soundsFor([{ kind: 'reloaded', at: 'door', armed: true, has: { gun, live } }], hearing(true)).map((c) => c.sound)
    expect([has('rifle', true), has('rifle', false), has('pistol', true), has('pistol', false)]).toEqual([['player.wake', 'rifle.reload'], ['player.wake'], ['player.wake', 'revolver.shut'], ['player.wake']])
    expect(soundsFor([{ kind: 'leap', actor: actorId(2) }], hearing(false))[0]).toMatchObject({ sound: 'pack.chitter', at: { x: 5, y: 0, z: 7 } })
    expect(soundsFor([{ kind: 'packAlerted', pack: packId(0) }], hearing(false))[0]).toMatchObject({ sound: 'pack.chitter', at: { x: 9, y: 0, z: 3 } })
    expect(soundsFor([{ kind: 'scatter', actor: actorId(2), at: { x: 1, z: 1 }, from: { x: 0, z: 0 }, noise: 'shot' }]).map((c) => c.sound)).not.toContain('pack.chitter')
  })

  // Sound sixteen (Addendum 32 (4)): your own shot is at you, as your steps are; it was placed where you stood, and the
  // step tool printed it `ahead near`.
  test('a shot of your own is heard at you, with no place', () => {
    const [shot] = soundsFor([{ kind: 'shot', from: { x: 12, z: 30 }, to: { x: 20, z: 30 }, hit: null }])
    expect(shot?.at).toBeNull()
  })
})
