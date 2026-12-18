/**
 * Round fifteen (05 section 2): the shelter's door in the top right corner of the screen, with K sockets for the
 * night's jobs. A job pulled fills the next socket with its place's shape, lit like the world door's lamps when one
 * comes on; an empty socket glows the dead lamp's red. No name and no number. Drawn in the night print's pixels
 * (SOCKETS), so it reads at 320 x 180.
 */
import type { JobsView, PlaceShape } from '../../contract/view.ts'
import { SOCKETS } from '../../core/data/look.ts'
import { PLACE_HEIGHT, PLACE_WIDTH, placeSvg } from '../../assets/firstperson/places.ts'

export interface DoorPicture {
  readonly svg: string
  readonly width: number
  readonly height: number
}

/** The door with `sockets` sockets, the first filled with `filled` in order; `fresh`: the socket just filled, outlined. */
export function doorPicture(sockets: number, filled: readonly PlaceShape[], fresh: number | null = null): DoorPicture {
  const { socket: s, gap, columns, frame, header } = SOCKETS
  const cols = Math.min(columns, Math.max(1, sockets))
  const rows = Math.ceil(sockets / cols)
  const width = 2 * frame + cols * s + (cols - 1) * gap
  const height = 2 * frame + header + rows * s + (rows - 1) * gap
  const rect = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
  const parts = [rect(0, 0, width, height, SOCKETS.edge), rect(1, 1, width - 2, height - 2, SOCKETS.door)]
  // The H the strongpoint's door wears, in the header.
  const hx = Math.round(width / 2) - 3
  const hy = frame + 1
  parts.push(rect(hx, hy, 1, header - 3, SOCKETS.h), rect(hx + 5, hy, 1, header - 3, SOCKETS.h), rect(hx, hy + Math.floor((header - 3) / 2), 6, 1, SOCKETS.h))
  for (let i = 0; i < sockets; i++) {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, sockets - row * cols)
    const x = frame + (i % cols) * (s + gap) + ((cols - inRow) * (s + gap)) / 2
    const y = frame + header + row * (s + gap)
    const shape = filled[i]
    if (shape === undefined) {
      parts.push(rect(x, y, s, s, SOCKETS.emptyGlow), rect(x + 1, y + 1, s - 2, s - 2, SOCKETS.empty))
    } else {
      parts.push(rect(x, y, s, s, SOCKETS.lit), placeSvg(shape, x + (s - PLACE_WIDTH) / 2, y + (s - PLACE_HEIGHT) / 2, 1, SOCKETS.shape))
      if (i === fresh) parts.push(`<rect x="${x - 1.5}" y="${y - 1.5}" width="${s + 3}" height="${s + 3}" fill="none" stroke="#ff1506" stroke-width="1"/>`)
    }
  }
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}

/**
 * The door as the night stands, its sockets filled in the order the jobs were pulled (kept from the frames; a job no
 * longer pulled, as when the night begins again, leaves its socket), the one just filled marked for `freshSeconds`.
 */
export function createSockets(freshSeconds: number): { frame(jobs: JobsView | undefined, frameSeconds: number): DoorPicture | null } {
  let order: number[] = []
  let fresh: number | null = null
  let since = Infinity
  // The first frame (a page opened mid-night) marks nothing as just filled.
  let first = true
  return {
    frame(jobs, frameSeconds) {
      since += frameSeconds
      if (!jobs || jobs.sockets <= 0) return null
      const kept = order.filter((i) => jobs.jobs[i]?.done === true)
      const added = jobs.jobs.flatMap((j, i) => (j.done && !kept.includes(i) ? [i] : []))
      if (added.length > 0 && !first) {
        since = 0
        fresh = Math.min(jobs.sockets - 1, kept.length + added.length - 1)
      }
      first = false
      order = [...kept, ...added]
      const filled = order.slice(0, jobs.sockets).map((i) => jobs.jobs[i]!.shape)
      return doorPicture(jobs.sockets, filled, since < freshSeconds ? fresh : null)
    },
  }
}
