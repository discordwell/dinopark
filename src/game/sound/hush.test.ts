/**
 * R244: under the night's horror look the night says less and nearer, with silence before; the growl before an attack stays
 * as it is. Through the game's own engine with no sound made (nullAudio.ts).
 */
import { describe, expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import { createEngine } from './engine.ts'
import { HUSHED, SPOKEN, speakerPost, type NightTuning } from './hush.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()

const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }
const raptor = (z: number): HeardAnimal => ({ at: { x: 0, z }, kind: 'velociraptor', hunts: true, key: 'actor:3', voice: 0.4, stirred: 'found' })
const night = (animals: HeardAnimal[]): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: 10, visitorCenter: null })
const engineWith = (tuning: NightTuning) => createEngine(new NullContext() as unknown as BaseAudioContext, new NullContext().destination as unknown as AudioNode, 7, tuning)

describe('the hushed night (R244)', () => {
  it('has a pack near you breathe where it chattered, and one farther off say nothing', () => {
    const chitter = (z: number, tuning: NightTuning) => {
      const engine = engineWith(tuning)
      const scene = night([raptor(z)])
      engine.update(scene, ear, 0)
      return engine.cue({ sound: 'pack.chitter', at: { x: 0, y: 0, z }, volume: 1 }, scene, ear, 0.1)
    }
    expect(chitter(-8, HUSHED)?.as).toBe('animal.prowl')
    expect(chitter(-20, HUSHED)).toBeNull()
    expect(chitter(-8, SPOKEN)).not.toBeNull()
    expect(chitter(-8, SPOKEN)?.as).toBeUndefined()
  })

  it('keeps the growl before an attack as loud and as far as it was, over a bed gone quieter', () => {
    const growl = (tuning: NightTuning) => {
      const engine = engineWith(tuning)
      const scene = night([raptor(-9)])
      const started = engine.update(scene, ear, 0)
      return { growl: engine.cue({ sound: 'animal.growl', at: { x: 0, y: 0, z: -9 }, volume: 1 }, scene, ear, 0.1)!, bed: started.find((h) => h.key === 'bed.duck')!.gain }
    }
    const [today, hushed] = [growl(SPOKEN), growl(HUSHED)]
    expect(hushed.growl.gain).toBeCloseTo(today.growl.gain)
    expect(hushed.bed).toBeLessThan(today.bed / 3)
  })

  it('finds the drowned speaker on a post near you, never on top of you or out of hearing', () => {
    const reach = HUSHED.bed.speaker!.metres
    expect(speakerPost([{ x: 2, z: 0 }, { x: 60, z: 0 }], { x: 0, z: 0 }, reach)).toBeNull()
    expect(speakerPost([{ x: 2, z: 0 }, { x: 0, z: 20 }, { x: 11, z: 0 }], { x: 0, z: 0 }, reach)).toEqual({ x: 11, z: 0 })
  })
})
