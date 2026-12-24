def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/game/fp/opening/sounds.ts',[
(" * Presentation state only: which keys were heard.\n"," * Presentation state only: which keys were heard, on this screen alone: every leg of a night's journey (R339) begins its clock,\n * and so its keys, over again.\n"),
("export function createOpeningSounds(): (view: ScreenView | null) => SoundCue[] {\n  const heard = new Set<string>()\n  return (view) => {\n","export function createOpeningSounds(): (view: ScreenView | null, screen?: string) => SoundCue[] {\n  const heard = new Set<string>()\n  let on = ''\n  return (view, screen = '') => {\n    if (screen !== on) { heard.clear(); on = screen }\n"),
])
sub('src/game/app/hooks.ts',[("...openingSounds(view), ...refusal]","...openingSounds(view, mounted.key), ...refusal]")])
sub('src/core/view/jeepView.ts',[
("lies = wants !== undefined && wantOf(road, n, id) !== null && b.part === undefined\n","taken = wantOf(road, n, id) === null || b.part !== undefined\n"),
("      ...(lies ? [entity(`jeep:part:${id}`,","      // Whoever had the key goes on lying there without it.\n      ...(wants !== undefined && (!taken || wants.what === 'key') ? [entity(`jeep:part:${id}`,"),
])
open('src/game/fp/opening/sounds.test.ts','w').write('''/** A moment is heard once on a screen, however many frames show it, and again where the next leg of the night's clock comes by the same key. */
import { expect, it } from 'vitest'
import type { ScreenView } from '../../../contract/view.ts'
import { createOpeningSounds } from './sounds.ts'

it('rings the bell of the second road's jeep as it did the first one's', () => {
  const bell = { key: 'jeep:bell:0:3', cue: { sound: 'jeep.bell', at: null, volume: 1 } }
  const view = { screen: 'firstPerson', view: { moments: [bell], opening: null } } as unknown as ScreenView
  const heard = createOpeningSounds()
  expect(heard(view, 'first road')).toHaveLength(1)
  expect(heard(view, 'first road')).toHaveLength(0)
  expect(heard(view, 'second road')).toHaveLength(1)
})
'''.replace("it('rings the bell of the second road's jeep as it did the first one's'", "it('rings the bell of the jeep on the second road as on the first'"))
