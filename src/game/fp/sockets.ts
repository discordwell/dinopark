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
  /** Look round seventeen (stranger K's first change): a socket has just filled; the door is shown large (SOCKETS.bigScale). */
  readonly big?: true
}

/** The siren's beacon on the door: not yet sounded, lit (rays out), or sounding and between two flashes. */
export type Beacon = 'unsounded' | 'lit' | 'between'

/**
 * The door with `sockets` sockets, the first filled with `filled` in order; `fresh`: the socket just filled, outlined;
 * `beacon`: the siren's lamp on its top (SOCKETS.beacon). Look round seventeen (05 rule 7, K of M): after the K sockets,
 * `spare` slots for the jobs the door does not need, drawn hollow and grey (SOCKETS.spare), so the door says how many
 * of the night's jobs open it.
 */
export function doorPicture(sockets: number, filled: readonly PlaceShape[], fresh: number | null = null, beacon: Beacon = 'unsounded', spare = 0): DoorPicture {
  const { socket: s, gap, columns, frame, header } = SOCKETS
  const slots = sockets + spare
  const cols = Math.min(columns, Math.max(1, slots))
  const rows = Math.ceil(slots / cols)
  const width = 2 * frame + cols * s + (cols - 1) * gap
  // The beacon's band over the door: its dome, and the rows above for its rays.
  const top = SOCKETS.beaconTall + 5
  const height = top + 2 * frame + header + rows * s + (rows - 1) * gap
  const rect = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
  const parts = [rect(0, top, width, height - top, SOCKETS.edge), rect(1, top + 1, width - 2, height - top - 2, SOCKETS.door)]
  const bw = SOCKETS.beacon
  const bx = Math.round((width - bw) / 2)
  parts.push(rect(bx - 1, top - 1, bw + 2, 1, SOCKETS.edge), rect(bx, top - 1 - SOCKETS.beaconTall, bw, SOCKETS.beaconTall, beacon === 'lit' ? SOCKETS.siren : SOCKETS.beaconDark))
  if (beacon === 'lit') {
    const y = top - 1 - SOCKETS.beaconTall
    // Rays out from its sides and over its top, and a white-hot middle.
    parts.push(
      rect(bx - 5, y + 1, 4, 1, SOCKETS.sirenRay), rect(bx + bw + 1, y + 1, 4, 1, SOCKETS.sirenRay),
      rect(bx - 2, y - 2, 1, 1, SOCKETS.sirenRay), rect(bx - 3, y - 3, 1, 1, SOCKETS.sirenRay),
      rect(bx + bw + 1, y - 2, 1, 1, SOCKETS.sirenRay), rect(bx + bw + 2, y - 3, 1, 1, SOCKETS.sirenRay),
      rect(bx + (bw - 1) / 2, y - 4, 1, 3, SOCKETS.sirenRay), rect(bx + 2, y + 1, bw - 4, 1, SOCKETS.sirenHot),
    )
  }
  // The H the strongpoint's door wears, in the header.
  const hx = Math.round(width / 2) - 3
  const hy = top + frame + 1
  parts.push(rect(hx, hy, 1, header - 3, SOCKETS.h), rect(hx + 5, hy, 1, header - 3, SOCKETS.h), rect(hx, hy + Math.floor((header - 3) / 2), 6, 1, SOCKETS.h))
  for (let i = 0; i < slots; i++) {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, slots - row * cols)
    const x = frame + (i % cols) * (s + gap) + ((cols - inRow) * (s + gap)) / 2
    const y = top + frame + header + row * (s + gap)
    const shape = filled[i]
    if (i >= sockets) {
      parts.push(rect(x + 2, y + 2, s - 4, s - 4, SOCKETS.spare), rect(x + 3, y + 3, s - 6, s - 6, SOCKETS.door))
    } else if (shape === undefined) {
      parts.push(rect(x, y, s, s, SOCKETS.emptyGlow), rect(x + 1, y + 1, s - 2, s - 2, SOCKETS.empty))
    } else {
      parts.push(rect(x, y, s, s, SOCKETS.lit), placeSvg(shape, x + (s - PLACE_WIDTH) / 2, y + (s - PLACE_HEIGHT) / 2, 1, SOCKETS.shape))
      if (i === fresh) parts.push(`<rect x="${x - 1.5}" y="${y - 1.5}" width="${s + 3}" height="${s + 3}" fill="none" stroke="${SOCKETS.fresh}" stroke-width="1"/>`)
    }
  }
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}

/**
 * The door as the night stands, its sockets filled in the order the jobs were pulled (the view's JobsView keeps the
 * rules' `pulls` order; a job no longer pulled, as when the night begins again, leaves its socket), the one just filled
 * marked and the whole door shown large (`big`) for `freshSeconds`.
 */
/**
 * `kept` (look round twenty, stranger O: "NOBODY LEFT. THE NIGHT BEGINS AGAIN" read as the work lost, though the pulls are
 * kept): the night has just begun again, so the door shows large for `freshSeconds` with the sockets it keeps filled.
 */
export function createSockets(freshSeconds: number): { frame(jobs: JobsView | undefined, frameSeconds: number, kept?: boolean): DoorPicture | null } {
  let count: number | null = null
  let fresh: number | null = null
  let since = Infinity
  // Seconds since the last socket filled (the siren), Infinity while it has not or when the door was first seen so.
  let sounded: number | null = null
  return {
    frame(jobs, frameSeconds, kept = false) {
      since += frameSeconds
      if (kept) {
        since = 0
        fresh = null
      }
      if (sounded !== null) sounded += frameSeconds
      if (!jobs || jobs.sockets <= 0) return null
      const filled = jobs.jobs.filter((j) => j.done).slice(0, jobs.sockets).map((j) => j.shape)
      // Round nineteen (stranger M: "Nothing says what the H panel is until a square lights"): the door is first met as
      // the first job fills its socket, large, so the pull is what it is seen to count.
      if (filled.length === 0) {
        count = 0
        return null
      }
      // The first frame (a page opened mid-night) marks nothing as just filled.
      if (count !== null && filled.length > count) {
        since = 0
        fresh = filled.length - 1
      }
      const first = count === null
      count = filled.length
      const full = filled.length >= jobs.sockets
      if (!full) sounded = null
      else if (sounded === null) sounded = first ? Infinity : 0
      // Look round twenty (stranger O: "the two grey squares under the H card" never changed and nothing said what they
      // were): the corner's door shows only the sockets it needs; the spare slots stay on the world's door (art's).
      const door = doorPicture(jobs.sockets, filled, since < freshSeconds ? fresh : null, beaconAt(sounded))
      return since < freshSeconds ? { ...door, big: true } : door
    },
  }
}

/** The beacon `sounded` seconds after the siren (null: not yet): flashing for SOCKETS.sirenSeconds, then lit. */
export function beaconAt(sounded: number | null): Beacon {
  if (sounded === null) return 'unsounded'
  if (sounded >= SOCKETS.sirenSeconds) return 'lit'
  return Math.floor(sounded / SOCKETS.blinkSeconds) % 2 === 0 ? 'lit' : 'between'
}
