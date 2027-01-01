/** How the inside of a pen lies: where its dry hollows, its trees, its stone and its rack are, by who lives there and one of three cuts for each. The day draws it (looks/brochure/assets/ground.exhibit.ts); the rules ask only what lies where (frontback/staffWay.ts). */
import type { SpeciesId } from '../../contract/park.ts'

type Kept = SpeciesId | 'compy'
/**
 * Middle, radii, bend and slope, in hundredths of the pen's side; all of it stays north of halfway. They are dry: drawn with water in them, as they were till 2027-01-01, they were taken for the Pool of the garden, which is
 * what a party asks for and what brings guests. Water in a pen is a pool that somebody has set there.
 */
export type Hollow = readonly [number, number, number, number, number, number]
export type Point = readonly [number, number]
export type HabitatPlan = { readonly hollows: readonly Hollow[]; readonly stands: readonly Point[]; readonly stone: Point; readonly food: Point }
// prettier-ignore
export function habitatPlan(species: Kept, layout: number): HabitatPlan {
  const a = layout === 0,
    b = layout === 1
  switch (species) {
    case 'gallimimus':
      return {
        hollows: [],
        stands: a
          ? [[20, 23], [69, 16]]
          : b
            ? [[30, 24], [46, 17]]
            : [[75, 29], [58, 21]],
        stone: a ? [56, 36] : b ? [78, 23] : [26, 31],
        food: a ? [82, 44] : b ? [18, 40] : [45, 38],
      }
    case 'stegosaurus':
      return {
        hollows: a
          ? [[26, 27, 17, 16, -2, 4]]
          : b
            ? [[58, 30, 25, 13, 4, -3]]
            : [[32, 28, 20, 10, -4, 4], [64, 36, 9, 6, 1, 0]],
        stands: a
          ? [[56, 19], [69, 25], [82, 20]]
          : b
            ? [[20, 22], [30, 32], [78, 15]]
            : [[48, 16], [75, 24], [85, 31]],
        stone: a ? [48, 41] : b ? [36, 15] : [19, 41],
        food: a ? [77, 42] : b ? [18, 45] : [80, 44],
      }
    case 'triceratops':
      return {
        hollows: a ? [[74, 22, 13, 10, 0, -3]] : b ? [] : [[25, 21, 12, 9, 1, 2]],
        stands: a
          ? [[21, 22], [44, 18]]
          : b
            ? [[34, 33], [76, 23]]
            : [[48, 20], [62, 16]],
        stone: a ? [53, 36] : b ? [16, 20] : [79, 29],
        food: a ? [17, 38] : b ? [64, 44] : [43, 42],
      }
    case 'diplodocus':
      return {
        hollows: a
          ? [[44, 27, 35, 11, 8, 3], [81, 15, 10, 8, -1, 1]]
          : b
            ? [[52, 25, 40, 17, 3, -1]]
            : [[27, 31, 18, 11, -5, 1], [69, 22, 24, 10, 2, 4]],
        stands: a
          ? [[22, 14], [54, 15], [79, 36]]
          : b
            ? [[14, 18], [39, 26], [76, 12]]
            : [[25, 15], [59, 40], [84, 39]],
        stone: a ? [64, 42] : b ? [46, 26] : [41, 20],
        food: a ? [28, 43] : b ? [20, 43] : [78, 45],
      }
    case 'dilophosaurus':
      return {
        hollows: a
          ? [[30, 20, 22, 11, 2, 3], [69, 33, 23, 11, -4, -1]]
          : b
            ? [[47, 25, 37, 10, 8, -3]]
            : [[23, 27, 11, 15, 2, 1], [48, 22, 12, 8, 1, -3], [69, 35, 12, 8, -1, 2]],
        stands: a
          ? [[24, 39], [54, 16], [82, 18]]
          : b
            ? [[16, 17], [40, 39], [82, 28]]
            : [[38, 36], [66, 15], [85, 21]],
        stone: a ? [41, 34] : b ? [62, 17] : [14, 16],
        food: a ? [70, 16] : b ? [20, 44] : [52, 43],
      }
    case 'velociraptor':
      return {
        hollows: a
          ? [[73, 25, 18, 15, 4, -3]]
          : b
            ? []
            : [[30, 24, 21, 7, 5, -2], [59, 35, 9, 6, 1, 0]],
        stands: a
          ? [[57, 17], [80, 39]]
          : b
            ? [[28, 23], [45, 31], [53, 17]]
            : [[28, 33], [71, 16]],
        stone: a ? [28, 26] : b ? [77, 24] : [51, 18],
        food: a ? [48, 42] : b ? [22, 42] : [82, 36],
      }
    case 'tyrannosaurus':
      return {
        hollows: a ? [[26, 29, 15, 9, -2, 5]] : b ? [[48, 22, 34, 8, 4, 4]] : [[74, 32, 17, 12, -3, -1]],
        stands: a
          ? [[18, 16], [77, 24]]
          : b
            ? [[16, 31], [81, 16], [62, 40]]
            : [[34, 14], [46, 32]],
        stone: a ? [58, 27] : b ? [34, 34] : [20, 28],
        food: a ? [28, 45] : b ? [76, 44] : [61, 42],
      }
    case 'compy':
      return {
        hollows: a
          ? [[18, 36, 9, 6, 0, -1], [36, 25, 9, 8, 1, 0], [53, 17, 6, 6, 0, 0]]
          : b
            ? [[56, 28, 10, 11, 1, 0], [73, 19, 6, 5, 1, 0]]
            : [[50, 29, 12, 9, 1, 0]],
        stands: a
          ? [[18, 17], [65, 26], [79, 32]]
          : b
            ? [[30, 19], [38, 34], [82, 36]]
            : [[16, 30], [33, 16], [76, 22]],
        stone: a ? [82, 16] : b ? [18, 29] : [67, 36],
        food: a ? [54, 41] : b ? [66, 43] : [29, 41],
      }
  }
}

/** Which way round a pen's plan is laid, by its number (at most 251); the plan itself is the number's remainder by three. */
export const mirroredIn = (id: number): -1 | 1 => (Math.floor(id / 3) % 2 === 0 ? -1 : 1)
/** What stands nearest the north-west corner of every pen, a rack for some and a tree or a log for others: hundredths from its west and its north fence, however the plan is laid. `unit`: metres to a hundredth of its side. */
export const landmarkAt = (unit: number): Point => [Math.min(27, 19 / unit), 10]
