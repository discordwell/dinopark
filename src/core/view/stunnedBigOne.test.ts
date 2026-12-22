/**
 * Lane/actors round twelve, step 3 (round eleven's dull_or_broken: "After its stun the big one disappears: an 'away' big one
 * is not drawn, so it vanishes the moment it rises instead of walking off hurt"): risen from a man's stun, the big one walks
 * home hurt and is drawn doing it. Round fourteen: one away unhurt out of its pen is drawn too; home and unhurt it is not.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { penCentre } from '../breach/animals/spawn.ts'
import { breachView } from './firstPersonView.ts'

describe('the big one risen from its stun', () => {
  const act = cutAt(buildReferencePark('compact')).act
  const big = act.level.bigOne ?? { pen: act.level.headline.pen, species: act.level.headline.species }
  const level = { ...act.level, bigOne: big }
  const home = penCentre(level, big.pen)
  const away = (damaged: boolean, at = { x: home.x + 40, z: home.z }): BreachAct => {
    const { stunned: _s, until: _u, ...headline } = act.breach.headline
    return { ...act, level, breach: { ...act.breach, phase: 'crossing', opening: null, headline: { ...headline, phase: 'away', at, ...(damaged ? { damaged: true } : {}) } } }
  }
  const drawn = (a: BreachAct) => breachView(a, []).entities.find((e) => e.key === 'headline')

  it('is drawn walking home hurt, then standing home', () => {
    // Round fourteen, step 3: in Astra's limp (art/answers) where its rig has one.
    expect(drawn(away(true))?.clip).toBe('limp')
    expect(drawn(away(true, home))?.clip).toBe('idle')
  })

  it('stands hurt, not walking in place, while the rules hold it where it is (until)', () => {
    const held = away(true)
    const standing = { ...held, breach: { ...held.breach, headline: { ...held.breach.headline, until: (held.breach.tick + 600) as never } } }
    expect(drawn(standing)?.clip).toBe('idle')
  })

  // Round fourteen, step 3 (round thirteen's dull_or_broken: "The big one turned by three hits vanishes the moment it turns"):
  // the rules send it home whole ('away', resting `until`, then walking), and out of its pen it is drawn doing it.
  // Round fifteen (round fourteen's frames: "a whole big one that reaches its pen centre still vanishes there"): home, it stands.
  it('is drawn resting and walking home whole, out of its pen, and standing whole at home', () => {
    const turned = away(false)
    const resting = { ...turned, breach: { ...turned.breach, headline: { ...turned.breach.headline, until: (turned.breach.tick + 600) as never } } }
    expect(drawn(resting)?.clip).toBe('idle')
    expect(drawn(turned)?.clip).toBe('walk')
    expect(drawn(away(false, home))?.clip).toBe('idle')
  })
  // Round eighteen (gameplay's HeadlineState.turnedAt, round twenty; actors' 13:58Z (2)): turned by three hits, it goes home
  // limping from the tick they turned it until it is home, then stands.
  it('limps home from the tick three hits turned it, and stands once home', () => {
    const turned = away(false)
    const limping = { ...turned, breach: { ...turned.breach, headline: { ...turned.breach.headline, turnedAt: turned.breach.tick } } }
    expect(drawn(limping)?.clip).toBe('limp')
    const resting = { ...limping, breach: { ...limping.breach, headline: { ...limping.breach.headline, until: (limping.breach.tick + 600) as never } } }
    expect(drawn(resting)?.clip).toBe('idle')
  })

  // R220 (2026-12-22): called by a horn it walked up unseen, and stood searching unseen, until it charged: the view drew it
  // going home, resting and charging, and not coming; and only an actor's feet were heard.
  it('is drawn coming to a horn and searching there, and its feet are heard as it comes', () => {
    const at = { x: act.breach.player.at.x + 30, z: act.breach.player.at.z }
    const coming = away(false, at)
    const called = (more: object, tick = coming.breach.tick as number): BreachAct => ({ ...coming, breach: { ...coming.breach, tick: tick as never, headline: { ...coming.breach.headline, phase: 'called', goal: { x: at.x - 60, z: at.z }, ...more } } })
    expect(drawn(called({}))?.clip).toBe('walk')
    expect(drawn(called({ until: (coming.breach.tick + 600) as never }))?.clip).toBe('idle')
    const feet = Array.from({ length: 30 }, (_, i) => breachView(called({}, (coming.breach.tick as number) + i), []).moments ?? []).flat()
    expect(feet.some((m) => m.key.startsWith('step:headline') && m.cue.sound === 'animal.step')).toBe(true)
  })

  // Round nineteen (lane/core's 21:37Z: the island's Bramble, a moss triceratops leader out of pen 4, was drawn as the
  // night's velociraptor headline): the headline state is the big one, drawn in the big one's body.
  it('is drawn in the big one\'s own body when the headline is another animal', () => {
    const other = { ...level, headline: { ...level.headline, species: 'velociraptor' as const }, bigOne: { ...big, species: 'triceratops' as const } }
    const a = away(false)
    expect(drawn({ ...a, level: other })?.asset).toBe('animal.triceratops')
  })
})
