// Usage: node tools/keep-old.ts
// A game of today's in each of its parts, as today writes it, put with those of the versions before it (src/core/keep/old/): what
// src/core/keep/old.test.ts opens for as long as the game lives. Run it when that test says a shape has changed, before the change goes out:
// the next one is then tried on a game with yours in it.
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import type { BreachAct } from '../src/contract/game.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { bigNow, chairIn } from '../src/core/areas/bigOne.ts'
import { dueOut } from '../src/core/areas/escapes.ts'
import { cutArea } from '../src/core/areas/night.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { actOn, enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../src/core/areas/run.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { CELL_WORLD_METRES } from '../src/core/data/scale.ts'
import { xOf, yOf } from '../src/core/frontback/park.ts'
import { SH, SW, middleOf, refusedAt } from '../src/core/frontback/pieces.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import { encodeIsle } from '../src/core/keep/isleKeep.ts'
import { encodeNight } from '../src/core/keep/nightKeep.ts'
import { factsOfIsle, factsOfNight, factsOfZoo, shapesNow, type Kept, type OldGame } from '../src/core/keep/old.ts'
import { keepZoo, zooOf } from '../src/core/keep/zooKeep.ts'
import { DAY_TICKS } from '../src/core/running/clock.ts'
import { playRunning } from '../src/core/running/play.ts'
import { FRESH_SNEAK, nextSneakStep } from '../src/core/scripted/sneakBot.ts'
import { withFar } from './areas/farOn.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { encodeGame } from '../src/game/app/gameSave.ts'

const SEED = 5
const zoo = playRunning(SEED, 'careful', { keepers: 'tunnel', leaves: true, lines: 'good', coasters: 'good' })
const zooAt = (n: number, fight?: Parameters<typeof keepZoo>[0]['fight']): Kept => {
  const entries = zoo.entries.slice(0, n), z = { ...zooOf({ seed: SEED, endsAt: 3, entries, tick: entries.at(-1)!.tick + 200 }), fight }
  return { save: encodeGame({ at: 'zoo', zoo: keepZoo(z) }, 0), facts: factsOfZoo(z.run) }
}
const FIGHT = { orders: [{ tick: 20, order: { kind: 'send', unit: 0, aim: { beast: 0 } } }], tick: 50 } as const
const isleAt = (run: IsleRun, fight?: typeof FIGHT): Kept => ({ save: encodeGame({ at: 'island', isle: encodeIsle({ run, fight }, 0) }, 0), facts: factsOfIsle(run) })
/** `far`: with a gondola from zone to zone. */
const islandOn = (days: number, far = false): IsleRun => { const { isle } = playIsle(SEED, landingZoo(SEED), 'squares', days, { keepers: 'tunnel', breeds: 'goal', host: true }), has = far ? withFar(isle).isle : isle; if (far && !has.far?.length) throw new Error('no gondola from zone to zone'); return startIsle(has) }

const noon = islandOn(12, true)
actOn(noon, { do: 'spotters', area: 'landing', resort: noon.isle.areas[0]!.resorts.find((r) => r.given)!.id, on: true })
for (let i = 0; i < DAY_TICKS - 150; i++) tickIsle(noon)
// R439: a swing by the square of walk most people have come over that day, and the next noon a child on it, or waiting for it, as the game is put away.
{
  const walked = [...noon.walks].flatMap(([id, { run }]) => [...run.passed].map((n, cell) => ({ id, cell, n }))).sort((a, b) => b.n - a.n)[0]!, { id, site } = noon.isle.areas.find((a) => a.id === walked.id)!
  const way = { x: (xOf(walked.cell) + 0.5) * CELL_WORLD_METRES, z: (yOf(walked.cell) + 0.5) * CELL_WORLD_METRES }
  // The scripted player owes the bank at that hour, and a swing is not lent on.
  noon.isle = { ...noon.isle, cashM: Math.max(5, noon.isle.cashM) }
  // And beside it a telescope, built for one with something of his own to do (data/folk.ts): the first of its kind is written down.
  for (const kind of ['swing', 'telescope'] as const) {
    const far = (spot: number): number => { const m = middleOf({ kind, spot, turn: 'south' }); return Math.hypot(m.x - way.x, m.z - way.z) }
    const spots = Array.from({ length: SW * SH }, (_, spot) => spot).filter((spot) => refusedAt(site, { kind, spot, turn: 'south' }) === null).sort((a, b) => far(a) - far(b) || a - b)
    if (!spots.some((spot) => actOn(noon, { do: 'site', area: id, action: { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: 2 }] } }).ok)) throw new Error(`no room for a ${kind}`)
  }
}
const atPlay = (): boolean => [...noon.walks.values()].some(({ run }) => run.parties.some((p) => p.play))
for (let i = 0; i < 650 || !atPlay(); i++) { if (i > 950 + 2 * DAY_TICKS) throw new Error('no child came by the swing'); tickIsle(noon) }
const loose = islandOn(6)
while (!loose.escape) { tickIsle(loose); const due = dueOut(loose); if (due) enterIsle(loose, { tick: loose.tick, kind: 'out', ...due }) }
const evening = ((r) => startIsle({ ...r.isle, outs: 1, big: { on: r.isle.day + 1, came: null }, lastOver: r.isle.day * DAY_TICKS }))(islandOn(16, true))
while (!evening.cut) { tickIsle(evening); if (bigNow(evening)) enterIsle(evening, { tick: evening.tick, kind: 'big' }) }
while (isleRuns(evening)) tickIsle(evening)
const { act: cut, park } = cutArea(evening.isle, chairIn(evening.isle))!
let night: BreachAct = withOneNight(cut, { built: park }), mind = FRESH_SNEAK
for (let i = 0; i < 180 * 30; i++) {
  const step = nextSneakStep(night, NIGHT_PLAYERS.firstTimer, mind), next = advanceBreach(night, step.input)
  mind = step.mind
  if (!next.ok || next.state.act !== 'breach') throw new Error('the night was over in three minutes')
  night = next.state
}

const game: OldGame = {
  shapes: shapesNow,
  parts: {
    zoo: zooAt(Math.floor(zoo.entries.length * 0.55)),
    closing: zooAt(zoo.entries.findIndex((e) => e.kind === 'offer') + 1),
    escape: zooAt(zoo.entries.findIndex((e) => e.kind === 'out') + 1, FIGHT),
    island: isleAt(noon),
    islandEscape: isleAt(loose, FIGHT),
    night: { save: encodeGame({ at: 'night', isle: encodeIsle({ run: evening }, 0), night: encodeNight(night, 0) }, 0), facts: factsOfNight(night.breach) },
  },
}
const dir = new URL('../src/core/keep/old/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL(`${shapesNow}.json.gz`, dir), gzipSync(JSON.stringify(game), { level: 9 }))
console.log(`src/core/keep/old/${shapesNow}.json.gz`)
