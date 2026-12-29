/**
 * Why something cannot be done: one table for the whole game (2026-12-28; there had been seventeen, with a thousand words in them). What is wrong, and then what to do, if anything helps.
 * What stands in the way is red on the ground and is not named; `inTheWay` and `under` name it for a button that is pressed far from it.
 */
import { LINE } from '../data/gondola.ts'
import type { Refusal } from '../frontback/actions.ts'
import { xOf, yOf } from '../frontback/park.ts'
import { squareOfCell } from '../squares/zones.ts'
import { KEY } from './keyNames.ts'

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

export const NO_WHY = {
  cash: (needs: string, has: string): string => `Costs ${needs}, you have ${has}.`,
  // The ground.
  land: 'Not your land.',
  landYet: 'Not your land yet.',
  /** Of another zone of his, by its name. `there`: every zone's tray has what is in his hand, so that there it can be built. */
  part: (zone: string, there: boolean): string => `Part of ${zone.replace(/^The /, 'the ')}${there ? '. Move the map there to build.' : ', another zone of yours.'}`,
  ground: 'Needs flat, dry ground.',
  wood: 'Trees are in the way.',
  taken: 'Something is in the way.',
  inTheWay: (thing: string): string => `${capital(thing)} is in the way.`,
  pens: 'Leave 1 free square between pens.',
  near: (thing: string): string => `Too close to ${thing}.`,
  nowhere: 'It fits nowhere on your land.',
  // Its sides.
  get front() { return `No room for guests at its front: turn it (${KEY.turn}).` },
  get back() { return `No room for keepers at its back: turn it (${KEY.turn}).` },
  get door() { return `No room at its door: turn it (${KEY.turn}).` },
  sides: 'Needs a free square in front and behind.',
  doorway: 'Needs a free square at its door.',
  path: 'No path can reach it.',
  staffPath: 'No staff path can reach it.',
  // Rides.
  over: 'Nothing can cross here.',
  low: 'Too low here: go higher.',
  under: (ride: string): string => `${ride} passes too low here.`,
  long: (squares: number): string => `Too long: ${squares} squares at most.`,
  turn: 'Turn too sharp: add a pylon.',
  steep: 'Too steep.',
  support: 'No room for a support.',
  finish: 'Cannot finish the track from here. Right click: undo.',
  apart: `Stations must be at least ${LINE.least} squares apart.`,
  // What is there already, what is missing, and when.
  done: 'Already done.',
  gone: 'It is gone.',
  full: 'Full: remove one first.',
  late: 'Too late for this month.',
  closed: 'The zoo is closed by then.',
  rideClosed: 'That ride is not open.',
  nobody: 'Add an animal first.',
  parade: 'No path is long enough for a parade.',
  name: 'Enter a name.',
} as const

/** As a label on the ground or behind a colon: without its full stop, and there with a small letter. */
export const bare = (no: string): string => no.replace(/\.$/, '')
export const after = (no: string): string => { const t = bare(no); return t.charAt(0).toLowerCase() + t.slice(1) }

/** Where the ground is not this zone's: whose it is, if it is his; null for any other refusal, and where nobody has it. */
export function partNo(park: { readonly about?: { readonly others?: readonly (string | null)[] } | undefined }, r: Pick<Refusal, 'code'> & { readonly cell?: number }, there = false): string | null {
  const zone = r.code === 'parcel-closed' && r.cell !== undefined && r.cell >= 0 ? park.about?.others?.[squareOfCell(xOf(r.cell), yOf(r.cell))] : null
  return zone ? NO_WHY.part(zone, there) : null
}

/** Beside what is in hand, for a refusal that needs nothing but its code; `turned`: every way round was tried. Null where noWords.ts has more to say. */
export function handNo(code: Refusal['code'], turned = false): string | null {
  switch (code) {
    case 'off-site': return NO_WHY.land
    case 'parcel-closed': return NO_WHY.landYet
    case 'ground': return NO_WHY.ground
    case 'wood': return NO_WHY.wood
    case 'occupied': return NO_WHY.taken
    case 'touches-pen': return NO_WHY.pens
    case 'front-blocked': return turned ? NO_WHY.sides : NO_WHY.front
    case 'back-blocked': return turned ? NO_WHY.sides : NO_WHY.back
    case 'door-blocked': return turned ? NO_WHY.doorway : NO_WHY.door
    case 'no-path': return NO_WHY.path
    case 'no-lane': return NO_WHY.staffPath
    case 'tall': return NO_WHY.over
    case 'low': case 'house': return NO_WHY.low
    case 'turn': return NO_WHY.turn
    case 'steep': return NO_WHY.steep
    case 'post': return NO_WHY.support
    case 'half-line': return NO_WHY.apart
    default: return null
  }
}
