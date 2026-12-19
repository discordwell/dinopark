/**
 * Round fifteen (05 section 2): the shelter's door in the top right corner of the screen, with K sockets for the
 * night's jobs. A job pulled fills the next socket with its place's shape, lit like the world door's lamps when one
 * comes on; an empty socket glows the dead lamp's red. No name and no number. Drawn in the night print's pixels
 * (SOCKETS), so it reads at 320 x 180.
 */
import type { JobsView, PlaceShape } from '../../contract/view.ts'
import { SOCKETS, SOCKET_FLY, SOCKET_PAIR } from '../../core/data/look.ts'
import { PLACE_HEIGHT, PLACE_WIDTH, placeSvg } from '../../assets/firstperson/places.ts'

export interface DoorPicture {
  readonly svg: string
  readonly width: number
  readonly height: number
  /** Look round seventeen (stranger K's first change): a socket has just filled; the door is shown large (SOCKETS.bigScale). */
  readonly big?: true
  /**
   * Look round twenty-two (R152: "a job done is seen to fill a socket"): the job's shape on its way from the middle of the
   * frame to its socket, `k` of the way (0 to 1, eased), the socket's middle at (`x`, `y`) in the door's own pixels.
   */
  readonly flying?: { readonly shape: PlaceShape; readonly k: number; readonly x: number; readonly y: number }
}

/** The siren's beacon on the door: not yet sounded, lit (rays out), or sounding and between two flashes. */
export type Beacon = 'unsounded' | 'lit' | 'between'

/**
 * The door with `sockets` sockets, the first filled with `filled` in order; `fresh`: the socket just filled, outlined;
 * `beacon`: the siren's lamp on its top (SOCKETS.beacon). Look round seventeen (05 rule 7, K of M): after the K sockets,
 * `spare` slots for the jobs the door does not need, drawn hollow and grey (SOCKETS.spare), so the door says how many
 * of the night's jobs open it. `pulse`: an empty socket lit and ringed while its job pulses on the map (SOCKET_PAIR).
 */
export function doorPicture(sockets: number, filled: readonly PlaceShape[], fresh: number | null = null, beacon: Beacon = 'unsounded', spare = 0, pulse: number | null = null): DoorPicture {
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
  // Look round twenty-one (stranger P: "the H" never learned in two nights): no letter over the sockets; the band under
  // the beacon is the door's lintel.
  for (let i = 0; i < slots; i++) {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, slots - row * cols)
    const x = frame + (i % cols) * (s + gap) + ((cols - inRow) * (s + gap)) / 2
    const y = top + frame + header + row * (s + gap)
    const shape = filled[i]
    if (i >= sockets) {
      parts.push(rect(x + 2, y + 2, s - 4, s - 4, SOCKETS.spare), rect(x + 3, y + 3, s - 6, s - 6, SOCKETS.door))
    } else if (shape === undefined) {
      parts.push(rect(x, y, s, s, SOCKETS.emptyGlow), rect(x + 1, y + 1, s - 2, s - 2, i === pulse ? SOCKETS.emptyGlow : SOCKETS.empty))
      // Look round twenty-two (SOCKET_PAIR): the socket paired with a job on the raised map, ringed as a socket just filled is.
      if (i === pulse) parts.push(`<rect x="${x - 1.5}" y="${y - 1.5}" width="${s + 3}" height="${s + 3}" fill="none" stroke="${SOCKETS.fresh}" stroke-width="1"/>`)
    } else {
      parts.push(rect(x, y, s, s, SOCKETS.lit), placeSvg(shape, x + (s - PLACE_WIDTH) / 2, y + (s - PLACE_HEIGHT) / 2, 1, SOCKETS.shape))
      if (i === fresh) parts.push(`<rect x="${x - 1.5}" y="${y - 1.5}" width="${s + 3}" height="${s + 3}" fill="none" stroke="${SOCKETS.fresh}" stroke-width="1"/>`)
    }
  }
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}

