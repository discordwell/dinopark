import { PI, tile, type Cut, type V } from './ink.ts'
import { fill } from './terrain.ts'

// The red channel is distance down the beach. One field across the whole
// reach lets both the waterline and the highlights move without extra layers.
const bed = '#ff0000'
const reach = 10.08
const shelf = 4.6
const turns = [3, 6, 12, 9]
type Section = (inset: number) => V[]

/** Which of the four quadrants of a square of water are water to their very corner: where four such squares meet. `wet` tells of a square so far east and south of it. */
export const fullQuadrants = (wet: (east: number, south: number) => boolean): number =>
  ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).reduce((full, [x, z], i) => full | (wet(x, 0) && wet(0, z) && wet(x, z) ? 1 << i : 0), 0)
/** Of a square of water, which of its neighbours are water too: north 1, east 2, south 4, west 8. */
export const joins = (wet: (east: number, south: number) => boolean): number =>
  ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).reduce((mask, [x, z], i) => mask | (wet(x, z) ? 1 << i : 0), 0)

/** One square of 24 m of a river, a pool or a lake, drawn about its middle: `variant` is its neighbours, 16 times which of eight banks it has, and 128 times its full quadrants. */
export function waterSquare(m: Cut, variant: number): void {
  const mask = variant & 15
  const phase = ((variant >>> 4) & 7) * 1.67
  // Quadrants where four squares of water meet, from the north-east round.
  const full = variant >>> 7
  const beach = (section: Section) => {
    const sand = section(0),
      lip = section(1.1),
      pool = section(shelf)
    for (let j = 1; j < sand.length; j++) {
      m.surface = tile.bank
      m.wash('#000000', '#3d0000', sand[j - 1]!, sand[j]!, lip[j]!, lip[j - 1]!)
      m.surface = tile.water
      m.wash('#3d0000', bed, lip[j - 1]!, lip[j]!, pool[j]!, pool[j - 1]!)
    }
    return pool
  }
  // Sweep a whole bend around the inside corner. Both ends meet a
  // straight bank on its tangent. Keep the centre vertex on each seam.
  const turn = full ? -1 : turns.indexOf(mask)
  if (turn >= 0) {
    m.at([0, 0, 0], (-turn * PI) / 2, () => {
      const curve = (side: number, d: number) =>
        Array.from({ length: 14 }, (_, i): V => {
          const t = (i * PI) / 26
          const r =
            12 +
            side * (reach - d) +
            Math.sin(2 * t) ** 2 * (side < 0 ? 1.01 : 0.67 * Math.sin(3 * t + phase + turn))
          return [12 - r * Math.cos(t), 0, r * Math.sin(t) - 12]
        })
      const middle = curve(0, 0)
      for (const side of [-1, 1]) {
        const e = beach((d) => curve(side, d))
        for (let j = 1; j < e.length; j++) m.quad(bed, e[j - 1]!, e[j]!, middle[j]!, middle[j - 1]!)
      }
    })
  } else {
    // Each quadrant runs from north to east. Taper the mouth of a
    // spring into a half ellipse. Leave small sandy spurs at forks.
    const radius = (i: number) => reach - 0.51 + 1.72 * Math.sin(phase + (i % 4) * 1.57 + 1)
    for (let i = 0; i < 4; i++) {
      const n = mask & (1 << i),
        e = mask & (1 << ((i + 1) % 4))
      m.at([0, 0, 0], (-i * PI) / 2, () => {
        if (full & (1 << i)) {
          m.surface = tile.water
          return fill(m, [[6, 0, -12], [12, 0, -12], [12, 0, -6]], bed)
        }
        const pool = beach((d) =>
          Array.from({ length: 7 }, (_, j): V => {
            const u = j / 6,
              t = (u * PI) / 2
            if (n && e) {
              const r = 12 - reach + d
              return [12 - r * Math.cos(t), 0, r * Math.sin(t) - 12]
            }
            if (n || e) {
              const a = n ? 1 - u : u
              const b =
                reach -
                d +
                (radius(n ? i + 1 : i) - reach) * (1 - a * a * (3 - 2 * a)) +
                0.24 * Math.sin(PI * a) ** 2 * Math.cos(phase + i)
              return n ? [b, 0, -12 * a] : [12 * a, 0, -b]
            }
            return [(radius(i + 1) - d) * Math.sin(t), 0, -(radius(i) - d) * Math.cos(t)]
          }),
        )
        fill(m, pool, bed)
      })
    }
  }
}
