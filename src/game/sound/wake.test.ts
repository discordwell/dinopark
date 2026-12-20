/**
 * Regression (sound thirteen, tools/sound/island-heard.ts on ?day=island with the zoo's run saved at the move): the saved
 * run's Continue was the page's first click, made before the move had a sound player, so it started nothing, and the
 * move's first card (its brass band) went unheard until a second click.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const cue = vi.fn(() => ({ gain: 1, pan: 0, ahead: 1, metres: 0 }))
vi.mock('./engine.ts', () => ({ createEngine: () => ({ setMuted: () => {}, setEars: () => {}, update: () => [], cue }), placeCue: () => ({ gain: 1, pan: 0 }) }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('the page sound starts on the first click', () => {
  it('starts on a click made before any player is on the page, and the first player then hears its first frame', async () => {
    const listeners = new Map<string, () => void>()
    vi.stubGlobal('window', { addEventListener: (type: string, f: () => void) => listeners.set(type, f), removeEventListener: () => {} })
    vi.stubGlobal('navigator', { userActivation: { isActive: true } })
    vi.stubGlobal('AudioContext', class { state = 'running'; currentTime = 0; destination = {}; resume = () => Promise.resolve() })
    const { createSoundPlayer } = await import('./sound.ts')
    // The Continue on the saved run's card: the page's first click, with no player yet.
    listeners.get('pointerdown')?.()
    const player = createSoundPlayer()
    player.play([{ sound: 'move.good', at: null, volume: 1 }], null, { kind: 'quiet' })
    expect(cue).toHaveBeenCalledTimes(1)
    player.dispose()
  })
})
