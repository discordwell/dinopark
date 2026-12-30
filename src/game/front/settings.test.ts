import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STANDARD, settingsOf } from './settings.ts'

let kept: Map<string, string>
beforeEach(() => {
  kept = new Map()
  vi.resetModules()
  vi.stubGlobal('window', { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } })
})

describe('the settings as they were kept', () => {
  it('takes over what each version before this page kept under a name of its own', async () => {
    for (const [k, v] of [['dinopark.lookSpeed', '1.6'], ['dinopark.muted', '1'], ['dinopark.ears', 'headphones'], ['dinopark.soundMarks', '1'], ['dinopark.writtenLines', '1']] as const) kept.set(k, v)
    const { readSettings, settings } = await import('./settings.ts')
    readSettings()
    expect(settings()).toEqual({ ...STANDARD, look: 1.6, muted: true, ears: 'headphones', soundMarks: true, written: true })
  })
  it('is read again as it was changed', async () => {
    const first = await import('./settings.ts')
    first.readSettings()
    first.change({ words: 1.3, shake: 0, loud: { ...STANDARD.loud, music: 0.25 }, keys: { 'day.turn': 'KeyT' } })
    vi.resetModules()
    const again = await import('./settings.ts')
    again.readSettings()
    expect(again.settings()).toEqual({ ...STANDARD, words: 1.3, shake: 0, loud: { ...STANDARD.loud, music: 0.25 }, keys: { 'day.turn': 'KeyT' } })
  })
  it('is not troubled by the switch for a slow machine that there was till 2026-12-29 (R464)', () => {
    expect(settingsOf({ lean: true, shake: 0 })).toEqual({ ...STANDARD, shake: 0 })
  })
  it('is the game\'s own wherever what was kept is no value of today\'s', () => {
    for (const raw of [null, 7, 'x', [], { words: 9, look: -1, shake: 'much', loud: { voices: 4 }, keys: { 'day.turn': 3 }, muted: 'yes' }]) expect(settingsOf(raw)).toEqual(STANDARD)
  })
})
