// Usage: node tools/actors/quit-inside.ts <out dir> <quit state files...> [--metres 8] [--spread 3]
// Lane/actors round nineteen, step 1 (R167 (1); the brief: "a person inside the station, looking out through its door or
// window, says 'they left'"): a bot gives a pair up mostly where it stands, at or outside a door (tools/actors/quit-stage.ts),
// so this restages each give-up from inside each kind of refuge on its park: the nearest lit station, the nearest dark one
// and the strongpoint. The player stands in the room a metre and a half in from the doorway, looking out through it; the
// pair that gave up stands where it stood relative to the door it was refused at, carried to this one: straight out from
// the doorway, `--metres` off on average (its members as far apart as they stood, at most `--spread` either side), facing
// the player, its phase and clock as the rules had them. Every other living animal stays where it was. Writes
// <state>-<lit|dark|strongpoint>.json with `_pack` and `_where`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { cellAt, cellX, cellY } from '../../src/core/ids.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const metres = Number(flag('--metres', '8'))
const spread = Number(flag('--spread', '3'))
const values = new Set([flag('--metres', ''), flag('--spread', '')])
const [out, ...files] = args.filter((a, i) => !a.startsWith('--') && !(values.has(a) && args[i - 1]?.startsWith('--')))
if (out === undefined || files.length === 0) throw new Error('usage: node tools/actors/quit-inside.ts <out dir> <quit state files...>')
mkdirSync(out, { recursive: true })

/** The rules' yaw that looks from `a` toward `b` (pack.ts yawTo). */
const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const centre = (c: SiteCell, m: number) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })

for (const file of files) {
  const state = JSON.parse(readFileSync(file, 'utf8')) as BreachAct & { _pack: number }
  const { level, breach: b } = state
  const m = level.cellWorldMetres
  const pair = b.actors.filter((a) => a.pack === state._pack && a.mode !== 'dead')
  const near = (c: SiteCell) => Math.hypot(centre(c, m).x - b.player.at.x, centre(c, m).z - b.player.at.z)
  const pick = (dark: boolean) => level.stations.filter((s) => s.dark === dark).sort((s, t) => near(s.cell) - near(t.cell))[0]?.cell
  // A station faces +z from its cell's middle, its doorway the front's left bay (firstPersonView's station placement).
  const [w, , l] = assetSpec('station.security').size
  const refuges: { where: string; inside: { x: number; z: number }; out: { x: number; z: number }; cell: SiteCell }[] = []
  for (const [where, cell] of [['lit', pick(false)], ['dark', pick(true)]] as const) {
    if (cell === undefined) continue
    const c = centre(cell, m)
    refuges.push({ where, cell, inside: { x: c.x - w / 4, z: c.z + l / 2 - 1.5 }, out: { x: 0, z: 1 } })
  }
  // The strongpoint's doorway: the one side of its cell left unwalled (firstPersonView's doorwayOf).
  const sp = level.strongpoint
  const walled = new Set(level.geometry.colliders.filter((c) => c.id.startsWith('strongpoint:wall:')).map((c) => c.id.slice('strongpoint:wall:'.length)))
  const side = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).find(([dx, dy]) => {
    const n = cellAt(cellX(sp) + dx, cellY(sp) + dy)
    return n !== null && !walled.has(String(n))
  })
  if (side !== undefined) {
    const c = centre(sp, m)
    const half = (assetSpec('building.strongpoint').size[0] as number) / 2
    refuges.push({ where: 'strongpoint', cell: sp, inside: { x: c.x + side[0] * (half - 1.5), z: c.z + side[1] * (half - 1.5) }, out: { x: side[0], z: side[1] } })
  }
  // The pair as it stood about the player: its members' distances and their spread across the player's look at it.
  const mid = { x: pair.reduce((s, a) => s + a.at.x, 0) / pair.length, z: pair.reduce((s, a) => s + a.at.z, 0) / pair.length }
  const was = Math.hypot(mid.x - b.player.at.x, mid.z - b.player.at.z)
  for (const r of refuges) {
    const across = { x: r.out.z, z: -r.out.x }
    const actors = b.actors.map((a): Actor => {
      const k = pair.indexOf(a)
      if (k < 0) return a
      const lateral = Math.max(-spread, Math.min(spread, (a.at.x - mid.x) * -((mid.z - b.player.at.z) / (was || 1)) + (a.at.z - mid.z) * ((mid.x - b.player.at.x) / (was || 1))))
      const ahead = metres + (Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) - was)
      const at = { x: r.inside.x + r.out.x * (1.5 + ahead) + across.x * lateral, z: r.inside.z + r.out.z * (1.5 + ahead) + across.z * lateral }
      return { ...a, at, facing: yawTo(at, r.inside) }
    })
    const look = yawTo(r.inside, { x: r.inside.x + r.out.x, z: r.inside.z + r.out.z })
    const staged = { ...state, breach: { ...b, actors, player: { ...b.player, at: r.inside, inside: r.cell, yaw: look, pitch: 0 } }, _where: r.where }
    const name = join(out, `${basename(file, '.json')}-${r.where}.json`)
    writeFileSync(name, JSON.stringify(staged))
    console.log(`${name}: ${r.where} ${r.cell}, the pair ${pair.map((a) => `${a.id}${a.damaged ? ' hurt' : ''}`).join(', ')} ${metres} m out`)
  }
}
