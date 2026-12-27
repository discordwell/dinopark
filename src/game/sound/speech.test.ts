/**
 * R265: nobody talks over an animal. Through the game's own engine with no sound made (nullAudio.ts), each recording stood in for by its
 * length: a line waits while a hunter awake to you is near or growling, one being said is broken off, and what matters is said when it is over.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import type { SoundCue } from '../../contract/view.ts'
import { secondsOf, SPEECH_SOUND } from '../../core/data/speech.ts'
import { findsOut, HELD_BY } from '../../core/view/speech.ts'
import { createEngine } from './engine.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()
beforeEach(() => vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => url })))
afterEach(() => vi.unstubAllGlobals())

const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }
const raptor = (z: number): HeardAnimal => ({ at: { x: 0, z }, kind: 'velociraptor', hunts: true, key: 'actor:3', voice: 0.4, stirred: 'found' })
const night = (animals: HeardAnimal[], below = false): SoundScene => ({ kind: 'night', ...(below ? { below: { inRoom: true, hatches: [] } } : {}), speaks: true, player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: 40, visitorCenter: null })
const say = (line: string, at: SoundCue['at'] = null): SoundCue => ({ sound: 'voice.say', at, volume: 1, line })

/** What is said and broken off over `seconds` of a night whose animals `there` gives, `cues` started at their times. */
async function heard(seconds: number, there: (t: number) => HeardAnimal[], cues: readonly (readonly [number, SoundCue])[], below = false, here = 0): Promise<{ key: string; at: number }[]> {
  const ctx = new NullContext()
  let arrive = (): void => {}
  if (here > 0) { const way = new Promise<void>((done) => { arrive = done }); vi.stubGlobal('fetch', async (url: string) => { await way; return { ok: true, arrayBuffer: async () => url } }) }
  Object.assign(ctx, { decodeAudioData: async (data: unknown) => ({ duration: secondsOf(/voice\/(.+)\.mp3/.exec(String(data))![1]!) }) })
  const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, 5)
  const all = engine.voices()
  if (here === 0) await all
  const out: { key: string; at: number }[] = []
  let next = 0
  for (let i = 0; i <= seconds * 30; i++) {
    const t = i / 30
    ctx.currentTime = t
    if (here > 0 && t >= here) { arrive(); await all }
    const scene = night(there(t), below)
    for (const h of engine.update(scene, ear, t)) if (h.key.startsWith('voice.say')) out.push({ key: h.key, at: h.at ?? t })
    while (next < cues.length && cues[next]![0] <= t) engine.cue(cues[next++]![1], scene, ear, t)
  }
  return out
}

