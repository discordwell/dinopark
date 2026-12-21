// Look round thirty-two (R194, ruling A: the name the paper prints by a ring "stands on a sign at the place, lit, readable
// from where the map's circle would put you when you think you have arrived"): a place's name board on two posts, the
// name in the lintel's metal letters (lettering) lit from within on a dark board, on both faces, since the airfield's
// sign is met from the shelter's side too. The name is the variant (placeVariant); a variant that names nothing draws
// nothing. Night only. The posts stand PLACE_SIGNS.postsApart apart, where the rules' colliders are.
//
// Map night round three (the coordinating session's rulings I and J, R202 and R203): a second board crosses the first at
// its middle on the same posts (PLACE_SIGNS.boardFaces), so the name faces four ways (WayView.signs[].faces) and from
// between two faces its two halves meet at the corner and read as one word; each word is split at the board's middle so
// the crossing board stands in the gap, and the boards' ends are dark, so its edge seen head on is no stroke. A sensor's
// sign (`overBox`) rises from its job's box with its board in the mast's empty slot, over the box, the lens and the forks;
// dark (`dark`, before the lockdown's moment) it carries no letters, so no word names it before the character has.
import { PLACE_SIGNS } from '../../../../core/data/mapNight.ts'
import { invisiblePivot } from '../definition.ts'
import { placeSign } from '../../../../core/view/placeName.ts'
import { Cut, define, gold, ink, instance, lettering, PI, tile } from '../kit.ts'

/**
 * The board, metres: its middle `y` over the ground (its foot above a walker's head), `wide` by `tall`, `deep` thick, a
 * gold rim `rim` along its top and bottom; the letters `cap` metres to their cap (lettering's cap is 0.8 of its cell),
 * `step` metres a letter at most, every stroke `stroke` thick, standing `proud` off the board's face (at 2 mm the far
 * strokes sank into it: AIRFIELC from 20 m, look-shots r1/099), in `glow`, the two halves of a word `gap` apart either side
 * of the crossing board. [mine] Sized for PLACE_SIGNS.readMetres in the night's 180-row print, where a row is 0.16 m: a
 * letter eight rows tall, a stroke more than one, a letter's opening and the gap between letters about one (look-shots
 * r1: at a cap of 1.04 m and the cast strokes, they fell between rows at 20 m). `overBoxY`: a sensor's board's middle, in
 * the gap its job's mast leaves between its lens (to 4.05 m) and its upper mast (from 6.37 m) once the badge is off
 * (marker.relay's semaphore, BEACON_PLAIN). `cap_`: how long the dark cap at each end of a board is.
 */
const BOARD = { y: 3.25, overBoxY: 5.21, wide: 7.9, tall: 2, deep: 0.16, rim: 0.1, cap: 1.3, cap_: 0.1, step: 0.92, stroke: 0.22, proud: 0.05, gap: 0.3, glow: '#fff1c6' } as const

export default define('prop.sign.place', (press, variant) => {
  const sign = placeSign(variant)
  if (!press.night || sign === null) return invisiblePivot(press)
  const { name } = sign
  const m = new Cut(press)
  const y = sign.overBox ? BOARD.overBoxY : BOARD.y
  const top = y + BOARD.tall / 2 + BOARD.rim
  const turns = PLACE_SIGNS.boardFaces === 4 ? [0, PI / 2] : [0]
  for (const s of [-1, 1]) m.post(ink, (s * PLACE_SIGNS.postsApart) / 2, top / 2, 0, PLACE_SIGNS.postRadius, top)
  for (const turn of turns)
    m.at([0, 0, 0], turn, () => {
      m.box(ink, 0, y, 0, BOARD.wide, BOARD.tall, BOARD.deep + 0.02)
      // The rim stops short of the board's ends, and each end is capped in the board's ink past its letters, so a crossing
      // board's end seen head on is dark: no lit stroke seen edge on (look-shots base/114: a stop in AIRF.IELD).
      for (const s of [-1, 1]) {
        m.box(gold, 0, y + s * (BOARD.tall + BOARD.rim) / 2, 0, BOARD.wide - 2 * BOARD.rim, BOARD.rim, BOARD.deep)
        m.box(ink, s * (BOARD.wide / 2 - BOARD.cap_ / 2), y, 0, BOARD.cap_, BOARD.tall + 2 * BOARD.rim, BOARD.deep + 2 * (BOARD.proud + 0.04))
      }
    })
  // The letters on each face, lit from within as the checkpoint's GUARD is, and held through the fog as the town's gate's
  // signal glass is (tile.interlock: unlit by the night, nearly clear of the fog until its last metres), so from the
  // reading distance they stand bright on a board the fog has taken (look-shots r1/087: lifted as the racks' counter
  // signs are, tile.counterSign, they were grey at 30 m).
  if (!sign.dark) {
    const halves = turns.length > 1 ? [name.slice(0, Math.floor(name.length / 2)), name.slice(Math.floor(name.length / 2))] : [name]
    const gap = turns.length > 1 ? BOARD.gap : 0
    const step = Math.min(BOARD.step, (BOARD.wide * 0.94 - gap) / name.length)
    m.surface = tile.interlock
    for (const turn of turns)
      for (const face of [0, PI])
        m.at([0, 0, 0], turn + face, () => {
          if (halves.length === 1) return lettering(m, name, 0, y, BOARD.deep / 2 + BOARD.proud, step * name.length, BOARD.cap / 0.8, BOARD.glow, BOARD.stroke)
          const [left, right] = halves as [string, string]
          if (left.length > 0) lettering(m, left, -(gap + step * left.length) / 2, y, BOARD.deep / 2 + BOARD.proud, step * left.length, BOARD.cap / 0.8, BOARD.glow, BOARD.stroke)
          lettering(m, right, (gap + step * right.length) / 2, y, BOARD.deep / 2 + BOARD.proud, step * right.length, BOARD.cap / 0.8, BOARD.glow, BOARD.stroke)
        })
    m.surface = tile.enamel
  }
  m.shadowShape((c) => {
    for (const s of [-1, 1]) c.box(ink, (s * PLACE_SIGNS.postsApart) / 2, top / 2, 0, 2 * PLACE_SIGNS.postRadius, top, 2 * PLACE_SIGNS.postRadius)
    c.box(ink, 0, y, 0, BOARD.wide, BOARD.tall, BOARD.deep)
    if (turns.length > 1) c.box(ink, 0, y, 0, BOARD.deep, BOARD.tall, BOARD.wide)
  })
  return instance(m.finish())
})
