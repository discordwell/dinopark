/** A moment is heard once on a screen, however many frames show it, and again where the next leg of the night's clock comes by the same key. */
import { expect, it } from 'vitest'
import type { ScreenView } from '../../../contract/view.ts'
import { createOpeningSounds } from './sounds.ts'

it('rings the bell of the jeep on the second road as on the first', () => {
  const bell = { key: 'jeep:bell:0:3', cue: { sound: 'jeep.bell', at: null, volume: 1 } }
  const view = { screen: 'firstPerson', view: { moments: [bell], opening: null } } as unknown as ScreenView
  const heard = createOpeningSounds()
  expect(heard(view, 'first road')).toHaveLength(1)
  expect(heard(view, 'first road')).toHaveLength(0)
  expect(heard(view, 'second road')).toHaveLength(1)
})
