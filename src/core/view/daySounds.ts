/**
 * What the days of building sound like, frame to frame: things placed, moved, mended and gone, stars won and lost, and the hand itself. Apart from the
 * night's picker (sounds.ts), so that the zoo's page loads nothing of the night (app/plainAddress.test.ts).
 */
import type { SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { DAY_VOICES } from '../data/sound.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { reading } from '../frontback/hand.ts'
import { sideOf, xOf, yOf, type FbBuilding, type FbPark, type FbPen } from '../frontback/park.ts'

export const cue = (sound: SoundName, at: Vec3 | null = null, volume = 1): SoundCue => ({ sound, at, volume })

/** Where a thing on the builder's site stands, in metres: the middle of its square from its top-left cell. */
const squareMiddle = (corner: number, side: number): Vec3 => ({ x: (xOf(corner) + side / 2) * CELL_WORLD_METRES, y: 0, z: (yOf(corner) + side / 2) * CELL_WORLD_METRES })
export const penMiddle = (p: FbPen): Vec3 => squareMiddle(p.corner, sideOf(p))
const buildingMiddle = (b: FbBuilding): Vec3 => squareMiddle(b.corner, BUILDING_SIDE)

const BUILT: Readonly<Record<FbBuilding['kind'], SoundName | null>> = { yard: 'build.yard', station: 'build.station', control: 'build.control', shelter: 'build.shelter', visitorCenter: null, lab: null }

/** Cells laid in a network (the guests' paths or the keepers' lanes). */
const laid = (parents: Int16Array): number => parents.reduce((n, p) => (p !== -2 ? n + 1 : n), 0)

/** What one or more clicks built, moved or certified, park against park: each answered by its kind, where it stands. */
export function builtSounds(before: FbPark, after: FbPark): SoundCue[] {
  const cues: SoundCue[] = []
  const pens = new Map(before.pens.map((p) => [p.id, p]))
  for (const p of after.pens) {
    const was = pens.get(p.id)
    if (!was) cues.push(cue('build.pen', penMiddle(p)))
    else if (was.corner !== p.corner || was.turn !== p.turn) cues.push(cue('build.move', penMiddle(p)))
    else if (was.fence !== p.fence) cues.push(cue('ui.place', penMiddle(p)))
    // Sound nine (R148; the builder, 09:40Z): its platform made a themed tower, or the tower's second tier, its bells by the tier.
    if (was && p.tower && was.tower !== p.tower) cues.push({ ...cue('build.tower', penMiddle(p)), count: p.tower })
  }
  const buildings = new Map(before.buildings.map((b) => [b.id, b]))
  for (const b of after.buildings) {
    const was = buildings.get(b.id)
    const kind = BUILT[b.kind]
    if (!was) {
      if (kind) cues.push(cue(kind, buildingMiddle(b)))
    } else if (was.corner !== b.corner || was.turn !== b.turn) cues.push(cue('build.move', buildingMiddle(b)))
    else if (!was.armoury && b.armoury) cues.push(cue('build.armoury', buildingMiddle(b)))
  }
  // R136 (round six): a pen that leaves `broken` is mended, paid for now or in its turn at a day's end.
  cues.push(...mendedSounds(before, after))
  const plots = new Set(before.plots.map((p) => p.id))
  for (const p of after.plots) if (!plots.has(p.id)) cues.push(cue('build.stake', squareMiddle(p.corner, p.side)))
  // Sound nine (R148; the builder, 09:40Z): a plot of land bought.
  if (after.bought > before.bought) cues.push(cue('park.plot'))
  // A sale: money in.
  const sold = before.pens.filter((p) => !after.pens.some((q) => q.id === p.id)).length + before.buildings.filter((b) => !after.buildings.some((c) => c.id === b.id)).length
  if (sold > 0) cues.push(cue('ui.cash', null, 0.6))
  // The path and the lane it laid, raked in: more cells, more grains.
  const cells = laid(after.pathParent) + laid(after.laneParent) - laid(before.pathParent) - laid(before.laneParent)
  if (cells > 0 && cues.length > 0) cues.push({ ...cue('build.path', cues[0]!.at), count: 1 + cells / DAY_VOICES.path.cells })
  return cues
}

/** R136 (round six): the pens mended between `before` and `after`, where each stands, one after another a beat apart (the first few). */
function mendedSounds(before: FbPark, after: FbPark): SoundCue[] {
  const still = new Set(after.broken)
  return before.broken
    .filter((id) => !still.has(id))
    .flatMap((id) => after.pens.filter((p) => p.id === id))
    .slice(0, DAY_VOICES.mendMost)
    .map((p, i) => ({ ...cue('build.mend', penMiddle(p)), ...(i > 0 ? { after: i * DAY_VOICES.mendGapSeconds } : {}) }))
}

/** Stars won or lost by the pens that already stood, as one bright cue and one falling one. */
export function starSounds(before: FbPark, after: FbPark): SoundCue[] {
  const was = new Map(reading(before).pens.map((r) => [r.pen.id, r.stars]))
  let up = 0
  let down = 0
  let upAt: Vec3 | null = null
  let downAt: Vec3 | null = null
  for (const r of reading(after).pens) {
    const stars = was.get(r.pen.id)
    if (stars === undefined) continue
    if (r.stars > stars) [up, upAt] = [up + r.stars - stars, upAt ?? penMiddle(r.pen)]
    if (r.stars < stars) [down, downAt] = [down + stars - r.stars, downAt ?? penMiddle(r.pen)]
  }
  return [...(up ? [{ ...cue('park.star', upAt), count: Math.min(3, up) }] : []), ...(down ? [{ ...cue('park.starLost', downAt), count: Math.min(3, down) }] : [])]
}

/** What the screen shows of the hand and the advisor, frame to frame (the page's UI state, not the flow's). */
export interface FbHand {
  /** What is in hand, as a key (a part's id, `moving:<id>`, `stake`), or null. */
  readonly held: string | null
  readonly turn: string
  /** The cell under the pointer while something is held, and whether the hand would take it there. */
  readonly hover: number | null
  readonly ok: boolean | null
  /** A pen or building's card open. */
  readonly inspecting: number | null
  /** The advisor's line. */
  readonly line: string
  /** R137 (round six): one of the lost's cards open, from their sign on the map. */
  readonly lost?: boolean
}

/**
 * Round five: the hand and the advisor between frames: a card picked, the hand turned, the hand crossing
 * from ground it would take to ground it would not (and back), a card opened, the advisor saying something
 * new. `acted`: a click was taken this frame (its own sound says it; the hand emptied by it is not a put-down,
 * and the advisor's next line after it is read, not bloop-announced: round six's morning tape had the bloop
 * 0.45 s after every act, a tic; it stays for the lines that come by themselves, a day's end, a card).
 */
export function fbHandSounds(before: FbHand, after: FbHand, acted: boolean): SoundCue[] {
  const cues: SoundCue[] = []
  if (after.held !== null && after.held !== before.held) cues.push(cue('ui.pick'))
  else if (after.held === null && before.held !== null && !acted) cues.push(cue('ui.click', null, 0.5))
  if (after.held !== null && after.held === before.held && after.turn !== before.turn) cues.push(cue('ui.turn'))
  if (after.held !== null && after.held === before.held && after.hover !== null && before.hover !== null && after.ok !== null && before.ok !== null && after.ok !== before.ok) cues.push(cue(after.ok ? 'hand.ok' : 'hand.no'))
  if (after.inspecting !== null && after.inspecting !== before.inspecting) cues.push(cue('ui.click'))
  if (after.lost && !before.lost) cues.push(cue('ui.lost'))
  if (after.line !== before.line && after.line !== '' && !acted) cues.push(cue('advisor.say'))
  return cues
}
