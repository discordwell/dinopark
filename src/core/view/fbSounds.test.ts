import { describe, expect, it } from 'vitest'
import { LAND } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import type { FbPark } from '../frontback/park.ts'
import { parkAtRound, playGame } from '../frontback/play.ts'
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { builtSounds, fbHandSounds, starSounds, type FbHand } from './daySounds.ts'

/** What a scripted player's clicks sound from the first morning to the cut on `seed`. */
function heardCues(seed: number, player: 'follower' | 'careful' = 'follower'): SoundCue[] {
  const cues: SoundCue[] = []
  playGame(seed, player, (before, _action, after) => cues.push(...builtSounds(before, after), ...starSounds(before, after)))
  return cues
}

describe('what a click builds, heard (round five; stranger I: "The builder made no sound in 2 h 24 min")', () => {
  it('has its own sound for each thing that goes up', () => {
    const sounds = new Set<SoundName>([...heardCues(2), ...heardCues(1, 'careful')].map((c) => c.sound))
    for (const s of ['build.pen', 'build.path', 'build.yard', 'build.station', 'build.control', 'build.shelter', 'build.stake', 'build.armoury', 'park.star'] as const) expect(sounds, s).toContain(s)
  })

  // Sound nine (R148; the builder's event names, 09:40Z): the zoo's new moments were voiced in round eight and played by nothing.
  it('rings a themed tower where its pen stands, three bells for the first tier', () => {
    // The first seed whose follower raises a tower is looked for and not assumed to be seed 1 (the coordinator, 2026-12-19).
    const tower = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => heardCues(seed).filter((c) => c.sound === 'build.tower')).find((cues) => cues.length > 0)
    expect(tower, 'no follower on seeds 1 to 8 raised a tower').toBeDefined()
    expect(tower![0]!.count).toBe(3)
    expect(tower![0]!.at).not.toBeNull()
  })

  it('stamps a plot of land bought, once a plot', () => {
    const bought = (park: FbPark): FbPark => (act(park, { type: 'land' }) as { readonly park: FbPark }).park
    const rich = { ...parkAtRound(1, 'follower', LAND.plots[0]!.round), cashM: 500 }, one = bought(rich)
    expect(builtSounds(rich, one).map((c) => c.sound)).toContain('park.plot')
    const next = { ...one, round: LAND.plots[1]!.round }
    expect(builtSounds(next, bought(next)).filter((c) => c.sound === 'park.plot')).toHaveLength(1)
  })
})

describe('the hand heard', () => {
  const idle: FbHand = { held: null, turn: 'south', hover: null, ok: null, inspecting: null, line: 'a' }
  const holding: FbHand = { ...idle, held: 'pen:stegosaurus', hover: 10, ok: true }
  it('picks, turns, and crosses from good ground to refused ground and back, each its own sound', () => {
    expect(fbHandSounds(idle, holding, false).map((c) => c.sound)).toEqual(['ui.pick'])
    expect(fbHandSounds(holding, { ...holding, turn: 'west' }, false).map((c) => c.sound)).toEqual(['ui.turn'])
    expect(fbHandSounds(holding, { ...holding, hover: 11, ok: false }, false).map((c) => c.sound)).toEqual(['hand.no'])
    expect(fbHandSounds({ ...holding, ok: false }, { ...holding, hover: 12 }, false).map((c) => c.sound)).toEqual(['hand.ok'])
    // Moving over ground of the same answer is silent: no tick on every cell.
    expect(fbHandSounds(holding, { ...holding, hover: 13 }, false)).toEqual([])
  })
  it('hears a part put back, but not the hand emptied by placing it', () => {
    expect(fbHandSounds(holding, idle, false).map((c) => c.sound)).toEqual(['ui.click'])
    expect(fbHandSounds(holding, idle, true)).toEqual([])
  })
  it('tolls once as one of the lost is opened from their sign, not the click of any other card (R137)', () => {
    expect(fbHandSounds(idle, { ...idle, lost: true }, false).map((c) => c.sound)).toEqual(['ui.lost'])
    expect(fbHandSounds({ ...idle, lost: true }, { ...idle, lost: true }, false)).toEqual([])
    expect(fbHandSounds({ ...idle, lost: true }, idle, false)).toEqual([])
  })
  it('hears the advisor say something new', () => {
    expect(fbHandSounds(idle, { ...idle, line: 'b' }, false).map((c) => c.sound)).toEqual(['advisor.say'])
    // Round six's morning tape: after each of your own clicks his next line bloops was a tic; it is read.
    expect(fbHandSounds(idle, { ...idle, line: 'b' }, true)).toEqual([])
  })
})
