import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { OPENING } from '../../core/data/opening.ts'
import { DAY_BED, TUNE } from '../../core/data/sound.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { seedOf } from '../../core/ids.ts'
import { voiceCents, type Genes } from '../../core/data/genes.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { IDLE_UI, viewOf } from '../../core/view/screen.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import { admitHiss, repeatKey } from './engine.ts'
import { kindAt, onScreen } from './heard.ts'
import { growthOf, sceneOf } from './scene.ts'
import { penCentre } from '../../core/breach/animals/spawn.ts'
import type { Tick } from '../../contract/ids.ts'

/** A real run's first moment of the breach: the careful player's park, seed 1. */
let cut: BreachAct
beforeAll(() => {
  let state: GameState = newGame(seedOf(1))
  while (state.act !== 'breach') {
    const next = advanceGame(state, scriptedInput(state, 'careful'))
    if (!next.ok) throw new Error('refused')
    state = next.state
  }
  cut = state
}, 120_000)

const withOpening = (beat: 'dome' | 'tunnel' | 'outside', sinceCut: number): BreachAct => ({ ...cut, breach: { ...cut.breach, opening: { ...cut.breach.opening!, beat, sinceCut } } })

describe('what the beds hear of the game', () => {
  it('hears the day before the park opens without a crowd, and the seed round sparse', () => {
    const game = newGame(seedOf(1))
    const scene = sceneOf(game, viewOf(game, IDLE_UI, []))
    expect(scene.kind).toBe('day')
    if (scene.kind !== 'day') return
    expect(scene.guests).toBe(0)
    expect(scene.growth).toBeLessThan(TUNE.layers.melody)
    // Heard from the ground the builder's camera frames, the sea never out of earshot.
    expect(scene.span).toBeGreaterThan(0)
    expect(scene.coast).toBeGreaterThanOrEqual(DAY_BED.shore.nearest)
    expect(scene.coast).toBeLessThanOrEqual(1)
  })

  it('grows the tune to its full band only in an open park with a crowd', () => {
    expect(growthOf('seed', 3, 0)).toBeLessThan(TUNE.layers.melody)
    expect(growthOf('operations', 6, 0)).toBeLessThan(TUNE.layers.shaker)
    expect(growthOf('operations', 6, 200)).toBeGreaterThanOrEqual(TUNE.layers.shaker)
  })

  it('holds the day through the dome until the claw, then cuts to the room, then the night outside', () => {
    expect(sceneOf(withOpening('dome', OPENING.clawSeconds / 2), null).kind).toBe('hold')
    expect(sceneOf(withOpening('dome', OPENING.clawSeconds), null).kind).toBe('room')
    expect(sceneOf(withOpening('tunnel', OPENING.clawSeconds + 3), null).kind).toBe('room')
    expect(sceneOf(withOpening('outside', OPENING.clawSeconds + 9), null).kind).toBe('night')
  })

  it('hushes the insects for a hunter near you, not for a plant-eater', () => {
    const b = cut.breach
    const p = b.player.at
    const place = (kind: 'velociraptor' | 'stegosaurus', metres: number) => ({ ...b.actors[0]!, kind, mode: b.actors[0]!.mode === 'dead' ? 'idle' : b.actors[0]!.mode, at: { x: p.x + metres, z: p.z } }) as (typeof b.actors)[number]
    const night = (actors: typeof b.actors) => sceneOf({ ...cut, breach: { ...b, opening: null, actors, headline: { ...b.headline, phase: 'away' } } }, null)
    const raptor = night([place('velociraptor', 12)])
    const plodder = night([place('stegosaurus', 5)])
    expect(raptor.kind === 'night' && raptor.hunterMetres).toBeCloseTo(12)
    expect(plodder.kind === 'night' && plodder.hunterMetres).toBe(Infinity)
    // The voice a placed cue takes is the animal standing there.
    expect(kindAt(raptor, { x: p.x + 12, z: p.z })).toBe('velociraptor')
    expect(kindAt(raptor, { x: p.x - 40, z: p.z })).toBeNull()
  })

  // Found giving each animal its own death (round two): an animal shot dead was heard unplaced, and so
  // in the raptor's voice whatever it was, a stegosaurus included.
  it('hears an animal that falls where it fell, in its own voice', () => {
    const b = cut.breach
    const p = b.player.at
    const stego = { ...b.actors[0]!, kind: 'stegosaurus', mode: 'dead', at: { x: p.x + 15, z: p.z } } as (typeof b.actors)[number]
    const game: BreachAct = { ...cut, breach: { ...b, opening: null, actors: [stego], headline: { ...b.headline, phase: 'away' } } }
    const [down] = soundsFor([{ kind: 'actorDown', actor: stego.id }], { actorAt: (id) => game.breach.actors.find((a) => a.id === id)?.at ?? null, packAt: () => null, armed: false })
    expect(down!.sound).toBe('animal.die')
    expect(down!.at).not.toBeNull()
    expect(kindAt(sceneOf(game, null), down!.at)).toBe('stegosaurus')
  })
})

