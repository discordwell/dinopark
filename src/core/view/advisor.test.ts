/** The advisor (R36): the owner's three lines word for word, and one short instruction for every step (R35). */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../contract/game.ts'
import { ADVICE, ARRIVAL_LINES, CONSOLE_LINES, OWNER_LINES, REACTION_LINES, STEP_LINES } from '../data/advisor.ts'
import { REGULATION } from '../data/regulation.ts'
import { advanceGame, newGame } from '../game.ts'
import { scriptedInput } from '../scripted/run.ts'
import { seedOf } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { builderAdvice, expectLineOn, pensOnWalk } from './advisor.ts'
import { builderView, nameAt } from './builderView.ts'
import { SPECIES } from '../data/species.ts'
import { IDLE_UI } from './screen.ts'

describe('the advisor', () => {
  it('R36: says the owner\'s three lines character for character', () => {
    expect(OWNER_LINES.underwhelmed).toBe('“Underwhelmed? That’s apex predators for you.”')
    expect(OWNER_LINES.clone).toBe(
      'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
    )
    expect(OWNER_LINES.expect).toBe(
      'Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!',
    )
    // The first large predator's arrival is the underwhelmed line.
    expect(ARRIVAL_LINES.tyrannosaurus).toBe(OWNER_LINES.underwhelmed)
  })

  it('R50: the line naming a diplodocus stays off until the park has one', () => {
    expect(expectLineOn()).toBe(false)
  })

  it('R36: every line of its own is short, at most about fifteen words', () => {
    const own = [...Object.values(STEP_LINES), ...Object.values(REACTION_LINES), ...Object.values(CONSOLE_LINES), ...Object.entries(ARRIVAL_LINES).filter(([s]) => s !== 'tyrannosaurus').map(([, l]) => l)]
    for (const text of own) expect(text.split(/\s+/).length, text).toBeLessThanOrEqual(15)
  })

  it('R35: the seed opens on one instruction, and the palette shows only what the round has introduced', () => {
    const view = builderView(newGame(seedOf(1)) as Extract<GameState, { act: 'seed' }>, IDLE_UI.cursor, [])
    expect(view.advice.text.length).toBeGreaterThan(10)
    const shown = view.palette.filter((e) => e.shown)
    expect(shown.every((e) => e.allowed)).toBe(true)
    // Nothing to walk past or fence yet, and nothing the seed round refuses.
    expect(shown.some((e) => e.tool.tool === 'walk' || e.tool.tool === 'tier' || e.tool.tool === 'station')).toBe(false)
  })

  it('r36, R10: a park short of stations is told the regulation in the owner\'s words', () => {
    const park = { ...buildPark(PLANS.THRILL_SEEKER), stations: [] }
    const state = { version: 1, act: 'build', seed: seedOf(1), park, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA', walk: null } as const
    expect(builderView(state as Extract<GameState, { act: 'build' }>, IDLE_UI.cursor, []).advice.text).toBe(REGULATION.sentence)
  })

  it('counts the different pens a whole walk passes', () => {
    expect(pensOnWalk(buildPark(PLANS.THRILL_SEEKER))).toBeGreaterThan(1)
  })

  it('names what stands under the pointer in a word or two (round one: unlabelled buildings, forests and hungry pens)', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    // A pen is labelled on the map: the tip names it only when it is hungry.
    for (const pen of park.pens.filter((p) => !park.views.some((v) => v.cells.includes(p.corner)))) expect([null, `${SPECIES[pen.species].name}, hungry`]).toContain(nameAt(park, risk, pen.corner))
    expect(nameAt(park, risk, park.visitorCenter!)).toBe('Visitor center')
    const forest = park.terrain.findIndex((t, i) => t === 'forest' && !park.walk.includes(i as never) && nameAt(park, risk, i as never) === 'Forest')
    expect(forest).toBeGreaterThanOrEqual(0)
  })

  it('found by play: the seed\'s main button stays shut, and the advisor does not say ready, until the act would take the demo', () => {
    let state: GameState = newGame(seedOf(1))
    for (let i = 0; i < 5000 && !(state.act === 'seed' && state.park.views.length > 0); i++) {
      const r = advanceGame(state, scriptedInput(state, 'careful'))
      if (r.ok) state = r.state
    }
    if (state.act !== 'seed') throw new Error('the scripted seed left the act before placing its viewing point')
    const view = builderView(state, IDLE_UI.cursor, [])
    const taken = advanceGame(state, { act: 'seed', input: { kind: 'command', command: { kind: 'presentDemo' } } }).ok
    expect(view.advance.refusals.length === 0).toBe(taken)
    if (!taken) expect(view.advice.key).not.toBe('demoReady')
  })

  it('found by play: asks for the walk before the strongpoint, which must stand near the walk', () => {
    const full = buildPark(PLANS.THRILL_SEEKER)
    const park = { ...full, walk: [], strongpoint: null, views: [], stops: [] }
    const state = { version: 1, act: 'build', seed: seedOf(1), park, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA', walk: null } as const
    const view = builderView(state as Extract<GameState, { act: 'build' }>, IDLE_UI.cursor, [])
    expect(view.advance.refusals.some((r) => /strongpoint/i.test(r))).toBe(true)
    expect(view.advice.key).toBe('walk')
  })
  it('found by a first-timer: one cell of walk is a walk being laid, not a walk to reroute', () => {
    const full = buildPark(PLANS.THRILL_SEEKER)
    const state = (walk: typeof full.walk) => ({ version: 1, act: 'build', seed: seedOf(1), park: { ...full, walk }, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA' }) as Extract<GameState, { act: 'build' }>
    expect(builderView(state(full.walk.slice(0, 1)), IDLE_UI.cursor, []).advice.key).toBe('walkOn')
    // The whole walk with its stops swapped round is a walk to reroute.
    const swapped = { ...state(full.walk), park: { ...full, stops: [...full.stops].reverse() } }
    expect(builderView(swapped, IDLE_UI.cursor, []).advice.key).toBe('walkOrder')
  })
  it('found by a first-timer: a park ready to open but far short of its gate is sent back to the animals', () => {
    const full = buildPark(PLANS.THRILL_SEEKER)
    const state = { version: 1, act: 'build', seed: seedOf(1), park: full, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA' } as Extract<GameState, { act: 'build' }>
    expect(builderAdvice(state, [], null, { valuationM: 7.8, targetM: 355 }).key).toBe('short')
    expect(builderAdvice(state, [], null, { valuationM: 355 * ADVICE.shortShare, targetM: 355 }).key).toBe('open')
  })
})
