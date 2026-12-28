// An area of day-7's island as the page draws it for one on his feet, in Node.
import { createAreaStage, type AreaStage } from '../src/game/areas/areaStage.ts'
import { reliefUnder } from '../src/core/areas/relief.ts'
import { readIsle } from '../src/core/areas/reading.ts'
import { createCoasterScene } from '../src/game/builder/coasterScene.ts'
import { createGondolaScene } from '../src/game/builder/gondolaScene.ts'
import { made as layGround, type DayGround } from '../src/game/builder/dayGround.ts'
import type { AreaReading } from '../src/core/areas/reading.ts'
import type { HeartId } from '../src/core/data/areas.ts'
import { Group } from 'three'
import { isleOf } from './isles.ts'

export const left = isleOf('d7')
export function stageOf(id: HeartId): { stage: AreaStage; reading: AreaReading; ground: DayGround | null } {
  const { isle } = left.run, reading = readIsle(isle).areas.find((a) => a.area.id === id)!, relief = reliefUnder({ seed: isle.seed, area: reading.area }), ground = relief && layGround(relief)
  const stage = createAreaStage(id, () => ground), { site } = reading.area, still = new Group(), moving = new Group()
  const near = { half: 24, mpp: 0.07 }
  if (site.coasters?.length) { const s = createCoasterScene(); s.frame({ park: site, coasters: site.coasters, drawn: null, resting: new Set(), clock: 0, test: null, ...near }, 0); still.add(s.still) }
  if (site.lines?.length) { const s = createGondolaScene(); s.frame({ park: site, lines: site.lines, drawn: null, resting: new Set(), clock: 0, test: null, ...near }, 0); still.add(s.still) }
  stage.draw(reading, 0, 24, 720, { full: true, skip: -1, held: null, occupied: false, crates: isle.crates, about: { guests: [], keepers: [], poses: new Map(), out: [], lifeSize: true, afoot: true }, also: { still, moving, keys: { still: 'rides', moving: '' } }, open: true, level: false })
  stage.root.updateMatrixWorld(true)
  return { stage, reading, ground }
}
