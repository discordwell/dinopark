/**
 * Round fifteen (05 section 2): the way out in the top right corner of the screen, with K lamps for the night's jobs. A
 * job pulled lights the next lamp. No name and no number. Drawn in the night print's pixels, so it reads at 320 x 180.
 * Look round twenty-two (R152, art/wayout afd4d3ca): the picture is the kit's way-out sign, `wayOutPicture` (the
 * helicopter and K bolt lamps, red until done, amber once; its edge lit when all are), the same picture as over the
 * shelter and on the held map.
 */
import type { JobsView } from '../../contract/view.ts'
import { SHELTER_SOCKETS, SOCKETS, SOCKET_FLY, SOCKET_PAIR } from '../../core/data/look.ts'
import { wayOutPicture } from '../../assets/looks/brochure/wayout.ts'

export interface DoorPicture {
  readonly svg: string
  readonly width: number
  readonly height: number
  /** Look round seventeen (stranger K's first change): a lamp has just lit; the sign is shown large (SOCKETS.bigScale). */
  readonly big?: true
  /**
   * Look round twenty-two (R152: "a job done is seen to fill a socket"): the job's lamp on its way from the middle of the
   * frame to its place on the sign, `k` of the way (0 to 1, eased), that place's middle at (`x`, `y`) in the sign's pixels.
   */
  readonly flying?: { readonly k: number; readonly x: number; readonly y: number }
}

const LAMP = SOCKETS.lamp

/** The middle of lamp `i` on the sign, in the sign's own pixels. */
export function lampMiddle(i: number): { x: number; y: number } {
  return { x: LAMP.x + i * LAMP.step + LAMP.size / 2, y: LAMP.y + LAMP.size / 2 }
}

/** One lamp alone, lit or not, as an svg 12 print pixels a side: the kit's sign cropped to its first lamp. */
export function lampSvg(on: boolean): { svg: string; width: number; height: number } {
  const { svg } = wayOutPicture(1, on ? 1 : 0)
  return { svg: svg.replace(/viewBox="[^"]*"/, `viewBox="${LAMP.x} ${LAMP.y} ${LAMP.size} ${LAMP.size}"`), width: LAMP.size, height: LAMP.size }
}

/**
 * The sign with `sockets` lamps, the first `filled` lit; `fresh`: the lamp just lit, picked out (the kit's); `pulse`: an
 * unlit lamp ringed in SOCKETS.fresh while its job pulses on the map (SOCKET_PAIR).
 */
export function doorPicture(sockets: number, filled: number, fresh: number | null = null, pulse: number | null = null): DoorPicture {
  const k = Math.min(SHELTER_SOCKETS.most, Math.max(1, sockets))
  const pic = wayOutPicture(k, Math.min(filled, k), fresh)
  if (pulse === null || pulse >= k) return pic
  const at = lampMiddle(pulse)
  const [x, y, side] = [at.x - LAMP.size / 2 - SOCKETS.ring, at.y - LAMP.size / 2 - SOCKETS.ring, LAMP.size + 2 * SOCKETS.ring]
  const ring = `<rect x="${x}" y="${y}" width="${side}" height="${side}" fill="none" stroke="${SOCKETS.fresh}" stroke-width="1"/>`
  return { ...pic, svg: pic.svg.replace(/<\/svg>$/, `${ring}</svg>`) }
}

/**
 * The sign as the night stands, its lamps lit in the order the jobs were pulled (the view's JobsView keeps the rules'
 * `pulls` order; a job no longer pulled, as when the night begins again, puts its lamp out), the one just lit marked and
 * the whole sign shown large (`big`) for `freshSeconds`. `kept` (look round twenty, stranger O): the night has just
 * begun again, so the sign shows large for `freshSeconds` with the lamps it keeps lit. Look round twenty-two
 * (SOCKET_FLY): a lamp just lit flies from the frame's middle and lights its place as it lands.
 */
export function createSockets(freshSeconds: number): { frame(jobs: JobsView | undefined, frameSeconds: number, kept?: boolean, pulse?: number | null): DoorPicture | null } {
  let count: number | null = null
  let fresh: number | null = null
  let since = Infinity
  return {
    frame(jobs, frameSeconds, kept = false, pulse = null) {
      since += frameSeconds
      if (kept) {
        since = 0
        fresh = null
      }
      if (!jobs || jobs.sockets <= 0) return null
      const filled = Math.min(jobs.sockets, jobs.jobs.filter((j) => j.done).length)
      // Look round twenty-one (stranger P): the sign stands in the corner from the door of the night, its lamps unlit.
      // The first frame (a page opened mid-night) marks nothing as just lit.
      if (count !== null && filled > count) {
        since = 0
        fresh = filled - 1
      }
      count = filled
      if (fresh !== null && since < SOCKET_FLY.seconds) {
        const t = since / SOCKET_FLY.seconds
        return { ...doorPicture(jobs.sockets, fresh, null, pulse), big: true, flying: { k: t * t * (3 - 2 * t), ...lampMiddle(fresh) } }
      }
      const door = doorPicture(jobs.sockets, filled, since < freshSeconds ? fresh : null, pulse)
      return since < freshSeconds ? { ...door, big: true } : door
    },
  }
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
