/**
 * The families at what he set for children (R439, core/running/playground.ts), as the plan draws them: the child on the seat of a swing that goes higher the longer it is on it, two at the ends
 * of a see-saw that goes while both are there, one on the wooden beast and others in the sand; those who wait stand before it; whoever came with them sits on a bench near by, the coats beside
 * him, or stands by the child. And what goes under them. Metres of the ground; no page in it.
 */
import { FACING, PLAY_SHAPE } from '../../assets/looks/brochure/garden/index.ts'
import { guestScale } from '../../assets/looks/brochure/index.ts'
import type { FolkPlace } from '../../assets/looks/brochure/folk/seam.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import type { FbPiece } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { benchBy, playStage, walkTo } from '../../core/running/playground.ts'
import type { Party, Run } from '../../core/running/state.ts'
import { PLAY_SOUND } from '../../core/data/playSound.ts'
import { isPlay } from '../../core/data/scenery.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { afar } from '../builder/gardenLayer.ts'
import { swayKey, type PlayNow, type Sway } from '../builder/playParts.ts'

/** How large a child is beside the others; and how high whoever is drawn has his hip over his feet, metres at life size (the art's person.guest). */
export const CHILD = 0.68
const HIP = 0.7
/** How high whoever has a place to sit on sits, metres at his own size: as those of the ten do (staff.ts `sit`). */
const SEAT = 0.5
/** A swing: seconds to and fro, radians it goes at first and at its highest, and the ticks in which it comes to rest at the end. */
const SWING = { beat: 2.1,first: 0.14, most: 0.86, rests: 9 } as const
const SEESAW = { beat: 2.1, begins: 5 } as const
/** Children run ahead of whoever comes with them. */
const RUNS = 1.35

/** Where somebody is and how he is there. `on`: he is held by what he sits on, and goes with it. */
export interface Placed { readonly x: number; readonly y: number; readonly z: number; readonly facing: number | null; readonly tilt?: number; readonly clip?: NonNullable<GuestView['clip']>; readonly clipTime?: number; readonly on?: true }

/** Which child of the piece has each place just now, by the tick it got on and is off; and the ones who are only on their way or wait are not among them. */
interface On { readonly from: number; readonly to: number }
const onIt = (run: Run, piece: FbPiece, now: number): readonly (On | null)[] => {
  const out: (On | null)[] = [null, null, null]
  for (const p of run.parties) if (p.doing === 'rest' && p.play && p.seat === piece.id && now >= p.play.from && now < p.play.to) for (const k of p.play.places) out[k] = p.play
  return out
}
/** How far a swing's seat goes to each side: farther the longer somebody is on it, and to rest at the end. */
const wide = (on: On, now: number): number => (SWING.first + (SWING.most - SWING.first) * Math.min(1, (now - on.from) / (on.to - on.from - SWING.rests))) * Math.min(1, (now - on.from) / 4, (on.to - now) / SWING.rests)
const phase = (seconds: number, place: number): number => (2 * Math.PI * seconds) / SWING.beat + place * 2.2

/** What moves of a piece while somebody is on it; null: nobody is. */
export function swayOf(piece: FbPiece, on: readonly (On | null)[], now: number, seconds: number): Sway | null {
  if (piece.kind === 'swing') return on[0] || on[1] ? [0, 1].map((k) => (on[k] ? wide(on[k], now) * Math.sin(phase(seconds, k)) : 0)) : null
  if (piece.kind !== 'seesaw' || (!on[0] && !on[1])) return null
  const { tilt } = PLAY_SHAPE.seesaw
  // One alone sits at the low end, and waits.
  if (!on[0] || !on[1]) return [on[0] ? tilt : -tilt]
  const goes = Math.min(1, Math.max(0, now - Math.max(on[0].from, on[1].from)) / SEESAW.begins)
  return [tilt * ((1 - goes) * (on[0].from < on[1].from ? 1 : -1) + goes * Math.sin((2 * Math.PI * seconds) / SEESAW.beat))]
}

