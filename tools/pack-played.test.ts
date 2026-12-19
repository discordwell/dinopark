import { describe, expect, it } from 'vitest'
import type { GameState } from '../src/contract/game.ts'
import { botPlayed } from './pack-fight.ts'
import { playedScript, readPlayed, type Played } from './pack-played.ts'

/** The page's recorder run on a night's states as a page at `every` ticks a frame would show them. */
function recorded(states: readonly GameState[], every: number): Played {
  let game: GameState | undefined
  let frame: (() => void) | undefined
  const page = { __dino: { ready: true, state: () => ({ game }) } } as { __dino: unknown; __played?: Played }
  new Function('window', 'requestAnimationFrame', playedScript())(page, (f: () => void) => (frame = f))
  for (let i = 0; i < states.length; i += every) {
    game = states[i]
    frame?.()
  }
  return page.__played as Played
}

describe('tools/pack-played.ts', () => {
  it("reads a scripted night under the second fight to pack-fight.ts's own counts, a row a tick and as the page keeps it at 5 ticks a frame", () => {
    const { played, fought, states } = botPlayed('compact', 5, 'finisher', 'wound')
    const n = readPlayed(played)
    const counts = { fired: fought.fired, hits: fought.hits, kills: fought.kills, wounds: fought.wounds, runs: fought.runs, comes: fought.comes, givesUp: fought.givesUp, hurts: fought.hurts, men: fought.men, deaths: fought.deaths, lowest: fought.lowest, emptySeconds: fought.emptySeconds }
    expect(fought.kills).toBeGreaterThan(0)
    expect(fought.wounds).toBeGreaterThan(0)
    expect((fought.comes.empty ?? 0) + (fought.comes.avenge ?? 0)).toBeGreaterThan(0)
    const read = (x: typeof n) => ({ fired: x.fired, hits: x.hits, kills: x.kills, wounds: x.wounds, runs: x.runs, comes: x.comes, givesUp: x.givesUp, hurts: x.hurts, men: x.men, deaths: x.deaths, lowest: x.lowest, emptySeconds: x.emptySeconds })
    expect(read(n)).toEqual(counts)
    expect(n.woundToFrame).toHaveLength(fought.wounds)
    const paged = readPlayed(recorded(states, 5))
    // At 5 ticks a frame the page sees an empty spell begin and end on its frames, so its empty time may differ by a
    // second (core eighteen: compact's night at TOWER.view [5, 7] is 393 s a tick and 392 s paged); the counts do not.
    expect({ ...read(paged), emptySeconds: 0 }).toEqual({ ...counts, emptySeconds: 0 })
    expect(Math.abs(paged.emptySeconds - counts.emptySeconds)).toBeLessThanOrEqual(1)
  }, 180_000)
})
