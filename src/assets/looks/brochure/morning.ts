import { drop } from './detail.ts'
import type { EntityView } from '../../../contract/view.ts'
import { wreathName } from './signs.ts'

function local(e: EntityView, x: number, y: number, z: number) {
  const s = Math.sin(e.facing),
    c = Math.cos(e.facing)
  return { x: e.at.x + x * c + z * s, y: e.at.y + y, z: e.at.z + z * c - x * s }
}

/** Replace three whole bays of a continuous side, counting from local
 * -X. Use a side without either gate. The intact runs still instance. */
export function repairPieces(
  run: EntityView,
  first = Math.floor(((run.length ?? 8) / 8 - 3) / 2),
  mending = false,
): EntityView[] {
  const n = (run.length ?? 8) / 8
  const variant = ['fence.wire', 'fence.electric', 'fence.heavy'].indexOf(run.asset)
  if (variant < 0 || !Number.isInteger(n) || !Number.isInteger(first) || first < 0 || first + 3 > n)
    throw RangeError('The repair needs three whole bays on one side')
  const part = (a: number, b: number): EntityView => ({
    ...run,
    key: run.key + ':section:' + a,
    at: local(run, (a + b - n) * 4, 0, 0),
    length: (b - a) * 8,
  })
  return [
    ...(first ? [part(0, first)] : []),
    {
      ...part(first, first + 3),
      key: run.key + ':repair',
      asset: 'prop.repair',
      variant: variant + (mending ? 3 : 0),
      length: null,
      clip: null,
    },
    ...(first + 3 < n ? [part(first + 3, n)] : []),
  ]
}

/** One camera-side tear and the tracks leading to it. Move the east
 * cut towards the dry south end, clear of the pools in the north. */
export function brokenRun(run: EntityView, mending: boolean): EntityView[] {
  const parts = repairPieces(run, Math.sin(run.facing) > 0.99 ? 1 : undefined, mending)
  const tear = parts.find(p => p.asset === 'prop.repair')!
  // Seat the soil above the 0.285 m flower heads in a day exhibit.
  return [
    ...parts,
    { ...tear, asset: 'prop.trample', key: run.key + ':tracks', variant: 0, at: local(tear, 0, 0.25, -16) },
  ]
}

/** On the ground beside the actual door. Keep one legible dedication
 * per name, including at the occupied room if people fell in the field. */
export function wreathPieces(building: EntityView, fallen: readonly string[]): EntityView[] {
  if (!fallen.length) return []
  const station = building.asset === 'station.security'
  const lab = building.asset === 'building.lab'
  const k = building.scale
  // The core also assigns names to the occupied room. With the door
  // facing away, bring the row round the jamb to the sunny side.
  const yaw = Math.PI / 4 - building.facing
  const jamb = Math.cos(yaw) < 0
  const scale = k * (station ? Math.min(jamb ? 0.66 : 0.84, 3.5 / fallen.length) : lab ? 2.9 : 1.7)
  return fallen.map((name, i) => {
    const along = 1.72 * scale * (i - (fallen.length - 1) / 2)
    const x = jamb
      ? Math.sign(Math.sin(yaw)) * (station ? 3.5 : lab ? 15.5 : 8.26) * k
      : fallen.length === 1
        ? (station ? -0.76 : lab ? 4 : 2) * k
        : along
    const z = jamb
      ? (station ? 2.7 : lab ? 10 : 6.5) * k - i * 1.57 * scale
      : (station ? 3.12 : lab ? 13.5 : 8.44) * k
    return {
      key: building.key + ':wreath:' + i,
      asset: 'prop.wreath',
      facing: Math.PI / 4,
      scale,
      variant: wreathName(name),
      at: local(building, x, 0.05, z),
      clip: null,
      clipTime: 0,
      length: null,
      tint: 'none',
    }
  })
}

/** One half-staff flag per occupied memorial, regardless of the number
 * of names. Seat the socket on the right shoulder of the roof,
 * clear of the names in every orientation. */
export function memorialPieces(building: EntityView, fallen: readonly string[]): EntityView[] {
  const flowers = wreathPieces(building, fallen)
  if (!flowers.length) return []
  const { x, y, z } = building.at
  const seat = building.asset === 'station.security' ? 3.36 : building.asset === 'building.lab' ? 3.9 : 3.64
  return [
    ...flowers,
    {
      ...flowers[0]!,
      key: building.key + ':flag',
      asset: 'prop.half-mast',
      variant: 0,
      scale: 1,
      at: { x: x + 13, y: y + seat * building.scale, z: z - 11 },
    },
  ]
}

/** Supply only once the member's death pose has settled. */
export function fallenPieces(member: EntityView): EntityView[] {
  const k = member.scale
  const base = { clip: null, clipTime: 0, length: null, scale: k, tint: 'none' } as const
  return [
    {
      ...base,
      key: member.key + ':fall',
      asset: 'prop.fall',
      at: local(member, 0, 0.021, 0),
      facing: member.facing,
    },
    {
      ...base,
      key: member.key + ':rifle',
      asset: 'prop.rifle',
      at: local(member, drop.x * k, 0.006, drop.z * k),
      facing: member.facing + drop.facing,
      variant: (member.variant ?? 0) % 6,
    },
  ]
}

/** Inside the existing spoor reservation, on the outward side, clear
 * of the toes and the passage. These offsets are relative to the spoor. */
export function spoorLamp(spoor: EntityView): EntityView {
  const [x, z] = (
    [
      [-1.92, 1.54],
      [1.86, 1.96],
      [1.72, 2.44],
      [-1.88, 1.95],
    ] as const
  )[spoor.variant ?? 0]!
  return {
    ...spoor,
    key: spoor.key + ':lamp',
    asset: 'prop.handlamp',
    variant: 0,
    at: local(spoor, x, 0, z),
    facing: spoor.facing - 0.86,
  }
}
