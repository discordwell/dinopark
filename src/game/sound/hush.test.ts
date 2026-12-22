/**
 * R244: with its face on (R264) the night says less and nearer, with silence before; the growl before an attack stays
 * as it is. Through the game's own engine with no sound made (nullAudio.ts).
 */
import { describe, expect, it } from 'vitest'
import { installNullAudio, NullContext } from '../../../tools/sound/nullAudio.ts'
import { createEngine } from './engine.ts'
import { HUSHED, speakerPost } from './hush.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

installNullAudio()

const ear = { x: 0, y: 1.7, z: 0, yaw: 0 }
const raptor = (z: number): HeardAnimal => ({ at: { x: 0, z }, kind: 'velociraptor', hunts: true, key: 'actor:3', voice: 0.4, stirred: 'found' })
const night = (speaks: boolean, animals: HeardAnimal[]): SoundScene => ({ kind: 'night', ...(speaks ? { speaks: true as const } : {}), player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: 10, visitorCenter: null })
const engine7 = () => createEngine(new NullContext() as unknown as BaseAudioContext, new NullContext().destination as unknown as AudioNode, 7)

describe('the hushed night (R244)', () => {
  it('has a pack near you breathe where it chattered, and one farther off say nothing', () => {
    const chitter = (z: number, hushed: boolean) => {
      const engine = engine7()
      const scene = night(hushed, [raptor(z)])
      engine.update(scene, ear, 0)
      return engine.cue({ sound: 'pack.chitter', at: { x: 0, y: 0, z }, volume: 1 }, scene, ear, 0.1)
    }
    expect(chitter(-8, true)?.as).toBe('animal.prowl')
    expect(chitter(-20, true)).toBeNull()
    expect(chitter(-8, false)).not.toBeNull()
    expect(chitter(-8, false)?.as).toBeUndefined()
  })

  it('keeps the growl before an attack as loud and as far as it was, over a bed gone quieter', () => {
    const growl = (speaks: boolean) => {
      const engine = engine7()
      const scene = night(speaks, [raptor(-9)])
      const started = engine.update(scene, ear, 0)
      return { growl: engine.cue({ sound: 'animal.growl', at: { x: 0, y: 0, z: -9 }, volume: 1 }, scene, ear, 0.1)!, bed: started.find((h) => h.key === 'bed.duck')!.gain }
    }
    const [today, hushed] = [growl(false), growl(true)]
    expect(hushed.growl.gain).toBeCloseTo(today.growl.gain)
    expect(hushed.bed).toBeLessThan(today.bed / 3)
  })

  it('finds the drowned speaker on a post near you, never on top of you or out of hearing', () => {
    const reach = HUSHED.bed.speaker!.metres
    expect(speakerPost([{ x: 2, z: 0 }, { x: 60, z: 0 }], { x: 0, z: 0 }, reach)).toBeNull()
    expect(speakerPost([{ x: 2, z: 0 }, { x: 0, z: 20 }, { x: 11, z: 0 }], { x: 0, z: 0 }, reach)).toEqual({ x: 11, z: 0 })
  })
})
