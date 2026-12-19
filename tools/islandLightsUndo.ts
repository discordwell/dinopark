// `--without` on the island's idle tools: play with core sixteen's lights undone (data/island.ts ISLAND_LIGHTS, each
// at its undo), so a table prints with and without them from one tree. `--undo-pen-tours`: core eighteen's step 5 mend
// (data/island.ts ISLAND_PEN_TOURS) at its undo.
import { ISLAND_LIGHTS, ISLAND_PEN_TOURS } from '../src/core/data/island.ts'

export const ISLAND_LIGHTS_UNDONE = { fieldWhilePreyDoubles: false, stallFlatMonths: 3 } as const
if (process.argv.includes('--without')) Object.assign(ISLAND_LIGHTS as { -readonly [K in keyof typeof ISLAND_LIGHTS]: unknown }, ISLAND_LIGHTS_UNDONE)
const penToursUndone = process.argv.includes('--undo-pen-tours')
if (penToursUndone) (ISLAND_PEN_TOURS as { pensPayTour: boolean }).pensPayTour = false
export const LIGHTS_NOTE = `${process.argv.includes('--without') ? 'without core sixteen\'s lights (ISLAND_LIGHTS at their undo)' : 'with core sixteen\'s lights (ISLAND_LIGHTS)'}; ${penToursUndone ? 'without' : 'with'} core eighteen's pen tours (ISLAND_PEN_TOURS)`