/** The middle of socket `i` of a door of `sockets` sockets and `spare` spare slots, in the door's own pixels (doorPicture's layout). */
export function socketMiddle(sockets: number, i: number, spare = 0): { x: number; y: number } {
  const { socket: s, gap, columns, frame, header } = SOCKETS
  const slots = sockets + spare
  const cols = Math.min(columns, Math.max(1, slots))
  const row = Math.floor(i / cols)
  const inRow = Math.min(cols, slots - row * cols)
  const top = SOCKETS.beaconTall + 5
  return { x: frame + (i % cols) * (s + gap) + ((cols - inRow) * (s + gap)) / 2 + s / 2, y: top + frame + header + row * (s + gap) + s / 2 }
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
export function createSockets(freshSeconds: number): { frame(jobs: JobsView | undefined, frameSeconds: number, kept?: boolean, pulse?: number | null): DoorPicture | null } {
  let count: number | null = null
  let fresh: number | null = null
  let since = Infinity
  // Seconds since the last socket filled (the siren), Infinity while it has not or when the door was first seen so.
  let sounded: number | null = null
  return {
    frame(jobs, frameSeconds, kept = false, pulse = null) {
      since += frameSeconds
      if (kept) {
        since = 0
        fresh = null
      }
      if (sounded !== null) sounded += frameSeconds
      if (!jobs || jobs.sockets <= 0) return null
      const filled = jobs.jobs.filter((j) => j.done).slice(0, jobs.sockets).map((j) => j.shape)
      // Look round twenty-one (stranger P: the panel "appears only after the first job" and its boxes were never learned):
      // the door stands in the corner from the door of the night, its K sockets empty, so the first pull is seen to fill
      // one of them (large, with the job's shape) rather than to bring up a panel nobody has seen.
      // The first frame (a page opened mid-night) marks nothing as just filled.
      if (count !== null && filled.length > count) {
        since = 0
        fresh = filled.length - 1
      }
      const first = count === null
      count = filled.length
      const full = filled.length >= jobs.sockets
      if (!full) sounded = null
      // Look round twenty-two: it sounds as the last shape lands in its socket (SOCKET_FLY).
      else if (sounded === null) sounded = first ? Infinity : -SOCKET_FLY.seconds
      // Look round twenty (stranger O: "the two grey squares under the H card" never changed and nothing said what they
      // were): the corner's door shows only the sockets it needs; the spare slots stay on the world's door (art's).
      // Look round twenty-two: a socket just filled stays empty while its shape flies to it (SOCKET_FLY), then lands.
      if (fresh !== null && since < SOCKET_FLY.seconds) {
        const t = since / SOCKET_FLY.seconds
        const door = doorPicture(jobs.sockets, filled.slice(0, fresh), null, beaconAt(sounded), 0, pulse)
        return { ...door, big: true, flying: { shape: filled[fresh]!, k: t * t * (3 - 2 * t), ...socketMiddle(jobs.sockets, fresh) } }
      }
      const door = doorPicture(jobs.sockets, filled, since < freshSeconds ? fresh : null, beaconAt(sounded), 0, pulse)
      return since < freshSeconds ? { ...door, big: true } : door
    },
  }
}

/** The beacon `sounded` seconds after the siren (null: not yet): flashing for SOCKETS.sirenSeconds, then lit. */
export function beaconAt(sounded: number | null): Beacon {
  if (sounded === null || sounded < 0) return 'unsounded'
  if (sounded >= SOCKETS.sirenSeconds) return 'lit'
  return Math.floor(sounded / SOCKETS.blinkSeconds) % 2 === 0 ? 'lit' : 'between'
}

/** One beat of the pairing: the door's socket `socket` (0-based) and the map's job `board` (1-based), `k` of the way through. */
export interface PairBeat {
  readonly socket: number
  readonly board: number
  readonly k: number
}

/**
 * Look round twenty-two (R152, SOCKET_PAIR): the first time the map is up with every socket empty, its K jobs and the
 * door's K sockets are shown to be the same things, one pair after another, once. `raised`: seconds the map has been
 * up this time (null while it is down). Lowered part way through, it plays again the next time.
 */
export function createPairing(): (raised: number | null, jobs: JobsView | undefined) => PairBeat | null {
  let done = false
  return (raised, jobs) => {
    if (done || raised === null || !jobs || jobs.sockets <= 0) return null
    if (jobs.jobs.some((j) => j.done)) {
      done = true
      return null
    }
    const beat = (raised - SOCKET_PAIR.from) / SOCKET_PAIR.step
    if (beat >= jobs.sockets) {
      done = true
      return null
    }
    if (beat < 0) return null
    return { socket: Math.floor(beat), board: Math.floor(beat) + 1, k: beat - Math.floor(beat) }
  }
}
