// Usage: node tools/actors/leader-stage.ts <out dir> [--islands thin,rich,fenced] [--metres 10,20,30,40]
// Lane/actors round eighteen, step 3 (07 rule 17 and section 12: "The three animals the day counted most lead and patrol";
// the owner: "if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot"): each reference
// island's night behind the test door's ?islandcut= (built as testDoor.ts builds it), past its opening as the first-timer
// plays it, and each of its leaders the night draws (the big one, `headline`, and the patrollers, ParkState.patrollers), with
// the coat its pen wears on the island (IslandState's pen coat, R150). For each leader and each of `metres`: `dark`, where it
// stands, and `lamp`, stood 2 m from the nearest burning lamp; the player `metres` off with standing room and a clear line,
// facing it; nothing else alive within 40 m. The coat goes in `_coats` (the view's own, when the level carries it, else the
// island's, so a coat the night drops is still photographed) and `_read` (tools/actors/coat-read.ts). Writes
// leader-<island>-<key>-<light>-<m>m.json, and prints whether the level itself carries each leader's coat.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { islandNight } from '../../src/core/island/night.ts'
import { newRisk } from '../../src/core/park/newPark.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../../src/core/testing/islands.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!out) throw new Error('usage: node tools/actors/leader-stage.ts <out dir>')
const islands = (flag('--islands')?.split(',') ?? REFERENCE_ISLAND_NAMES) as ReferenceIslandName[]
const distances = (flag('--metres') ?? '10,20,30,40').split(',').map(Number)
mkdirSync(out, { recursive: true })
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

for (const name of islands) {
  const game = referenceIsland(name)
  const night = islandNight(game.island)
  const { act } = cutAt({ version: 1, act: 'build', seed: game.seed as never, park: night.state, risk: newRisk(), round: 'seriesA' } as never)
  let played: GameState = act
  let mind = FRESH_MIND
  for (let tick = 0; played.act === 'breach' && played.breach.opening !== null && tick < 120 * TICK_HZ; tick++) {
    const step = nextBreachStep(played, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
    mind = step.mind
    const next = advanceGame(played, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    played = next.state
  }
  const state = played
  if (state.act !== 'breach' || state.breach.opening !== null) throw new Error(`${name}: no night past its opening`)
  const b = state.breach
  // The coat each site pen wears on the island: islandNight's pens name the island's exhibit each was seated from.
  const islandCoat = new Map<number, string>()
  for (const p of night.pens) {
    const coat = (game.island.zones[p.exhibit.zone] as { pens?: readonly { coat?: string }[] }).pens?.[p.exhibit.pen!]?.coat
    if (coat !== undefined) islandCoat.set(p.id, coat)
  }
  const viewCoats = breachView(state, []).coats ?? {}
  const leaders: { key: string; at: { x: number; z: number }; pen: number | null; what: string }[] = []
  if (state.level.bigOne !== undefined) leaders.push({ key: 'headline', at: b.headline.at, pen: state.level.bigOne.pen as number, what: `big one ${state.level.headline.species}` })
  for (const pen of night.state.patrollers ?? []) {
    const a = b.actors.find((x) => x.pen === pen && x.mode !== 'dead')
    if (a) leaders.push({ key: `actor:${a.id}`, at: a.at, pen: pen as number, what: `patroller ${a.kind}` })
    else console.log(`${name}: patroller pen ${pen} has no living actor in the night`)
  }
  const lamps = breachView(state, []).lamps.filter((l) => l.on)
  const colliders = levelColliders(state.level)
  for (const leader of leaders) {
    const coat = viewCoats[leader.key] ?? (leader.pen === null ? undefined : islandCoat.get(leader.pen))
    console.log(`${name}: ${leader.key} (${leader.what}, pen ${leader.pen}) coat on the island ${leader.pen === null ? '-' : (islandCoat.get(leader.pen) ?? '-')}, in the night's view ${viewCoats[leader.key] ?? '-'}`)
    if (coat === undefined) continue
    const lamp = [...lamps].sort((p, q) => Math.hypot(p.at.x - leader.at.x, p.at.z - leader.at.z) - Math.hypot(q.at.x - leader.at.x, q.at.z - leader.at.z))[0]
    const lit = lamp === undefined ? null : { x: lamp.at.x + 2, z: lamp.at.z }
    for (const [light, at] of [['dark', leader.at], ['lamp', lit]] as const) {
      if (at === null) continue
      for (const metres of distances) {
        let eye: { x: number; z: number } | null = null
        for (let i = 0; i < 72 && eye === null; i++) {
          const turn = (2 * Math.PI * i) / 72
          const p = { x: at.x + Math.sin(turn) * metres, z: at.z + Math.cos(turn) * metres }
          const dir = { x: (at.x - p.x) / metres, z: (at.z - p.z) / metres }
          const room = raycast(colliders, p, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, p, { x: -1, z: 0 }, 0.5)
          const wall = raycast(colliders, p, dir, metres - 2, (c) => c.blocksSight)
          if (!room && !wall) eye = p
        }
        if (eye === null) {
          console.log(`  ${leader.key} ${light}: no clear place ${metres} m off`)
          continue
        }
        const far = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z) > 40 && Math.hypot(p.x - eye!.x, p.z - eye!.z) > 40
        const actors = b.actors.map((a) => (`actor:${a.id}` === leader.key ? { ...a, at } : a)).filter((a) => `actor:${a.id}` === leader.key || a.mode === 'dead' || far(a.at))
        const headline = leader.key === 'headline' ? { ...b.headline, at } : b.headline
        const staged = { ...state, breach: { ...b, actors, headline, holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at: eye, yaw: yawToward(eye, at), pitch: 0 } }, _coats: { [leader.key]: coat }, _read: { key: leader.key, coat } }
        const file = join(out, `leader-${name}-${leader.key.replace(':', '')}-${light}-${metres}m.json`)
        writeFileSync(file, JSON.stringify(staged))
        console.log(`  ${file}: ${coat} at ${at.x.toFixed(1)},${at.z.toFixed(1)}${light === 'lamp' ? ` (lamp ${lamp!.key})` : ''}`)
      }
    }
  }
}
