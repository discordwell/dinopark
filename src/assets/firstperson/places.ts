/**
 * Round fifteen (05 section 2): the place-shapes a job is inked with on the map and lit with in the shelter door's
 * socket: the animal's outline at a pen (facing left), a station's sign (its shield), the lab's flask, a yard's gate,
 * and the lever for a relay at none of them. Stand-ins drawn in pixels until the art lane's shapes arrive
 * (asks/art.md, 2026-12-18): each eleven wide and nine tall, `#` inked.
 */
import type { PlaceShape } from '../../contract/view.ts'

export const PLACE_WIDTH = 11
export const PLACE_HEIGHT = 9

const SHAPES: Readonly<Record<PlaceShape, readonly string[]>> = {
  velociraptor: [
    '...........',
    '###........',
    '#####......',
    '..######..#',
    '...#######.',
    '...#####...',
    '....#..#...',
    '....#..#...',
    '...##.##...',
  ],
  dilophosaurus: [
    '.#.#.......',
    '.###.......',
    '####.......',
    '..####.....',
    '...########',
    '...######..',
    '....#..#...',
    '....#..#...',
    '...##.##...',
  ],
  tyrannosaurus: [
    '.####......',
    '######.....',
    '##.###.....',
    '..#####....',
    '...########',
    '...######..',
    '....#..#...',
    '....#..#...',
    '...##.##...',
  ],
  gallimimus: [
    '##.........',
    '.#.........',
    '.#.........',
    '.##........',
    '..#####....',
    '...#######.',
    '....#..#...',
    '....#..#...',
    '...##.##...',
  ],
  compy: [
    '...........',
    '...........',
    '...........',
    '##.........',
    '###........',
    '..#####....',
    '...####.###',
    '....#.#....',
    '...##.##...',
  ],
  diplodocus: [
    '##.........',
    '.#.........',
    '.#.........',
    '.#...###...',
    '.##########',
    '..########.',
    '..########.',
    '..##...##..',
    '..##...##..',
  ],
  triceratops: [
    '#..........',
    '.#.##......',
    '.#####.....',
    '##########.',
    '###########',
    '.#########.',
    '..#######..',
    '..##...##..',
    '..##...##..',
  ],
  stegosaurus: [
    '...#.#.#...',
    '..#######..',
    '..#######..',
    '.#########.',
    '##########.',
    '.##########',
    '..#######..',
    '..##...##..',
    '..##...##..',
  ],
  station: [
    '.#########.',
    '.#########.',
    '.####.####.',
    '.###...###.',
    '.####.####.',
    '..#######..',
    '...#####...',
    '....###....',
    '.....#.....',
  ],
  lab: [
    '....###....',
    '.....#.....',
    '.....#.....',
    '....###....',
    '...#####...',
    '..#######..',
    '.#########.',
    '.#########.',
    '..#######..',
  ],
  yard: [
    '#.........#',
    '###########',
    '#.#.#.#.#.#',
    '#.#.#.#.#.#',
    '#.#.#.#.#.#',
    '###########',
    '#.#.#.#.#.#',
    '#.........#',
    '#.........#',
  ],
  lever: [
    '.......##..',
    '......##...',
    '.....##....',
    '....##.....',
    '.#########.',
    '.#.......#.',
    '.#.#####.#.',
    '.#.......#.',
    '.#########.',
  ],
}

/** The shape's inked runs, one a row's stretch of pixels: x, y and width in the shape's pixels. */
export function placeRuns(shape: PlaceShape): { x: number; y: number; w: number }[] {
  const runs: { x: number; y: number; w: number }[] = []
  SHAPES[shape].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#') continue
      let w = 1
      while (row[x + w] === '#') w++
      runs.push({ x, y, w })
      x += w
    }
  })
  return runs
}

/** The shape as SVG rects at `x, y`, one shape pixel `px` across, in `fill`. */
export function placeSvg(shape: PlaceShape, x: number, y: number, px: number, fill: string): string {
  return placeRuns(shape).map((r) => `<rect x="${x + r.x * px}" y="${y + r.y * px}" width="${r.w * px}" height="${px}" fill="${fill}"/>`).join('')
}
