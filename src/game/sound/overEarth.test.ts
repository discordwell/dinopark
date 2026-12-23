/** 2026-12-23, playtest two-4 (1587-1591): in a keepers' room with nobody in it something sniffed "behind near". It stood in the pen six metres up. */
import { expect, it } from 'vitest'
import type { BreachEvent } from '../../contract/breach.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import { hearCue } from './engine.ts'
import { heardLine } from './ears.ts'

const sniff = { kind: 'prowl', what: 'sniff', by: 0, at: { x: 0, z: 3 } } as unknown as BreachEvent

it('a hunter in the pen over a keepers’ room is heard over your head, and one on your own ground beside you', () => {
  const from = { x: 0, y: 1.7, z: 0, yaw: 0 }
  const line = (machine?: { x: number; z: number }): string => {
    const cue = soundsFor([sniff], { ...(machine === undefined ? {} : { machine }) } as never)[0]!
    return heardLine({ t: 0, key: cue.sound, placed: true, ...hearCue(cue, from) }, 0, '')
  }
  expect(line()).toContain('behind near')
  expect(line()).not.toContain('overhead')
  expect(line({ x: 5, z: 5 })).toContain('overhead behind near')
})
