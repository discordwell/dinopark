// Usage: node tools/look/prowl-states.ts [--park compact] [--metres 9,16,25]
// Every moment of a prowling pair (R231, R232; docs/design/round-11/prowl.md) on the real screen, up close: saved states for
// tools/proof/hand.ts in step mode to open with `op=goto&u=?state=look-states/<name>.json` on a built dist/ served by
// `vite preview`. The night's own rules make each moment on a park (`--park`) with you put where you can see it, at each of
// `--metres`: `walk`, `stand` (on its round), `eat`, `sleep`, `huh` (it noticed something), `goes` (it comes a few steps),
// `sniff`, `seek` (searching), `bark` (sure of you), `call` (giving you up). What comes after is played in the page.
// Writes dist/look-states/prowl-<park>-<moment>-<metres>.json and prints each.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PackId } from '../../src/contract/ids.ts'
import type { PairMind } from '../../src/contract/prowl.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { inTheLight } from '../../src/core/breach/wayLamps.ts'
import { clear, eyeOf } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const park = opt('--park') ?? 'compact'
const metres = (opt('--metres') ?? '9,16,25').split(',').map(Number)
const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })

const step = (act: BreachAct, input: FirstPersonInput = IDLE_INPUT): BreachAct => {
  const r = advanceBreach(act, input)
  if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended')
  return r.state
}
let door = nightAtTheDoor(park, undefined, { way: 'map', night: 'one' }).act
while (door.breach.opening !== null) door = step(door)
for (let i = 0; i < 12 * TICK_HZ; i++) door = step(door)