describe('the same sound started again', () => {
  // Found by playing a night (tools/sound/record.ts death careful 1 firstTimer): three raptors warned
  // in the same tick and only one hiss was heard, since a repeat was told by name alone.
  it('is the same sound from the same place, so a pack hissing at once is heard as a pack', () => {
    const hiss = (x: number) => ({ sound: 'animal.hiss', at: { x, y: 0, z: 4 }, volume: 2 }) as const
    expect(repeatKey(hiss(3))).not.toBe(repeatKey(hiss(7)))
    expect(repeatKey(hiss(3))).toBe(repeatKey(hiss(3.2)))
    expect(repeatKey({ sound: 'step.walk', at: null, volume: 0.4 })).toBe('step.walk')
  })

  // Found rendering a real death (careful seed 1, first-timer): the pack re-hissed about four times a
  // second for thirteen seconds and every hiss started, a wall of noise louder than the death itself.
  it('lets two hisses sound at once, and a third only when it is clearly nearer', () => {
    const now = 10
    const two = [{ metres: 8, until: 10.5 }, { metres: 12, until: 10.7 }]
    expect(admitHiss([], 30, now)).toBe(true)
    expect(admitHiss(two.slice(0, 1), 30, now)).toBe(true)
    expect(admitHiss(two, 7, now)).toBe(false)
    expect(admitHiss(two, 5, now)).toBe(true)
    expect(admitHiss(two, 30, 10.6)).toBe(true)
  })
})

describe('the day by the screen', () => {
  const day = (centre: { x: number; z: number }, span: number) => ({ kind: 'day', growth: 1, guests: 0, pens: [], centre, span, coast: 0 }) as const
  it('hears a pen in a close view louder, a pen off screen fainter and to its side', () => {
    const pen = { x: 100, z: 50 }
    const whole = onScreen(day({ x: 100, z: 100 }, 240), pen)
    const close = onScreen(day({ x: 100, z: 50 }, 60), pen)
    const off = onScreen(day({ x: -100, z: 50 }, 60), pen)
    expect(close.gain).toBeGreaterThan(whole.gain)
    expect(off.gain).toBeLessThan(whole.gain)
    expect(off.inView).toBe(false)
    expect(off.pan).toBe(1)
  })
})

describe('an animal eating is a place (R89)', () => {
  const b = () => cut.breach
  const eater = (over: Partial<(typeof cut.breach.actors)[number]>) => ({ ...b().actors[0]!, kind: 'tyrannosaurus', mode: 'feeding', pack: null, at: { x: b().player.at.x + 30, z: b().player.at.z }, ...over }) as (typeof cut.breach.actors)[number]
  const night = (actors: typeof cut.breach.actors, attention: typeof cut.breach.attention = []) =>
    sceneOf({ ...cut, breach: { ...b(), opening: null, actors, attention, headline: { ...b().headline, phase: 'away' } } }, null)
  const feeding = (scene: ReturnType<typeof sceneOf>) => (scene.kind === 'night' ? (scene.feeding ?? []) : [])

  it('hears one eating with its head down, from where it lies, and not once it looks up', () => {
    const down = feeding(night([eater({})]))
    expect(down).toHaveLength(1)
    expect(down[0]!.at).toEqual(eater({}).at)
    const looking = { state: 'ignoring', seconds: 0, by: null, noticed: 0.4 } as const
    expect(feeding(night([eater({})], [looking]))).toEqual([])
    expect(feeding(night([eater({ mode: 'stalk' })]))).toEqual([])
  })

  it('hears a pack eating as one voice, its nearest animal', () => {
    const p = b().player.at
    const pack = 3 as (typeof cut.breach.actors)[number]['pack']
    const near = eater({ id: 0 as never, pack, kind: 'velociraptor', at: { x: p.x + 12, z: p.z } })
    const far = eater({ id: 1 as never, pack, kind: 'velociraptor', at: { x: p.x + 20, z: p.z } })
    const heard = feeding(night([far, near]))
    expect(heard).toHaveLength(1)
    expect(heard[0]!.at).toEqual(near.at)
  })

  it('hears one lying at rest as not eating', () => {
    expect(feeding(night([eater({ id: 0 as never, mode: 'rest' })]))).toEqual([])
  })
})

