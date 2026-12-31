import type { Resident } from './exhibits.ts'
import { distantResident } from './distant.ts'
import { ease } from './motion.ts'

// Day illustration only. Half heights in metres, independent of pixel ratio.
// The two last columns are conservative axial/lateral reaches of the posed
// model from its feet. The display must fit even on the outside of a turn.
const sizes: Record<Resident, [near: number, map: number, long: number, wide: number]> = {
  gallimimus: [3.9, 5.9, 2.83, 0.71],
  stegosaurus: [3, 5.3, 4.55, 2.05],
  triceratops: [3, 5.2, 4.68, 1.4],
  diplodocus: [1.46, 2.48, 12.5, 3.1],
  dilophosaurus: [3.65, 5.25, 3.32, 0.76],
  velociraptor: [6, 9.6, 1.69, 0.46],
  tyrannosaurus: [2.35, 4.35, 7.1, 2.05],
  compy: [14, 24, 0.56, 0.14],
}

/**
 * Metres a second a kind's walk goes over the ground at life size: read off its feet (day-pen.test.ts), which stand still on the ground while they
 * bear it. One that is moved over the ground has to take its steps by it, or its feet slide.
 */
export const WALKS_AT: Record<Exclude<Resident, 'compy'>, number> = { gallimimus: 2.2, stegosaurus: 2.2, triceratops: 2.2, diplodocus: 2.2, dilophosaurus: 3.15, velociraptor: 1.96, tyrannosaurus: 1.95 }

type Point = { x: number; z: number }

/** Metres one of a kind takes as the plan draws it: ahead of its middle close in, and to each side from afar. Nearer to its fence than that it is drawn smaller. */
export const animalRoom = (species: Resident): readonly [long: number, wide: number] => { const [near, map, long, wide] = sizes[species]; return [long * near, wide * map] }

/** How large the plan draws a kind at a zoom, times life size, where no fence is near it. */
export const planScale = (species: Resident, halfHeight: number): number => { const [near, map] = sizes[species]; return near + (map - near) * ease((halfHeight - 22) / 58) }

/**
 * The way one is drawn from above that looks this way as it goes: spend the long sections in profile. When the path points down the
 * lens at the crossover, lead with the right shoulder. Smooth through the opposite turn, so a sideways step never flips the whole rig.
 */
export function inProfile(facing: number): number {
  const axis = Math.PI / 4, c = Math.cos(facing - axis)
  return axis + Math.atan2(3.8 * Math.sin(facing - axis) + 1.65 * c ** 3, c)
}

/** Radians a second a kind turns on the spot: its nose and its tail go round no faster than it could walk, so the longest take some four seconds to look the other way, and the small ones none. */
export const turnsAt = (species: Resident): number => Math.min(2.6, 6.4 / sizes[species][2])
/** And with a train upon it. */
export const whirlsAt = (species: Resident): number => 3.5 * turnsAt(species)

/** Apply to the plan's roaming outline before handing it to the entity
 * layer. Keep the walking surface, path and clip. A staged arrival can
 * opt out of the turn. Hand-feeding uses its own reach across the rail. */
export function penDisplay(
  species: Resident,
  pen: Point & { span: number },
  pose: Point & { facing: number },
  halfHeight: number,
  held = false,
  /** How large it was born, of its kind's size (genes.ts drawnScale); the caller scales by it what this gives. */
  born = 1,
) {
  const [near, map, length, width] = sizes[species]
  const desired = planScale(species, halfHeight)
  const facing = held ? pose.facing : inProfile(pose.facing)
  const x = Math.abs(Math.sin(facing))
  const z = Math.abs(Math.cos(facing))
  const room = (d: number) => Math.min(d, pen.span - d) - 0.65
  const fit = (margin: number) => Math.min(
    (room(pose.x - pen.x) + margin) / (length * x + width * z),
    (room(pose.z - pen.z) + margin) / (length * z + width * x),
  )
  // A big one is seen to be big in a pen that is full with a usual one: it may have the margin, and not the fence.
  const scale = Math.min(desired, fit(0), born > 1 ? fit(0.6) / born : Infinity)
  // Use a fixed cadence per species. Changing the zoom must not seek
  // backwards or forwards in a walk. Leave the idle breath at full speed.
  return {
    facing,
    scale: Math.max(1, scale),
    walkRate: 1 / Math.sqrt(near * map),
    variant: halfHeight >= 135 ? distantResident : 0,
  }
}

/** A viewing deck without its awning, where a ride goes low over it (R405). */
export const OPEN_DECK = 9000
/** Local +Z is the pen. Move up to four stopped guests from the walk
 * batch onto this deck in that same batch. Keep their outfits and clips. */
export function deckPlace(
  deck: { at: Point & { y: number }; facing: number; scale: number },
  slot: 0 | 1 | 2 | 3,
) {
  const along = [-1.87, 1.48, -4.06, 3.82][slot]! * deck.scale
  const forward = 1.66 * deck.scale
  const c = Math.cos(deck.facing),
    s = Math.sin(deck.facing)
  return {
    x: deck.at.x + along * c + forward * s,
    y: deck.at.y + 2.69 * deck.scale,
    z: deck.at.z + forward * c - along * s,
    facing: deck.facing,
  }
}
