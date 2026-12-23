import { type Cut, tile, ink } from './ink.ts'

const gold = '#ffbe44',
  edge = '#fff19d',
  copper = '#d77735'
const black = '#091217'

// The front read is through the hatch. Tuck the round seats back into
// the room so even the two end cartridges clear the jambs on the walk.
export function brassRack(m: Cut, rounds: number, group: number, lit = rounds > 0) {
  m.surface = tile.leaflet
  m.box(ink, 0.85, 1.89, 1.53, 3.51, 1.43, 0.28)
  // R216 (the coordinating session's, 2026-12-21): the glass of a rack that holds rounds lights warm from about 21 m out, as
  // the far front's lit window (frontage.ts); an empty rack's stays dark glass at every distance.
  m.surface = lit ? tile.rackGlass : tile.leaflet
  m.panel(black, 0.85, 1.89, 1.676, 3.5, 1.4)
  m.surface = tile.lens
  if (group && (rounds > 0 || !lit)) topShelf(m, group)
  const pitch = group ? 0.425 : 0.65
  for (let row = 0; row < 2; row++) {
    const base = 1.265 + row * pitch
    m.panel('#476560', 0.85, base - 0.021, 1.93, 3.47, 0.046)
    for (let i = 0; i < 8; i++) {
      const x = 0.85 + (i - 3.5) * 0.396 + (i < 4 ? -0.073 : 0.073)
      m.panel('#344049', x, base + 0.03, 1.742, 0.247, 0.056)
      if (row * 8 + i >= rounds) continue
      m.at(
        [x, base, 1.865],
        0,
        () => {
          m.panel(gold, 0, 0.199, 0, 0.194, 0.318)
          m.panel(edge, -0.042, 0.2, 0.003, 0.052, 0.305)
          m.panel(edge, 0, 0.022, 0, 0.216, 0.044)
          m.quad(gold, [-0.097, 0.355, 0], [0.097, 0.355, 0], [0.061, 0.407, 0], [-0.061, 0.407, 0])
          m.tri(copper, [-0.062, 0.407, 0], [0.062, 0.407, 0], [0, 0.574, 0])
        },
        [1, pitch / 0.65, 1],
      )
    }
  }
  // The narrow returns of the service glass, and a pair of slanting
  // reflections along its upper edge. Leave the view to the seats open. R226: unlit behind an empty rack, as all of it is.
  if (!lit) m.surface = tile.leaflet
  for (const s of [-1, 1]) m.panel('#a4c6b3', 0.85 + s * 1.736, 1.894, 2.016, 0.039, 1.35)
  for (const x of [-0.811, 2.488]) m.at([x, 2.483, 2.023], 0, () => m.panel('#688e87', 0, 0, 0, 0.032, 0.136), 1, -0.61)
  m.panel('#bbd4ba', 0.85, 2.555, 2.044, 3.47, 0.044)
  m.surface = tile.enamel
}

/** One 5 × 13 print-pixel mark, top left origin. The caller lays out the row. */
export function rifleRound(ctx: CanvasRenderingContext2D, x: number, y: number, live: boolean) {
  function line(offset: number, top: number, w: number, h: number, colour: string) {
    ctx.fillStyle = colour
    ctx.fillRect(x + offset, y + top, w, h)
  }
  ctx.save()
  line(0, 4, 5, 9, black)
  // R218 (the coordinating session's, 2026-12-21; night-step-41 to -43: three players read the spent places, hollow
  // squares, as "unreadable boxes", "□□□□ □□□"): a spent round is the round's own shape in the dark, its place kept.
  const [tip, body, rim] = live ? [copper, gold, edge] : SPENT
  line(1, 1, 3, 4, black)
  line(2, 0, 1, 2, tip)
  line(1, 2, 3, 2, tip)
  line(1, 4, 3, 7, body)
  if (live) line(1, 5, 1, 6, edge)
  line(0, 12, 5, 1, rim)
  ctx.restore()
}

