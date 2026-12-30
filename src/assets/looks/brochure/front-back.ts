import type { Look } from '../../../contract/assets.ts'
import type { EntityView } from '../../../contract/view.ts'
import { type Resident, penPlaque } from './exhibits.ts'
import { PI } from './ink.ts'

/** How large a pen's viewing platform is laid by day, and how high; and its floor, in its own metres (platform.viewing.ts), and a tower's lower one (tower.ts). */
export const DAY_PLATFORM = { scale: 1.46, y: 0.04, floor: 2.83, tower: 4.56 } as const

type Point = { x: number; z: number }
type Turn = 0 | 1 | 2 | 3
// Clockwise quarter turns from north, matching the N E S W join bits.
const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const
const yaw = (turn: number) => ((2 - turn) * PI) / 2
const key = (p: Point) => p.x + ',' + p.z
function offset(p: Point, turn: number, d: number, side = 0) {
  const [x, z] = directions[turn]!
  return { x: p.x + d * x + side * z, z: p.z + d * z - side * x }
}
function piece(asset: EntityView['asset'], id: string, p: Point, turn: number, y = 0): EntityView {
  return {
    key: id,
    asset,
    at: { ...p, y },
    facing: yaw(turn),
    length: null,
    tint: 'none',
    clip: null,
    clipTime: 0,
    scale: 1,
  }
}
function port(gate: Point, turn: number) {
  return { gate, cell: offset(gate, turn, 12), bit: 1 << ((turn + 2) % 4) }
}
type Port = ReturnType<typeof port>

/** Low corner and span in metres. On even sides take the higher middle
 * row or column for BOTH gates. Replace just their two 8 m fence bays. */
export function penEnds(
  p: Point & { span: number; species: Resident; pen: number; unseen?: boolean },
  turn: Turn,
  look: Look,
  open = false,
) {
  const side = p.span / 24
  if (![3, 4, 5].includes(side)) throw RangeError('Expected a 3, 4 or 5 cell pen')
  const mid = 24 * Math.floor(side / 2) + 12
  const origin = { x: p.x + (turn % 2 ? p.span / 2 : mid), z: p.z + (turn % 2 ? mid : p.span / 2) }
  const opposite = (turn + 2) % 4
  const front = port(offset(origin, turn, p.span / 2), turn)
  const back = port(offset(origin, opposite, p.span / 2), opposite)
  const id = 'pen:' + p.pen + ':'
  const number = (p.pen % 99) + 1
  const day = look === 'builder'
  const clip = open ? 'open' : 'closed'
  const pieces: EntityView[] = [
    {
      ...piece('gate.pen', id + 'gate', front.gate, turn),
      clip,
      variant: day ? penPlaque(p.species, number, !!p.unseen) : 100 + number,
    },
    {
      ...piece('platform.viewing', id + 'view:' + turn, front.cell, opposite, day ? DAY_PLATFORM.y : 0.01),
      scale: day ? DAY_PLATFORM.scale : 1,
    },
    { ...piece('gate.keeper', id + 'back', back.gate, opposite), variant: opposite >= 2 ? 1 : 0, clip },
  ]
  return { front, back, pieces }
}

/** One 24 m square. The worker is a live part of the builder only. */
export function yardPieces(centre: Point, turn: Turn, look: Look) {
  const id = 'yard:' + key(centre) + ':' + turn
  const pieces = [piece('building.yard', id, centre, turn)]
  if (look === 'builder')
    pieces.push({
      ...piece('person.keeper', id + ':packing', offset(centre, turn, -0.57, 1.86), (turn + 1) % 4, 1.12),
      clip: 'interact',
      scale: 1.34,
    })
  return { back: port(offset(centre, turn, 12), turn), pieces }
}

/** Collapse all sixteen masks to six meshes. Positive Three yaw turns
 * south towards east, so a clockwise turn in plan has negative yaw. */
export function lanePiece(p: Point, mask: number, look: Look = 'builder'): EntityView {
  if (!Number.isInteger(mask) || mask < 0 || mask > 15) throw RangeError('Expected four lane joins')
  let variant = mask
  let turn = 0
  while (![0, 1, 3, 5, 7, 15].includes(variant)) {
    variant = (variant >> 1) | ((variant & 1) << 3)
    turn++
  }
  return {
    ...piece(
      'ground.service-road',
      'lane:' + key(p) + ':' + mask,
      p,
      2 + turn,
      look === 'builder' ? 0.03 : 0,
    ),
    variant: 32 + variant,
  }
}

/** Inputs are world cell centres. A port opens an extra half-run in
 * its outside cell. Keep guest and keeper connectivity independent.
 * Under one of the `bridges` the road runs on as it is. No rail or barrier stands there. */
export function lanePieces(
  cells: readonly Point[],
  ends: readonly Port[],
  walks: readonly Point[],
  look: Look,
  bridges: readonly Point[] = [],
) {
  const under = new Set(bridges.map(key))
  const lanes = new Map(cells.map((p) => [key(p), p]))
  const paths = new Set(walks.map(key))
  const ports = new Map<string, number>()
  for (const { cell, bit } of ends) ports.set(key(cell), (ports.get(key(cell)) ?? 0) | bit)
  const pieces: EntityView[] = []
  for (const [k, p] of lanes) {
    const bridge = under.has(k)
    const walk = paths.has(k) && !bridge
    let mask = ports.get(k) ?? 0
    for (let i = 0; i < 4; i++) {
      const next = key(offset(p, i, 24))
      const id = 'barrier:' + k + ':' + i
      if (lanes.has(next)) {
        mask |= 1 << i
        if (walk && !paths.has(next)) pieces.push(piece('fence.service', id, offset(p, i, 5.2), (i + 2) % 4))
      } else if (!walk && !bridge && paths.has(next) && !(mask & (1 << i))) {
        // The repeated scenery cache compares keys alone. Moving the rail
        // to clear a new hopper must invalidate it even on the same edge.
        const distance = ports.has(k) ? 10.6 : 6
        pieces.push({
          ...piece('fence.service', id + ':side:' + distance, offset(p, i, distance), i),
          variant: 1,
          length: 24,
        })
      }
    }
    const road = lanePiece(p, mask, look)
    const straight = mask === 5 || mask === 10
    if (straight && !walk && !bridge && !ports.has(k)) {
      // Run the pale top rail beside the wheels. Leave ports and the
      // whole of every turn open to a truck and the keeper at the reel.
      for (const i of mask === 5 ? [1, 3] : [0, 2]) {
        if (paths.has(key(offset(p, i, 24)))) continue
        pieces.push({
          ...piece('fence.service', 'rail:' + k + ':' + i, offset(p, i, 5.4), i),
          variant: 2,
          length: 24,
        })
      }
    }
    pieces.push(walk && straight ? { ...road, variant: 53, key: road.key + ':mud' } : road)
  }
  return pieces
}
