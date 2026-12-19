import { type Cut, blue, gold, ink, paper, red } from './ink.ts'
import type { Resident } from './exhibits.ts'
import { silhouette } from './plaque.ts'

// A 32-unit circle, top left origin as on the palette. Allow two units
// for the outline. Only the middle-value hide takes dye.
export function gatePortrait(m: Cut, animal: Resident | 'mammoth', x: number, y: number, z: number, radius: number) {
  const s = radius / 16
  let start = 0, end = 0
  function layer(color: string, ...xy: number[]) {
    silhouette(m, xy, x - radius, y + radius, z, s, -s, color)
    z += .006
  }
  function hide(color: string, ...xy: number[]) {
    start = m.vertexCount
    layer(color, ...xy)
    end = m.vertexCount
  }
  function eye(x: number, y: number, rim = paper) {
    layer(rim, x-3,y-1, x-1,y-3, x+2.5,y-2.5, x+3,y+1, x+1,y+3, x-2.8,y+2)
    layer(ink, x-1.4,y-1.9, x+2.1,y-1.9, x+2.1,y+1.8, x-1.4,y+1.8)
  }

  switch (animal) {
    case 'gallimimus':
      // Little beak high above the rump. Two bent legs in full stride.
      layer(ink, 1,10, 10,12, 16,13, 17,5, 20,2, 24,4, 27,8, 22,8, 21,15, 24,17, 27,15,
        25,20, 20,18, 23,22, 20,27, 23,29, 15,29, 19,23, 14,20, 10,25, 5,24, 9,22, 10,19)
      hide('#ff9220', 6,13, 12,14, 18,15, 19,6, 21,4, 24,6, 20,7, 19,17, 16,19, 11,17)
      layer(ink, 20,4, 22,4, 22,6, 20,6)
      break
    case 'velociraptor':
      // Raked quills and a low jaw. Bring the raised sickle up into
      // the open space under the chin, clear of the neck.
      layer(ink, 3,24, 10,14, 2,11, 11,10, 5,5, 19,6, 24,10, 31,13, 29,17, 18,17, 11,28)
      hide('#0875ed', 6,23, 14,13, 9,12, 15,11, 11,7, 19,8, 23,12, 28,14, 27,15, 16,15, 10,25)
      layer(blue, 7,24, 13,13, 17,15)
      layer(ink, 15,13, 29,15, 27,17, 18,16)
      eye(19,11, gold)
      layer(ink, 12,30, 18,21, 22,19, 26,19, 29,22, 27,26, 25,23, 22,23, 19,30)
      layer('#28799b', 15,29, 19,23, 21,22, 18,29)
      break
    case 'dilophosaurus':
      // Two parasol-shaped crests, each a separate red field.
      layer(ink, 5,26, 8,15, 4,9, 6,5, 11,2, 14,3, 16,8, 18,2, 23,3, 26,7, 24,14,
        31,16, 29,22, 20,22, 16,30, 10,29)
      layer(red, 10,13, 6,9, 7,6, 12,4, 15,12)
      layer(red, 17,12, 19,4, 22,5, 24,8, 22,13)
      layer(gold, 18,11, 20,6, 22,10)
      hide('#ff9115', 8,26, 11,15, 20,14, 28,17, 27,20, 18,20, 15,28)
      layer(ink, 20,18, 29,18, 29,20)
      layer(blue, 8,16, 13,19, 5,21)
      layer(blue, 8,20, 11,22, 4,25)
      eye(16,17)
      break
    case 'stegosaurus':
      // High plates and a very small muzzle down at the ground.
      layer(ink, 3,24, 1,15, 3,14, 2,10, 6,5, 10,10, 11,4, 17,1, 21,5, 20,11, 26,7, 28,12,
        24,16, 31,19, 28,24, 21,24, 17,21, 16,28, 8,28)
      layer(red, 5,14, 4,10, 6,7, 10,12)
      layer(red, 12,11, 13,5, 17,3, 19,6, 18,13)
      layer(red, 20,13, 25,10, 25,13, 23,15)
      hide('#a75e9f', 4,16, 12,12, 19,14, 28,21, 23,21, 15,18, 14,26, 9,26, 6,23)
      layer(ink, 8,14, 12,12, 11,19)
      layer(ink, 14,13, 17,14, 15,19)
      eye(23,20)
      break
    case 'triceratops':
      // Scalloped shield behind the brow horn and short nasal horn.
      layer(ink, 6,27, 3,21, 1,13, 5,6, 10,3, 15,6, 15,10, 25,3, 21,14, 24,16,
        31,12, 29,22, 25,27, 18,26, 13,30)
      hide('#18b2ae', 8,25, 5,20, 3,13, 7,7, 10,6, 14,8, 14,14, 20,16, 27,22, 18,23, 13,28)
      layer('#126372', 6,14, 10,7, 14,13, 10,23)
      layer(gold, 7,14, 10,10, 12,14, 10,19)
      layer(paper, 12,14, 23,6, 18,15)
      layer(paper, 23,18, 29,15, 27,20)
      layer(ink, 22,22, 29,21, 25,26, 22,25)
      eye(17,20)
      break
    case 'diplodocus':
      // Four-square stance, broad back low down, whip tail to the left.
      layer(ink, 1,22, 8,16, 13,15, 17,16, 19,6, 22,3, 28,6, 28,10, 24,10, 23,21, 24,27,
        18,28, 17,23, 13,23, 12,29, 7,27, 7,21)
      hide('#279ac9', 6,20, 11,17, 19,18, 21,7, 23,5, 26,8, 22,8, 21,21, 22,25,
        20,25, 19,21, 11,21, 10,26, 9,25, 9,20)
      layer(ink, 22,6, 24,6, 24,8, 22,8)
      break
    case 'tyrannosaurus':
      // Heavy snout, dark bars and a wide bite.
      layer(ink, 3,24, 4,10, 9,5, 16,3, 20,6, 26,6, 31,12, 30,22, 24,27, 16,26, 13,30)
      hide('#f27526', 5,23, 6,11, 11,7, 15,6, 19,9, 25,8, 29,13, 28,16, 15,15, 11,27)
      layer(ink, 7,10, 11,6, 13,17)
      layer(ink, 5,13, 5,19, 10,22)
      layer(ink, 25,11, 28,12, 26,14)
      layer(paper, 13,25, 17,21, 28,21, 24,25)
      layer(paper, 14,15, 29,16, 27,19, 25,17, 22,20, 20,17, 17,20)
      eye(16,11, gold)
      break
    case 'compy':
      // Red poll, pointed pink face and a hatchling's big eye.
      layer(ink, 5,26, 10,19, 5,14, 5,8, 12,4, 17,4, 23,10, 31,12, 27,18, 17,20, 14,29)
      hide('#f02a64', 8,26, 13,17, 7,12, 8,9, 15,6, 22,12, 28,13, 26,16, 16,17, 12,27)
      layer(red, 5,10, 9,3, 15,2, 17,5)
      layer(gold, 8,14, 7,10, 12,9)
      layer(ink, 10,10, 13,6, 19,7, 21,12, 17,17, 11,15)
      layer(ink, 19,14, 30,14, 28,16)
      layer(paper, 15,20, 23,18, 15,26)
      eye(16,11)
      break
    case 'mammoth':
      // Shaggy dome, long trunk and an upturned ivory tusk.
      layer(ink, 3,24, 1,15, 4,9, 9,7, 13,2, 19,2, 24,8, 24,20, 27,24, 25,28,
        20,26, 17,18, 15,28, 9,28)
      hide('#ba653a', 5,22, 4,15, 7,10, 12,10, 14,5, 18,4, 22,10, 22,21, 24,25, 20,22,
        18,15, 13,17, 12,25, 9,25)
      layer(ink, 6,13, 11,8, 14,16, 10,21)
      layer(ink, 12,17, 20,18, 26,15, 29,8, 31,16, 28,21, 21,23, 15,22)
      layer(paper, 14,18, 20,20, 27,16, 29,12, 28,18, 25,20, 20,21)
      eye(17,12)
  }
  return [start, end] as const
}
