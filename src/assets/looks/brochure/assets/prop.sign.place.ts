// Look round thirty-two (R194, ruling A: the name the paper prints by a ring "stands on a sign at the place, lit, readable
// from where the map's circle would put you when you think you have arrived"): a place's name board on two posts, the
// name in the lintel's metal letters (lettering) lit from within on a dark board, on both faces, since the airfield's
// sign is met from the shelter's side too. The name is the variant (placeVariant); a variant that names nothing draws
// nothing. Night only. The posts stand PLACE_SIGNS.postsApart apart, where the rules' colliders are.
//
// Map night round three (the coordinating session's ruling I, R202): a sensor's sign (`overBox`) rises from its job's box
// over the box, the lens and the forks; dark (`dark`, before the lockdown's moment) it carries no letters, so no word
// names it before the character has.
//
// Map night round four (the coordinating session's ruling O, R208, replacing R203's crossing boards, which garbled the
// word from moderate angles: AI, a narrow AIF, FIELD): the board is one closed box, square, as wide on each side as its
// word (PLACE_SIGNS.board, boardHalf), the whole word lit on each of its four sides, nothing crossing anything, so from
// every direction one side is no more than 45 degrees off square-on. It stands at PLACE_SIGNS.board.y, set from what is
// drawn near the signs over the 63 way parks (tools/sign-height.ts). A sensor's job's mast runs up through it.
//
// Map night round five (the cold check of round four at compact's airfield: the first sensor's box, set low beside the
// airfield's, filled the view at eye level and hid AIRFIELD from three sides): `beside`, a box over another's, as the
// airfield's on the mast of a sensor within PLACE_SIGNS.board.besideMetres of it, its posts the sensor's own run up
// through the sensor's box; a sensor's by the town's gate stands as high (PLACE_SIGNS.board.y.beside).
import { boardHalf, boardY, PLACE_SIGNS } from '../../../../core/data/mapNight.ts'
import { invisiblePivot } from '../definition.ts'
import { placeSign } from '../../../../core/view/placeName.ts'
import { Cut, define, gold, ink, instance, lettering, PI, tile } from '../kit.ts'

/**
 * The box, metres: `tall` high, a gold rim `rim` along its top and bottom; the letters `cap` metres to their cap
 * (lettering's cap is 0.8 of its cell), PLACE_SIGNS.board.letterMetres a letter, every stroke `stroke` thick, standing
 * `proud` off the side (at 2 mm the far strokes sank into it: AIRFIELC from 20 m, look-shots r1/099), in `glow`. [mine]
 * Sized for PLACE_SIGNS.readMetres in the night's 180-row print, where a row is 0.16 m: a letter eight rows tall, a
 * stroke more than one, a letter's opening and the gap between letters about one (look-shots r1: at a cap of 1.04 m and
 * the cast strokes, they fell between rows at 20 m).
 */
export const BOARD = { tall: 2, rim: 0.1, cap: 1.3, stroke: 0.22, proud: 0.05, glow: '#fff1c6', edge: 0.12, slimI: 0.5 } as const

/**
 * Where each letter of a word stands across a side `half` to each side of its middle: its middle `x` and the width `cell`
 * it is laid in, metres. The coordinating session's ruling R218 (2026-12-21; the cold check, compact's mast 26 m out on its
 * four diagonals: "/IRFIELD" on one face, "AIRFIE" on the other): seen 45 degrees off, a letter's opening and the gap
 * to the next were under a print pixel. The box is as wide as it was; the letters run to BOARD.edge of its corners, and an
 * I, one upright, takes BOARD.slimI of another letter's place, so the others stand wider and farther apart. Measured over
 * the print's phases (lettering.test.ts): AIRFIELD whole on a face from the diagonal in 0.97 of them, 0.63 before.
 */
export function wordCells(name: string, half: number): { readonly letter: string; readonly x: number; readonly cell: number }[] {
  const share = (c: string): number => (c === 'I' ? BOARD.slimI : 1)
  const cell = (2 * (half - BOARD.edge)) / [...name].reduce((n, c) => n + share(c), 0)
  let left = -(half - BOARD.edge)
  return [...name].map((letter) => {
    const x = left + (share(letter) * cell) / 2
    left += share(letter) * cell
    return { letter, x, cell }
  })
}

export default define('prop.sign.place', (press, variant) => {
  const sign = placeSign(variant)
  if (!press.night || sign === null) return invisiblePivot(press)
  const { name } = sign
  const m = new Cut(press)
  // A sensor's board stands over its job's box (`overBox`); the airfield's on its apron, or over a sensor's box on its mast (`beside`).
  const y = boardY({ place: sign.overBox ? 'sensor' : 'airfield', beside: sign.beside })
  const half = boardHalf(name)
  const foot = y - BOARD.tall / 2 - BOARD.rim
  for (const s of [-1, 1]) m.post(ink, (s * PLACE_SIGNS.postsApart) / 2, foot / 2, 0, PLACE_SIGNS.postRadius, foot)
  m.box(ink, 0, y, 0, 2 * half, BOARD.tall, 2 * half)
  // A gold rim round its top and its bottom, the sides' four edges meeting at the corners.
  for (const s of [-1, 1]) m.box(gold, 0, y + s * (BOARD.tall + BOARD.rim) / 2, 0, 2 * half + 0.04, BOARD.rim, 2 * half + 0.04)
  // The letters on each side, lit from within as the checkpoint's GUARD is, and held through the fog as the town's gate's
  // signal glass is (tile.interlock: unlit by the night, nearly clear of the fog until its last metres), so from the
  // reading distance they stand bright on a box the fog has taken (look-shots r1/087: lifted as the racks' counter signs
  // are, tile.counterSign, they were grey at 30 m).
  if (!sign.dark) {
    m.surface = tile.interlock
    for (let k = 0; k < 4; k++) m.at([0, 0, 0], (k * PI) / 2, () => {
      for (const { letter, x, cell } of wordCells(name, half)) lettering(m, letter, x, y, half + BOARD.proud, cell, BOARD.cap / 0.8, BOARD.glow, BOARD.stroke)
    })
    m.surface = tile.enamel
  }
  m.shadowShape((c) => {
    for (const s of [-1, 1]) c.box(ink, (s * PLACE_SIGNS.postsApart) / 2, foot / 2, 0, 2 * PLACE_SIGNS.postRadius, foot, 2 * PLACE_SIGNS.postRadius)
    c.box(ink, 0, y, 0, 2 * half, BOARD.tall, 2 * half)
  })
  return instance(m.finish())
})
