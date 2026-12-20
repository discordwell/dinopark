// Look round thirty-two (R194, ruling A: the name the paper prints by a ring "stands on a sign at the place, lit, readable
// from where the map's circle would put you when you think you have arrived"): a place's name board on two posts, the
// name in the lintel's metal letters (lettering) lit from within on a dark board, on both faces, since the airfield's
// sign is met from the shelter's side too. The name is the variant (placeVariant); a variant that names nothing draws
// nothing. Night only. The posts stand PLACE_SIGNS.postsApart apart, where the rules' colliders are.
import { PLACE_SIGNS } from '../../../../core/data/mapNight.ts'
import { invisiblePivot } from '../definition.ts'
import { placeName } from '../../../../core/view/placeName.ts'
import { Cut, define, gold, ink, instance, lettering, PI, tile } from '../kit.ts'

/**
 * The board, metres: its middle `y` over the ground (its foot above a walker's head), `wide` by `tall`, `deep` thick, a
 * gold rim `rim` round it; the letters `cap` metres to their cap (lettering's cap is 0.8 of its cell), `step` metres a
 * letter at most, every stroke `stroke` thick, standing `proud` off the board's face (at 2 mm the far strokes sank into
 * it: AIRFIELC from 20 m, look-shots r1/099), in `glow`. [mine] Sized for PLACE_SIGNS.readMetres in the night's
 * 180-row print, where a row is 0.16 m: a letter eight rows tall, a stroke more than one, a letter's opening and the
 * gap between letters about one (look-shots r1: at a cap of 1.04 m and the cast strokes, they fell between rows at 20 m).
 */
const BOARD = { y: 3.25, wide: 7.9, tall: 2, deep: 0.16, rim: 0.1, cap: 1.3, step: 0.92, stroke: 0.22, proud: 0.05, glow: '#fff1c6' } as const

export default define('prop.sign.place', (press, variant) => {
  const name = placeName(variant)
  if (!press.night || name === null) return invisiblePivot(press)
  const m = new Cut(press)
  const top = BOARD.y + BOARD.tall / 2
  for (const s of [-1, 1]) m.post(ink, (s * PLACE_SIGNS.postsApart) / 2, top / 2, 0, PLACE_SIGNS.postRadius, top)
  m.box(gold, 0, BOARD.y, 0, BOARD.wide + 2 * BOARD.rim, BOARD.tall + 2 * BOARD.rim, BOARD.deep)
  m.box(ink, 0, BOARD.y, 0, BOARD.wide, BOARD.tall, BOARD.deep + 0.02)
  // The letters on each face, lit from within as the checkpoint's GUARD is, and held through the fog as the town's gate's
  // signal glass is (tile.interlock: unlit by the night, nearly clear of the fog until its last metres), so from the
  // reading distance they stand bright on a board the fog has taken (look-shots r1/087: lifted as the racks' counter
  // signs are, tile.counterSign, they were grey at 30 m).
  m.surface = tile.interlock
  const w = Math.min(BOARD.wide * 0.94, BOARD.step * name.length)
  for (const face of [0, PI]) m.at([0, 0, 0], face, () => lettering(m, name, 0, BOARD.y, BOARD.deep / 2 + BOARD.proud, w, BOARD.cap / 0.8, BOARD.glow, BOARD.stroke))
  m.surface = tile.enamel
  m.shadowShape((c) => {
    for (const s of [-1, 1]) c.box(ink, (s * PLACE_SIGNS.postsApart) / 2, top / 2, 0, 2 * PLACE_SIGNS.postRadius, top, 2 * PLACE_SIGNS.postRadius)
    c.box(ink, 0, BOARD.y, 0, BOARD.wide, BOARD.tall, BOARD.deep)
  })
  return instance(m.finish())
})