/** What is heard of them, from close by and very low: a rope as a seat comes to one side, and now and then a laugh. */
export interface PlayHeard { readonly sound: 'play.rope' | 'play.laugh'; readonly x: number; readonly z: number; readonly volume: number }
/** Seconds between two ropes, however fast the clock runs. */
const ROPE_APART = 0.7
/** Tells what is heard this frame: `seen`: a place is on the page; `wall`: seconds of the page's own since the last. */
export function createPlayHeard(): (run: Run, now: number, seconds: number, half: number, seen: (x: number, z: number) => boolean, wall: number) => readonly PlayHeard[] {
  let sides = new Map<number, number>(), rope = 0, laugh: number = PLAY_SOUND.heard.every[0], laughs = 0
  return (run, now, seconds, half, seen, wall) => {
    const H = PLAY_SOUND.heard, near = Math.min(1, (H.from - half) / (H.from - H.whole)), was = sides, out: PlayHeard[] = []
    sides = new Map()
    rope -= wall
    if (near <= 0 || !run.parties.some((p) => p.play)) return out
    const there = (run.park.decor ?? []).flatMap((piece) => { if (!isPlay(piece.kind)) return []; const on = onIt(run, piece, now), at = middleOf(piece); return on.some(Boolean) && seen(at.x, at.z) ? [{ piece, on, at }] : [] })
    if (!there.length) return out
    for (const { piece, on, at } of there) {
      if (piece.kind !== 'swing') continue
      const side = Math.floor(phase(seconds, on[0] ? 0 : 1) / Math.PI + 0.5)
      sides.set(piece.id, side)
      if (rope <= 0 && was.has(piece.id) && was.get(piece.id) !== side) { rope = ROPE_APART; out.push({ sound: 'play.rope', ...at, volume: near * H.rope }) }
    }
    laugh -= wall
    if (laugh <= 0) {
      laugh = H.every[0] + ((laughs++ * 5) % 8) * ((H.every[1] - H.every[0]) / 7)
      out.push({ sound: 'play.laugh', ...there[laughs % there.length]!.at, volume: near * H.laugh })
    }
    return out
  }
}

export interface Children {
  /** `now`: the run's tick with the part of the next; `seconds`: of the zoo's life, on and on; `half`: of the view, metres. */
  frame(run: Run, now: number, seconds: number, half: number): PlayNow
  /** Where the child on place `k` of its party is, or grown one `k`. */
  child(p: Party, k: number): Placed | null
  grown(p: Party, k: number): Placed | null
  /** Whoever sits on a bench, so many metres to the side of its middle: his hip on its boards, however large he is drawn. */
  seated(bench: FbPiece, across: number): Placed
  /** Whoever has a place on something built for one of the ten (folk/seam.ts). */
  placed(piece: FbPiece, place: FolkPlace): Placed
}

