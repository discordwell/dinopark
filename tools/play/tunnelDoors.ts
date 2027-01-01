// The doors of the keepers' halls in the walls of his tunnels by night, each asked whether it is a door: no night is played, each zone is laid, and he is stood before them.
//
//   node tools/play/tunnelDoors.ts [--islands=1-6] [--builders=sensible,rich] [--days=18] [--jobs=6] [--rows]
//
// Islands with keepers' tunnels, played by day by each builder (`rich`: tools/play/wise/isle.ts) and kept in ISLES, a folder. Of every such door:
// - walled: a wall of the tunnel is drawn through it (land.ts LandBelow.walls, which game/scene/below.ts draws whole);
// - hand: a step before it, his face to it, E is for that door;
// - seen: from how far down the tunnel nothing stands before its middle, metres.
// Run in two checkouts on the same ISLES for before and after.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'
import { stoodAt } from './getsOff.ts'
import { legsOfIsle } from './islandLegs.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const DAYS = Number(arg('days', '18')), ISLES = process.env.ISLES ?? '.audit/isles-tunnels'
interface Row { readonly island: number; readonly builder: string; readonly leg: string; readonly walled: boolean; readonly hand: boolean; readonly seen: number }

/** An island with tunnels as that builder has it after so many days: played once, and kept. */
export async function keptIsle(seed: number, builder: string, days = DAYS): Promise<Isle> {
  const file = `${ISLES}/${builder}-${seed}-${days}.v8`
  if (existsSync(file)) return deserialize(readFileSync(file)) as Isle
  let isle: Isle | undefined
  if (builder === 'rich') { const { ISLE_WAYS, playWise } = await import('./wise/isle.ts'); playWise(seed, 'rich', { ...ISLE_WAYS.rich!, tunnels: true }, days, (r) => { isle = r.isle }) } else isle = playIsle(seed, landingZoo(seed), builder as 'sensible', days, { keepers: 'tunnel' }).isle
  mkdirSync(ISLES, { recursive: true })
  writeFileSync(`${file}.${process.pid}`, serialize(isle))
  renameSync(`${file}.${process.pid}`, file)
  return isle!
}

export function doorsOf(act: BreachAct): readonly Pick<Row, 'walled' | 'hand' | 'seen'>[] {
  const { level } = act, dug = level.land?.below
  return (level.rooms ?? []).flatMap((r) => r.ways).flatMap(({ id, door: { at, before } }) => {
    const floor = floorBelow(dug, before.x, before.z)
    if (floor === undefined) return []
    const d = distance(at, before), out = { x: (before.x - at.x) / d, z: (before.z - at.z) / d }, off = (p: Vec2): number => Math.abs((p.x - at.x) * out.x + (p.z - at.z) * out.z), along = (p: Vec2): number => (p.z - at.z) * out.x - (p.x - at.x) * out.z
    const walled = dug!.walls.some((w) => off(w.a) < 0.4 && off(w.b) < 0.4 && w.from < floor + 1.5 && w.to > floor + 0.5 && Math.min(along(w.a), along(w.b)) < 0.9 && Math.max(along(w.a), along(w.b)) > -0.9)
    const use = usableOf(level, stoodAt(act, before, Math.atan2(out.x, out.z), floor).breach), eyes = dug!.tunnels.flatMap((t) => [0, 0.25, 0.5, 0.75, 1].map((s) => ({ x: t.a[0] + (t.b[0] - t.a[0]) * s, z: t.a[1] + (t.b[1] - t.a[1]) * s, y: t.a[2] + (t.b[2] - t.a[2]) * s + PLAYER.eyeHeight }))).filter((p) => distance(p, at) < 60)
    // Its face, a hand before it: a door stands in nobody's way to itself.
    const face = { x: at.x + out.x * 0.2, z: at.z + out.z * 0.2, y: floor + 1.2 }
    return [{ walled, hand: use?.kind === 'way' && use.x.w.id === id, seen: walled ? 0 : Math.max(0, ...eyes.filter((p) => clear(level, p, face)).map((p) => distance(p, at))) }]
  })
}

if (process.argv.includes('--work')) {
  const [part, of] = arg('part', '0/1').split('/').map(Number) as [number, number]
  let n = 0
  for (const task of arg('tasks', '').split(',')) {
    const [builder, seed] = task.split(':') as [string, string]
    for (const [leg, lay] of legsOfIsle(await keptIsle(Number(seed), builder))) if (!leg.startsWith('road') && n++ % of === part) for (const d of doorsOf(lay())) process.stdout.write(`ROW ${JSON.stringify({ island: Number(seed), builder, leg, ...d } satisfies Row)}\n`)
  }
} else if (process.argv.includes('--keep')) {
  for (const task of arg('tasks', '').split(',')) { const [builder, seed] = task.split(':') as [string, string]; await keptIsle(Number(seed), builder) }
} else if (process.argv[1] === import.meta.filename) {
  const jobs = Number(arg('jobs', '6')), [a, z] = arg('islands', '1-6').split('-').map(Number) as [number, number?], tasks = arg('builders', 'sensible,rich').split(',').flatMap((w) => Array.from({ length: (z ?? a) - a + 1 }, (_, i) => `${w}:${a + i}`)), rows: Row[] = []
  const run = (args: readonly string[]): Promise<void> => new Promise((done, fail) => {
    const child = spawn(process.execPath, [import.meta.filename, `--days=${DAYS}`, ...args], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    child.on('close', (code) => { rows.push(...out.split('\n').filter((l) => l.startsWith('ROW ')).map((l) => JSON.parse(l.slice(4)) as Row)); if (code === 0) done(); else fail(new Error(`${args.join(' ')}: ${code}`)) })
  })
  const left = [...tasks]
  await Promise.all(Array.from({ length: jobs }, async () => { for (let t = left.shift(); t !== undefined; t = left.shift()) await run(['--keep', `--tasks=${t}`]) }))
  await Promise.all(Array.from({ length: jobs }, (_, i) => run(['--work', `--part=${i}/${jobs}`, `--tasks=${tasks.join(',')}`])))
  rows.sort((x, y) => x.builder.localeCompare(y.builder) || x.island - y.island || x.leg.localeCompare(y.leg))
  if (process.argv.includes('--rows')) for (const r of rows) console.log(`${r.builder} ${r.island} ${r.leg}: ${r.walled ? 'a wall through it' : 'open'}, ${r.hand ? 'his hand goes to it' : 'NO HAND'}, seen from ${r.seen.toFixed(0)} m`)
  const seen = rows.map((r) => r.seen).sort((x, y) => x - y)
  console.log(`${tasks.length} islands, ${new Set(rows.map((r) => `${r.builder}${r.island}${r.leg}`)).size} zones with a hall's door in a tunnel, ${rows.length} doors: ${rows.filter((r) => r.walled).length} with a wall drawn through them, ${rows.filter((r) => !r.hand).length} his hand does not go to; seen from ${seen[0]?.toFixed(0)} to ${seen.at(-1)?.toFixed(0)} m, the middle one ${seen[Math.floor(seen.length / 2)]?.toFixed(0)}`)
}
