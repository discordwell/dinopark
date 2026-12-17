/**
 * Unit `park-screens`. The builder's few words beside the pointer: how the held part is placed, and
 * why it will not go where it is held, each in a few words (the full sentence is describeRefusal's).
 */
import type { Refusal } from '../../contract/builder.ts'
import type { BuilderTool, BuilderView } from '../../contract/view.ts'
import { describeRefusal } from '../park/commands.ts'

/** How the held part is placed, in a few words. */
export const HOW: Readonly<Record<BuilderTool['tool'], string>> = {
  inspect: '',
  building: 'Click open ground.',
  pen: 'Click open ground.',
  tier: 'Click a pen.',
  // R78: the walk lays itself; nothing here speaks of its end or of closing a loop.
  walk: 'Click beside the walk to lay more.',
  view: 'Click right beside a pen.',
  glass: 'Click a pen in line with the walk.',
  station: 'Click near the walk.',
  tunnel: 'Click a pen.',
  remove: 'Click what to take away.',
}

const OCCUPIED_BY = { pen: 'A pen', building: 'A building', station: 'A station', walk: 'The walk', view: 'A viewing point' } as const

/** Why a part will not go here, in a few words; `tool` is the part in hand. */
export function shortWhy(r: Refusal, walk: BuilderView['walkState'] = 'open', tool: BuilderTool | null = null): string {
  switch (r.code) {
    case 'notNow':
      return 'Not this round'
    case 'outsideSite':
      return 'Off the site'
    case 'onWater':
      return 'On water'
    case 'cutOffByWater':
      return 'Cut off by water'
    case 'occupied':
      // Found by play: "Something's there" over open meadow, when a pen's far corner reached another pen.
      return `${OCCUPIED_BY[r.by]} in the way`
    case 'penTouches':
      // Round five play: a held strongpoint beside a pen read "Touches a building"; 'building' is the held part's side.
      if (tool?.tool === 'building') return r.what === 'water' ? 'Touches water' : 'Touches a pen'
      return r.what === 'water' ? 'Touches water' : r.what === 'pen' ? 'Touches a pen' : 'Touches a building'
    case 'cannotAfford':
      return `Costs $${r.costM.toFixed(1)}M`
    case 'notOnWalk':
      return 'Must be on the walk'
    case 'walkNotJoined':
      // First-timer, 2026-12-17: "Must join the walk" with no walk yet. R78: no word of the walk's end or a loop.
      return walk === 'none' ? 'Start beside the visitor center' : 'Must touch the walk'
    case 'walkNotClosed':
      return 'Must reach the visitor center'
    case 'cannotSeePen':
      return 'Too far from the pen'
    case 'deckNotAtFence':
      return 'Must be at a fence'
    case 'glassNotThroughPen':
      return 'Must cross a pen'
    case 'notSouthEdge':
      return 'South edge only'
    case 'strongpointTooCloseToBunker':
      // Found by play: a command center held by the strongpoint read "9.055385138137417 cells from the command center".
      return tool?.tool === 'building' && tool.building === 'bunker' ? 'Too close to the strongpoint' : 'Too close to the command center'
    case 'strongpointTooFarFromWalk':
      // Round five play: "Within 10 cells of the walk" read as a place, not a rule.
      return `Too far from the walk (${r.max} cells)`
    case 'alreadyPlaced':
      return 'Already placed'
    case 'notStarter':
      return 'Not a starter'
    case 'demoPenTaken':
      return 'One demo pen only'
    default:
      return describeRefusal(r)
  }
}