describe('a pack that has noticed you (round three)', () => {
  const b = () => cut.breach
  const raptor = (id: number, pack: number, over: Partial<(typeof cut.breach.actors)[number]> = {}) =>
    ({ ...b().actors[0]!, id, kind: 'velociraptor', mode: 'stalk', pack, at: { x: b().player.at.x + 10 + id, z: b().player.at.z }, ...over }) as unknown as (typeof cut.breach.actors)[number]
  const heard = (actors: typeof cut.breach.actors, attention: typeof cut.breach.attention) => {
    const scene = sceneOf({ ...cut, breach: { ...b(), opening: null, actors, attention, headline: { ...b().headline, phase: 'away' } } }, null)
    return scene.kind === 'night' ? scene.animals : []
  }
  const warning = (by: 'sight' | 'relay' | 'shot') => ({ state: 'warning', seconds: 3, by, noticed: 2 }) as const

  it('gives each pack its own voice, the same for all of a pack', () => {
    const [a, b2, c] = heard([raptor(0, 1), raptor(1, 1), raptor(2, 2)], [])
    expect(a!.voice).toBe(b2!.voice)
    expect(a!.voice).not.toBe(c!.voice)
  })

  it('hears a pack woken by a horn or a shot as roused, and one that saw you as having found you', () => {
    const [byHorn, byShot, bySight] = heard([raptor(0, 1), raptor(1, 2), raptor(2, 3)], [warning('relay'), warning('shot'), warning('sight')])
    expect(byHorn!.stirred).toBe('roused')
    expect(byShot!.stirred).toBe('roused')
    expect(bySight!.stirred).toBe('found')
    expect(heard([raptor(0, 1)], [])[0]!.stirred).toBeUndefined()
  })

  it('hears the crouch before the leap', () => {
    expect(heard([raptor(0, 1, { mode: 'crouch' })], [])[0]!.crouching).toBe(true)
    expect(heard([raptor(0, 1)], [])[0]!.crouching).toBeUndefined()
  })
})

// Gameplay's ask (round twenty-one, the quiet wait): the big one that gave up passed the player at 10 m in silence, dropped
// from the scene the moment it went 'away'.
describe('the big one going home (sound fourteen)', () => {
  it('is heard walking home, hunting no one, until it is at its pen\'s middle; then the scene lets it go', () => {
    const b = cut.breach
    // The careful park's night has no big one; its headline's pen stands for one.
    const level = { ...cut.level, bigOne: { pen: cut.level.headline.pen, species: cut.level.headline.species } }
    const home = penCentre(level, level.bigOne.pen)
    const headlineAt = (at: { x: number; z: number }, until?: Tick) => {
      const scene = sceneOf({ ...cut, level, breach: { ...b, opening: null, actors: [], headline: { ...b.headline, phase: 'away', at, ...(until === undefined ? {} : { until }) } } }, null)
      return scene.kind === 'night' ? scene.animals.find((a) => a.key === 'headline') : undefined
    }
    const going = headlineAt({ x: home.x + 40, z: home.z })
    expect(going).toMatchObject({ hunts: false, homeward: true })
    expect(headlineAt(home)).toBeUndefined()
    // Feeding or resting where it stands (`until`) is not a walk home.
    expect(headlineAt({ x: home.x + 40, z: home.z }, (b.tick + 100) as Tick)).toBeUndefined()
  })

  it('lets you be where it gave up: it settles and turns away, as a large animal backing off', () => {
    const from = { x: 10, z: 20 }
    expect(soundsFor([{ kind: 'bigOneLeaves', from, home: { x: 0, z: 0 } }]).map((c) => [c.sound, c.at])).toEqual([['animal.settle', { x: 10, y: 0, z: 20 }]])
  })
})

it('hears one that was bred deep as deep at night as in its pen, and one nobody bred as its kind (R307)', () => {
  const { seed, park } = referencePark('exposed'), genes: Genes = { voice: ['deep', 'deep'] }
  const night = (bred: boolean) => {
    const game = nightOf(bred ? { ...park, pens: park.pens.map((p) => ({ ...p, genes })) } : park, seedOf(seed)).act
    const past = { ...game, breach: { ...game.breach, opening: null } }
    const scene = sceneOf(past, { screen: 'firstPerson', view: breachView(past, []) })
    return scene.kind === 'night' ? scene.animals : []
  }
  const heard = night(true).flatMap((a) => (a.cents === undefined ? [] : [a.cents]))
  expect(heard).toContain(voiceCents(genes))
  expect(night(false).length).toBeGreaterThan(0)
  expect(night(false).some((a) => a.cents !== undefined)).toBe(false)
})
