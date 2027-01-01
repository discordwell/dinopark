/**
 * Whoever was away comes back to the sound as it is now, and not to all he has missed: a page that nobody looks at draws no pictures, and between two zones of a night none is drawn either, but the sound's clock goes on. The rain, the
 * crickets, the birds and the tune made up for it in the first picture, each drop: after ten minutes 36,400 parts of sound began in the same moment (tools/play/pageNight.ts, 2027-01-01, where it held the page for seconds behind a gate).
 */
import { expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import { createEngine } from './engine.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()
let made = 0
for (const name of ['OscillatorNode', 'AudioBufferSourceNode'] as const) {
  const Was = (globalThis as unknown as Record<string, new (...a: unknown[]) => object>)[name]!
  ;(globalThis as Record<string, unknown>)[name] = class extends Was { constructor(...a: unknown[]) { super(...a); made++ } }
}

const at = { x: 4, z: 6 }, herd: HeardAnimal[] = [{ at, kind: 'gallimimus', hunts: false, key: 'actor:1' }]
const SCENES: Readonly<Record<string, SoundScene>> = {
  'the night in the rain, something eating near by': { kind: 'night', rain: true, player: { x: 0, z: 0 }, surface: 'grass', animals: herd, hunterMetres: Infinity, visitorCenter: null, feeding: [{ key: 'herd', at, kind: 'gallimimus' }] },
  'the zoo by day': { kind: 'day', growth: 1, guests: 400, pens: herd, centre: { x: 0, z: 0 }, span: 60, coast: 1, water: [at], turnstiles: 1, mending: [at] },
  'the island by day': { kind: 'island', centre: { x: 0, z: 0 }, span: 60, coast: 1, town: { x: 300, z: 0 }, animals: herd, guests: [{ at, n: 200 }] },
  'the control room': { kind: 'room', animals: [] },
}

it.each(Object.entries(SCENES))('begins again with %s as it is, after ten minutes without a picture', (_, scene) => {
  const ctx = new NullContext(), engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 3), ear = { x: 0, y: 1.7, z: 0, yaw: 0 }
  const picture = (now: number): number => { const was = made; ctx.currentTime = now; engine.update(scene, ear, now); return made - was }
  let busiest = 0, all = 0
  for (let n = 0; n < 60 * 30; n++) { const m = picture(n / 30); if (n > 30) { busiest = Math.max(busiest, m); all += m } }
  expect(all, 'it is heard').toBeGreaterThan(0)
  // As much as its busiest picture has, and some more: each of its voices may begin in the same one.
  expect(picture(60 + 600)).toBeLessThanOrEqual(busiest * 3 + 20)
})