describe('the voices of the night, and the animals (R265)', () => {
  it('says a line at once with nothing near, or with a hunter that has not noticed you', async () => {
    const said = await heard(3, () => [{ ...raptor(-8), stirred: undefined } as HeardAnimal], [[1, say('you.one')]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.one'])
    expect(said[0]!.at).toBeLessThan(1.1)
  })

  it('holds a line while a hunter awake to you is near, and says it once it has been gone a moment', async () => {
    const said = await heard(12, (t) => (t < 5 ? [raptor(-8)] : []), [[1, say('you.one')]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.one'])
    expect(said[0]!.at).toBeGreaterThanOrEqual(5 + SPEECH_SOUND.yields.afterSeconds - 0.1)
  })

  it('holds it too while a pair looks for you near by, or passes beside you on its round; not for one that walks its round farther off', async () => {
    const pair = (z: number, prowls: 'about' | 'round'): HeardAnimal => ({ ...raptor(z), stirred: undefined, prowls }) as HeardAnimal
    const when = async (a: HeardAnimal): Promise<number> => (await heard(12, (t) => (t < 5 ? [a] : []), [[1, say('you.one')]]))[0]!.at
    expect(await when(pair(-12, 'about'))).toBeGreaterThan(5)
    expect(await when(pair(-6, 'round'))).toBeGreaterThan(5)
    expect(await when(pair(-12, 'round'))).toBeLessThan(1.1)
  })

  // Playtest day-3, 2026-12-26: a kept night opened at the shut gate, and the line he says there came before its recording.
  it('waits for a recording that is still on its way, and says it as it comes', async () => {
    const said = await heard(8, () => [], [[0.5, say('you.shut')]], false, 3)
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.shut'])
    expect(said[0]!.at).toBeGreaterThanOrEqual(2.9)
    expect(said[0]!.at).toBeLessThan(3.2)
  })

  // Found playing it (2026-12-22): "That's one." never came: the pen's own pair stood over the room.
  it('talks in a room, whatever walks over its roof', async () => {
    expect((await heard(3, () => [raptor(-4)], [[1, say('you.one')]], true)).map((s) => s.key)).toEqual(['voice.say:you.one'])
  })

  it('lets what does not matter go unsaid when they stay', async () => {
    expect(await heard(20, () => [raptor(-8)], [[1, say('you.one')]])).toEqual([])
  })

  it('breaks off what you are saying as one comes, and says over what you have to know', async () => {
    const said = await heard(14, (t) => (t > 2 && t < 6 ? [raptor(-9)] : []), [[1, say('you.lockdown')]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.lockdown', 'voice.say:you.lockdown:stop', 'voice.say:you.lockdown'])
    expect(said[1]!.at).toBeLessThan(2.1)
    expect(said[2]!.at).toBeGreaterThan(6)
  })

  // far-10, 2026-12-27: "A RULE READ OUT", and begun again from the start when he had bumped into something. It is said in pieces now, and only the piece that was broken off is said over.
  it('takes up what holds the gates where it was broken off, and not from the start', async () => {
    const cues = findsOut(HELD_BY.radio).map((c): [number, SoundCue] => [1, c]), into = 1 + (cues[1]![1].after ?? 0) + 1
    const said = await heard(40, (t) => (t > into && t < into + 3 ? [raptor(-9)] : []), cues)
    expect(said.map((s) => s.key.replace('voice.say:', ''))).toEqual(['you.roads', 'you.gates', 'you.gates:stop', 'you.gates', 'you.below', 'you.pen'])
  })

  // far-3, 1251 to 1261: "One more like that and I am dead": one more came, a man took it, and the line was begun again.
  it('does not take up a warning again once what it warned of has come', async () => {
    const said = await heard(16, (t) => (t > 2 && t < 6 ? [raptor(-9)] : []), [[1, say('you.hurt')], [4, say('shout.2', { x: 3, y: 1, z: 3 })]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.hurt', 'voice.say:you.hurt:stop', 'voice.say:shout.2'])
    const mended = await heard(16, (t) => (t > 2 && t < 6 ? [raptor(-9)] : []), [[1, say('you.hurt')], [4, { sound: 'player.mend.quiet', at: null, volume: 1 }]])
    expect(mended.map((s) => s.key)).toEqual(['voice.say:you.hurt', 'voice.say:you.hurt:stop'])
    // The bite that brings the line does not take it away.
    const bitten = await heard(6, () => [], [[1, { sound: 'player.hurt', at: null, volume: 1 }], [1, { ...say('you.hurt'), after: 2 }]])
    expect(bitten.map((s) => s.key)).toEqual(['voice.say:you.hurt'])
  })

  it('keeps the men of the roll call apart, however long the first has waited', async () => {
    const said = await heard(16, (t) => (t < 4 ? [raptor(-6)] : []), [[0.5, say('here.0')], [2.2, say('here.1')]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:here.0', 'voice.say:here.1'])
    expect(said[1]!.at - said[0]!.at).toBeGreaterThan(1.5)
  })

  it('lets nobody speak over anybody: the radio waits for you to have done', async () => {
    const said = await heard(12, () => [], [[1, say('you.wreck')], [1.2, say('radio.storm', { x: 8, y: 1, z: 0 })]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:you.wreck', 'voice.say:radio.storm'])
    expect(said[1]!.at - said[0]!.at).toBeGreaterThanOrEqual(secondsOf('you.wreck'))
  })

  it('has a man shout as he runs in, whatever is near', async () => {
    const said = await heard(3, () => [raptor(-6)], [[1, say('shout.2', { x: 4, y: 1, z: -4 })]])
    expect(said.map((s) => s.key)).toEqual(['voice.say:shout.2'])
  })
})