const mindOf = (a: BreachAct, pack: PackId): PairMind => a.breach.prowl!.find((m) => m.pack === pack)!
const pairOf = (a: BreachAct, pack: PackId): Actor[] => a.breach.actors.filter((x) => x.pack === pack && x.mode !== 'dead')
/** You at `at`, looking at `to`, crouched or not. */
const put = (a: BreachAct, at: Vec2, to: Vec2, crouch: boolean): BreachAct => ({
  ...a, breach: { ...a.breach, doorSince: null, player: { ...a.breach.player, at, feet: groundAt(a.level, at), yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: 0, stance: crouch ? 'crouch' : 'walk', stoop: crouch ? 1 : 0, inside: null, underground: null } },
})
/** A place `d` from `from`, open to it, dark or not as asked, `side` 1 in front of it, -1 behind. */
function placeAt(a: BreachAct, of: Actor, d: number, front: boolean, dark: boolean): Vec2 | null {
  for (let k = 0; k < 24; k++) {
    const off = ((k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 24
    const yaw = of.facing + (front ? 0 : Math.PI / 2) + off
    const p = { x: of.at.x - Math.sin(yaw) * d, z: of.at.z - Math.cos(yaw) * d }
    const top = { ...p, y: groundAt(a.level, p) + 0.9 }
    if (dark && inTheLight(a.level, a.park, a.breach.relaysOn, top, a.breach.tick)) continue
    if (clear(a.level, eyeOf(a.level, of), top)) return p
  }
  return null
}
const save = async (name: string, a: BreachAct, pack: PackId, d: number): Promise<void> => {
  await writeFile(join(served, `prowl-${park}-${name}-${d}.json`), JSON.stringify(a))
  const m = mindOf(a, pack)
  const pair = pairOf(a, pack)
  console.log(`prowl-${park}-${name}-${d}: pack ${pack} ${m.knows} sure ${m.sure.toFixed(2)}, ${pair.map((x) => `${x.prowl?.does ?? x.mode} at ${distance(x.at, a.breach.player.at).toFixed(1)} m`).join(', ')}, you (${a.breach.player.at.x.toFixed(1)}, ${a.breach.player.at.z.toFixed(1)})`)
}
/** On from `a` until `is`, with you crouched and still or doing `input`; null when it does not come in `seconds`. */
const until = (a: BreachAct, is: (x: BreachAct) => boolean, seconds: number, input: FirstPersonInput = { ...IDLE_INPUT, crouch: true }): BreachAct | null => {
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    if (is(a)) return a
    a = step(a, input)
  }
  return null
}

const rounds = door.level.prowl!.rounds
for (const d of metres) {
  const walks = rounds.filter((r) => r.habit === 'rounds')
  const tryEach = async (name: string, packs: readonly PackId[], make: (pack: PackId) => BreachAct | null): Promise<void> => {
    for (const pack of packs) {
      const made = make(pack)
      if (made !== null) return save(name, made, pack, d)
    }
    console.log(`${name} at ${d}: none`)
  }
  const near = (a: BreachAct, pack: PackId, front: boolean, crouch: boolean): BreachAct | null => {
    const of = pairOf(a, pack)[0]!
    const p = placeAt(a, of, d, front, true)
    return p === null ? null : put(a, p, of.at, crouch)
  }
  const ids = walks.map((r) => r.pack)
  await tryEach('walk', ids, (pack) => {
    const a = until(door, (x) => mindOf(x, pack).stands === undefined && pairOf(x, pack)[0]!.prowl?.does === 'walks', 30)
    return a === null ? null : near(a, pack, false, true)
  })
  await tryEach('stand', ids, (pack) => {
    const a = until(door, (x) => mindOf(x, pack).stands !== undefined && pairOf(x, pack).every((y) => y.prowl?.does === 'listens'), 60)
    return a === null ? null : near(a, pack, false, true)
  })
  await tryEach('eat', rounds.filter((r) => r.habit === 'feeds').map((r) => r.pack), (pack) => near(door, pack, false, true))
  await tryEach('sleep', rounds.filter((r) => r.habit === 'sleeps').map((r) => r.pack), (pack) => near(door, pack, false, true))
  /** A pair standing on its round, with you standing in front of it until it notices, then crouched. */
  const noticed = (pack: PackId): BreachAct | null => {
    const a = until(door, (x) => mindOf(x, pack).stands !== undefined && pairOf(x, pack).every((y) => y.prowl?.does === 'listens'), 60)
    const b = a === null ? null : near(a, pack, true, false)
    return b === null ? null : until(b, (x) => mindOf(x, pack).knows === 'curious', 6, IDLE_INPUT)
  }
  await tryEach('huh', ids, noticed)
  const hidden = (a: BreachAct | null, pack: PackId): BreachAct | null => {
    // You gone from where it saw you: a few metres to the side and behind it all, crouched, so it goes and looks.
    if (a === null) return null
    const of = pairOf(a, pack)[0]!
    const you = a.breach.player.at
    const u = { x: (you.x - of.at.x) / distance(you, of.at), z: (you.z - of.at.z) / distance(you, of.at) }
    return put(a, { x: you.x + u.x * 7 - u.z * 8, z: you.z + u.z * 7 + u.x * 8 }, of.at, true)
  }
  await tryEach('goes', ids, (pack) => { const a = hidden(noticed(pack), pack); return a === null ? null : until(a, (x) => pairOf(x, pack).some((y) => y.prowl?.does === 'goes'), 6) })
  await tryEach('sniff', ids, (pack) => { const a = hidden(noticed(pack), pack); return a === null ? null : until(a, (x) => pairOf(x, pack).some((y) => y.prowl?.does === 'sniffs'), 14) })
  await tryEach('bark', ids, (pack) => { const a = noticed(pack); return a === null ? null : until(a, (x) => mindOf(x, pack).knows === 'coming', 8, IDLE_INPUT) })
  await tryEach('seek', ids, (pack) => {
    const a = noticed(pack)
    const b = a === null ? null : until(a, (x) => mindOf(x, pack).knows === 'coming', 8, IDLE_INPUT)
    const c = hidden(b, pack)
    return c === null ? null : until(c, (x) => mindOf(x, pack).knows === 'searching', 6)
  })
  await tryEach('call', ids, (pack) => {
    const a = noticed(pack)
    const b = a === null ? null : until(a, (x) => mindOf(x, pack).knows === 'coming', 8, IDLE_INPUT)
    const c = hidden(b, pack)
    const e = c === null ? null : until(c, (x) => mindOf(x, pack).knows === 'searching', 6)
    // Far enough that it does not find you, then near to watch it give up.
    if (e === null) return null
    const far = put(e, { x: e.breach.player.at.x, z: e.breach.player.at.z }, pairOf(e, pack)[0]!.at, true)
    const g = until({ ...far, breach: { ...far.breach, player: { ...far.breach.player, at: door.breach.player.at } } }, (x) => mindOf(x, pack).knows === 'givingUp', 45)
    return g === null ? null : near(g, pack, false, true)
  })
}
