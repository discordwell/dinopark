/** The control screen's sound beside the builder's, on the page's one engine. */
import { afterEach, expect, it, vi } from 'vitest'
import type { SoundScene } from '../sound/scene.ts'
import type { Escape } from '../../core/control/state.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.doUnmock('../sound/engine.ts')
  vi.resetModules()
})

// isle-1 and isle-2, 2026-12-22: "the murmur of guests started about sixty times in two seconds" as the chair turned back.
it('leaves the page to the builder while the chair turns back, and is still heard', async () => {
  const scenes: string[] = [], cues: string[] = []
  vi.doMock('../sound/engine.ts', () => ({ createEngine: () => ({ update: (s: SoundScene) => { scenes.push(s.kind); return [] }, cue: (c: { sound: string }) => { cues.push(c.sound); return null }, setMuted() {}, setEars() {}, dispose() {} }) }))
  const gestures = new Map<string, () => void>()
  vi.stubGlobal('window', { addEventListener: (type: string, f: () => void) => gestures.set(type, f), removeEventListener() {} })
  vi.stubGlobal('navigator', { userActivation: { isActive: true } })
  vi.stubGlobal('AudioContext', class { state = 'running'; currentTime = 0; destination = {} })
  const { createSoundPlayer } = await import('../sound/sound.ts')
  const { createControlSound } = await import('./hear.ts')
  gestures.get('pointerdown')!()
  const builder = createSoundPlayer(), control = createControlSound(false), out = { beasts: [], guests: [] } as unknown as Escape
  control.frame(out, 0.03, { x: 0, y: 0 }, 300, 'fight')
  control.play('chair.roll')
  for (let i = 0; i < 60; i++) {
    builder.play([], null, { kind: 'island', centre: { x: 0, z: 0 }, span: 300, coast: 0, town: { x: 0, z: 0 }, animals: [], guests: [{ at: { x: 0, z: 0 }, n: 90 }] })
    control.frame(out, 0.03, { x: 0, y: 0 }, 300, 'back')
  }
  expect(scenes.filter((s, i) => i > 0 && s !== scenes[i - 1])).toEqual(['island'])
  expect(cues).toContain('chair.roll')
})
