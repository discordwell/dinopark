/**
 * Look round twenty-nine (R182 (3)): the setting that draws each animal's sound on its side. Off by default; with it on,
 * a sound to your right is marked at the right edge, one behind at the bottom, none for a sound with no place or not an
 * animal's, and each goes after SOUND_MARKS.holdSeconds.
 */
import { describe, expect, it } from 'vitest'
import type { FirstPersonView, SoundCue } from '../../contract/view.ts'
import { SOUND_MARKS } from '../../core/data/look.ts'
import { createSoundMarks, soundMarksOn } from './soundMarks.ts'

const frame = (sounds: readonly SoundCue[]): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, sounds } as unknown as FirstPersonView)
const cue = (sound: SoundCue['sound'], x: number, z: number): SoundCue => ({ sound, at: { x, y: 0, z }, volume: 1 })

describe('the sound marks', () => {
  it('are off until the player turns them on', () => {
    expect(soundMarksOn()).toBe(false)
  })
  it('mark an animal heard on its side, nearer larger, and forget it after the hold', () => {
    const marks = createSoundMarks()
    const [right, behind, ...rest] = marks(frame([cue('animal.hiss', 10, 0), cue('animal.call', 0, 35), cue('ui.click', 5, 0), { sound: 'animal.call', at: null, volume: 1 }]), 0, 16 / 9)
    expect(rest).toEqual([])
    expect([right!.x, right!.y]).toEqual([expect.closeTo(1, 6), expect.closeTo(0.5, 6)])
    expect([behind!.x, behind!.y]).toEqual([expect.closeTo(0.5, 6), expect.closeTo(1, 6)])
    expect(right!.size).toBeGreaterThan(behind!.size)
    expect(marks(frame([]), SOUND_MARKS.holdSeconds / 2, 16 / 9)).toHaveLength(2)
    expect(marks(frame([]), SOUND_MARKS.holdSeconds, 16 / 9)).toHaveLength(0)
  })
})