export function createChildren(): Children {
  let at: { readonly run: Run; readonly now: number; readonly seconds: number; readonly half: number; readonly sways: ReadonlyMap<number, Sway> } | null = null
  const pieceOf = (p: Party): FbPiece | undefined => { const d = at?.run.park.decor?.find((q) => q.id === p.seat); return d && isPlay(d.kind) ? d : undefined }
  /** A place of the piece's own frame on the ground, as large as it is drawn. */
  const over = (piece: FbPiece, x: number, y: number, z: number): { x: number; y: number; z: number } => {
    const m = middleOf(piece), f = FACING[piece.turn], by = afar(at!.half), c = Math.cos(f), s = Math.sin(f)
    return { x: m.x + (x * c + z * s) * by, y: y * by, z: m.z + (z * c - x * s) * by }
  }
  const seated = (bench: FbPiece, across: number): Placed => {
    const seat = over(bench, across, 0.72, 0.1)
    return { ...seat, y: seat.y - HIP * guestScale(at!.half), facing: FACING[bench.turn], clip: 'sit' }
  }
  /** On the way over the grass between the walk and `to`. */
  const between = (p: Party, piece: FbPiece, to: Placed, runs: number): Placed => {
    const { is, far } = playStage(p.play!, walkTo(p.at, piece), at!.now)
    if (is === 'plays' || is === 'waits') return to
    const from = cellCentre(p.at), k = Math.min(1, far * runs)
    return { x: from.x + (to.x - from.x) * k, y: 0, z: from.z + (to.z - from.z) * k, facing: null }
  }
  const placed = (piece: FbPiece, { x, y, z, facing, clip }: FolkPlace): Placed => {
    const to = over(piece, x, y, z), sits = clip === 'sit'
    return { ...to, y: sits ? to.y + (SEAT - HIP) * guestScale(at!.half) : to.y, facing: FACING[piece.turn] + facing, clip: sits ? 'sit' : clip === 'peer' || clip === 'phone' ? 'idle' : clip === 'fly' ? 'wave' : 'idle' }
  }
  return {
    seated,
    placed,
    frame(run, now, seconds, half) {
      const sways = new Map<number, Sway>(), byPlace = new Map<string, Sway>(), coats: EntityView[] = [], hung = new Set<number>()
      at = { run, now, seconds, half, sways }
      if (!run.parties.some((p) => p.play)) return { sways: byPlace, coats }
      for (const piece of run.park.decor ?? []) {
        if (!isPlay(piece.kind)) continue
        const sway = swayOf(piece, onIt(run, piece, now), now, seconds)
        if (sway) { sways.set(piece.id, sway); byPlace.set(swayKey(middleOf(piece)), sway) }
      }
      for (const p of run.parties) {
        const piece = p.doing === 'rest' && p.play && now >= p.play.from && now < p.play.to ? pieceOf(p) : undefined, bench = piece && benchBy(run.park, piece)
        if (!bench || hung.has(bench.id)) continue
        hung.add(bench.id)
        // Over the bench's back, between the two families.
        const lies = over(bench, 0, 1.46, -0.6)
        coats.push({ key: `coats:${bench.id}`, asset: 'garden.coats', at: lies, facing: FACING[bench.turn], variant: 0, clip: null, clipTime: 0, scale: afar(half), length: null, tint: 'none' })
      }
      return { sways: byPlace, coats }
    },
    child(p, k) {
      const piece = pieceOf(p), place = p.play?.places[k]
      if (!at || !piece || !p.play || place === undefined) return null
      const f = FACING[piece.turn], size = guestScale(at.half) * CHILD, hip = HIP * size, { is } = playStage(p.play, walkTo(p.at, piece), at.now)
      if (is !== 'plays') {
        // Those who wait for their turn stand before it, one beside the other, and look on.
        const stands = over(piece, (place - 1) * 1.5 + (p.id % 2) * 0.7, 0, 3.3)
        return between(p, piece, { ...stands, facing: f + Math.PI, clip: p.id % 3 === 0 ? 'wave' : 'idle' }, RUNS)
      }
      const sway = at.sways.get(piece.id)
      if (piece.kind === 'swing') {
        const { bar, rope, seats } = PLAY_SHAPE.swing, a = sway?.[place] ?? 0, seat = over(piece, seats[place]!, bar - rope * Math.cos(a), rope * Math.sin(a))
        // Seated he hangs on under the bar as his ropes do: his feet are farther along them than the seat.
        const down = hip * Math.sin(a) - 0.06
        return { x: seat.x + Math.sin(f) * down, y: seat.y + 0.05 - hip * Math.cos(a), z: seat.z + Math.cos(f) * down, facing: f, tilt: a, clip: 'hold', clipTime: 0.5 + 0.5 * Math.cos(phase(at.seconds, place)), on: true }
      }
      if (piece.kind === 'seesaw') {
        const { axle, sits, above } = PLAY_SHAPE.seesaw, a = sway?.[0] ?? 0, side = place === 0 ? -1 : 1
        const seat = over(piece, side * sits * Math.cos(a) - above * Math.sin(a), axle + side * sits * Math.sin(a) + above * Math.cos(a), 0)
        return { ...seat, y: seat.y + 0.05 - hip, facing: f - (side * Math.PI) / 2, clip: 'sit', on: true }
      }
      const sit = PLAY_SHAPE.sandpit.sits[place % PLAY_SHAPE.sandpit.sits.length]!, seat = over(piece, sit.x, sit.y, sit.z)
      // On the beast's back his legs hang down on either side of it.
      return { ...seat, y: seat.y + 0.04 - hip, facing: f + sit.facing, clip: place > 0 ? 'sit' : Math.floor(at.seconds / 2.6 + p.id) % 3 ? 'idle' : 'wave', on: true }
    },
    grown(p, k) {
      const piece = pieceOf(p)
      if (!at || !piece || !p.play) return null
      const bench = benchBy(at.run.park, piece), { run } = at
      // Two families have room on a bench, one at either end; whoever comes after them stands by his child.
      const before = bench ? run.parties.filter((q) => q.play && q.doing === 'rest' && q.id < p.id && benchBy(run.park, run.park.decor!.find((d) => d.id === q.seat) ?? piece)?.id === bench.id).length : 2
      if (bench && before < 2 && k < 2) return between(p, piece, seated(bench, (before === 0 ? -0.86 : 0.86) + (k - 0.5) * 0.74), 1)
      // With no bench he stands behind the swing, where one gives it a push, or beside whatever else it is.
      const f = FACING[piece.turn], place = p.play.places[0]!
      return between(p, piece, piece.kind === 'swing' && k === 0
        ? { ...over(piece, PLAY_SHAPE.swing.seats[place]!, 0, -3.2), facing: f }
        : { ...over(piece, k === 0 ? -2.9 : 2.9, 0, 3), facing: f + Math.PI - (k === 0 ? 0.7 : -0.7) }, 1)
    },
  }
}