// The same deep heel, foregrip, block sights, two red hoops and bell.
// The old loan rifle had a slim muzzle and a projecting magazine.
function topShelf(m: Cut, group: number) {
  m.panel('#b7ceba', 0.85, 2.308, 1.692, 3.417, 0.44)
  for (const x of [-0.271, 1.361]) m.panel('#4a5a56', x, 2.168, 1.786, 0.105, 0.138)
  if (group === 1) {
    m.quad(black, [-0.744, 2.121, 1.81], [-0.219, 2.268, 1.81], [-0.219, 2.371, 1.81], [-0.744, 2.371, 1.81])
    m.panel(black, 0.233, 2.317, 1.81, 0.984, 0.217)
    m.panel(black, 0.008, 2.207, 1.81, 0.119, 0.19)
    m.panel(black, 0.98, 2.317, 1.81, 1.517, 0.122)
    m.panel(black, 0.845, 2.199, 1.81, 0.134, 0.182)
    m.panel(black, 1.835, 2.317, 1.81, 0.357, 0.246)
    for (const x of [0.065, 1.713]) m.panel(black, x, 2.427, 1.81, 0.093, 0.123)
    for (const x of [1.241, 1.471]) m.panel('#ea331c', x, 2.317, 1.823, 0.112, 0.138)
  }
  if (group < 3) {
    m.panel(black, 2.28, 2.297, 1.806, 0.262, 0.393)
    m.panel('#db281c', 2.28, 2.34, 1.81, 0.215, 0.265)
    m.panel(gold, 2.28, 2.159, 1.81, 0.243, 0.081)
  }
}

/** The 9 × 13 blunt, lacquered shell fits the same baseline as the brass. */
export function heavyShell(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.fillStyle = black
  ctx.fillRect(x, y, 9, 13)
  ctx.fillStyle = '#cb2e1c'
  ctx.fillRect(x + 1, y + 1, 7, 8)
  ctx.fillStyle = '#ff9160'
  ctx.fillRect(x + 2, y + 1, 2, 8)
  ctx.fillStyle = gold
  ctx.fillRect(x + 1, y + 9, 7, 3)
  ctx.fillStyle = edge
  ctx.fillRect(x, y + 12, 9, 1)
  ctx.restore()
}

/** Short round nose, on the same 5 × 13 seat and baseline as rifleRound. */
export function pistolRound(ctx: CanvasRenderingContext2D, x: number, y: number, live: boolean) {
  const [tip, body, rim] = live ? [copper, gold, edge] : SPENT
  ctx.save()
  ctx.fillStyle = black
  ctx.fillRect(x, y + 3, 5, 10)
  ctx.fillStyle = tip
  ctx.fillRect(x + 1, y + 3, 3, 3)
  ctx.fillStyle = body
  ctx.fillRect(x + 1, y + 6, 3, 5)
  ctx.fillStyle = rim
  if (live) ctx.fillRect(x + 1, y + 6, 1, 5)
  ctx.fillRect(x, y + 12, 5, 1)
  ctx.restore()
}

/** R218: a spent round's tip, body and rim, the round's shape in greys (the rifle's and the pistol's). */
export const SPENT = ['#3c4a48', '#46524f', '#607572'] as const

/**
 * R218 (night-step-41 to -43: none of three players knew which row of rounds was the gun in hand): the gun a row of
 * rounds belongs to, drawn at the row's start in `w` by 13 print pixels on the rounds' baseline, light on the plate.
 */
export function gunMark(ctx: CanvasRenderingContext2D, x: number, y: number, gun: 'rifle' | 'pistol') {
  const ink = '#c3d0cc'
  ctx.save()
  ctx.fillStyle = ink
  if (gun === 'pistol') {
    // Slide, then the grip down and back under it.
    ctx.fillRect(x, y + 4, 7, 2)
    ctx.fillRect(x + 1, y + 6, 3, 1)
    ctx.fillRect(x + 1, y + 7, 2, 3)
  } else {
    // Barrel and body, the magazine under it, the stock down at the back.
    ctx.fillRect(x, y + 5, 11, 2)
    ctx.fillRect(x + 7, y + 7, 4, 1)
    ctx.fillRect(x + 6, y + 7, 1, 3)
    ctx.fillRect(x + 10, y + 7, 1, 2)
  }
  ctx.restore()
}

/** R218: the print pixels a row's gun mark takes before its rounds (gunMark's widest, the rifle's, and a gap). */
export const GUN_MARK = 12
