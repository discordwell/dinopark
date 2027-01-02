// Usage: node tools/look/comes-film.ts OUT --night=6/20/0.0.0.0.0.0 --name=large [--player=squares] [--keep=DIR] [--parts=3] [--states=310,315] [--dry]
// The animal that comes along its fence (R381), filmed as a player has it: he comes up the road at a walk, looks over to the fence, goes by with it beside him, and looks back once. The walk is directed here by the game's own rules and its
// own reading of keys and mouse, and written down as a take of tools/film/film.ts, which plays it on the built page and films it; the page must end where the rules here did, or the film is of something else, and it says so. Nobody hunts on
// that road. Into OUT: film-NAME.mp4, with the game's sound, and film-NAME.txt, a line for each half second: where he is, where it is and what it does, how fast it went and how fast it turned. `--dry`: that alone. `--states`: the night as it stands at those ticks, into dist/look-states/film-NAME-TICK.json, to
// look at one picture of the film on the page.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { metresOf, offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { inGateFrame } from '../../src/core/journey/shutGates.ts'
import { root } from '../drive.ts'
import { roadOf } from './comesRoad.ts'
import { directed, plain, shot } from './walkFilm.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'comes-film'), name = flags.get('name') ?? 'one'
/** Metres before the gate, along it, where he begins and where the film ends. */
const FROM = 57, TO = -31
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

const road = roadOf(flags.get('night')!, { player: flags.get('player'), keep: flags.get('keep'), before: FROM, hunters: 'gone' }), { gate } = road, line = road.act.level.road!.lines[gate.arm]!, tall = assetSpec(SPECIES[gate.dear!.species].asset).size[1]
const x = (p: Vec2): number => inGateFrame(gate, p).x * gate.from
const log: string[] = [], stills = (flags.get('states') ?? '').split(',').map(Number)
let was = road.act.breach.dears?.[0], [went, turned, most] = [0, 0, 0], looksAt: Vec2 | undefined
const walk = directed(road.act, ({ level, breach: b }) => {
  const { at } = b.player, d = b.dears?.[0], far = x(at)
  if (far < TO) return null
  // Along the road, but over to the fence as he comes up to it, at the animal while it is beside him in the open, and back once.
  const s = offLine(line, at).along, ahead = pointAlong(line, Math.min(metresOf(line), s + 14)).at, open = d !== undefined && Math.abs(x(d.at)) > 12
  looksAt = open && ((far < 47 && far > 40) || (far < 34 && far > 11) || (far < -19 && far > -27)) ? d.at : undefined
  const to = looksAt ?? ahead
  return { looks: { ...to, y: groundAt(level, to) + (looksAt === undefined ? 1.3 : tall * 0.5) }, goes: pointAlong(line, Math.min(metresOf(line), s + 4)).at }
}, (act, tick, i) => {
  const { at } = act.breach.player
  if (stills.includes(tick)) { mkdirSync(join(root, 'dist', 'look-states'), { recursive: true }); writeFileSync(join(root, 'dist', 'look-states', `film-${name}-${tick}.json`), JSON.stringify(act, plain)) }
  const now = act.breach.dears?.[0]
  if (now !== undefined && was !== undefined) { went += Math.hypot(now.at.x - was.at.x, now.at.z - was.at.z); const t = Math.abs(wrap(now.facing - was.facing)); turned += t; most = Math.max(most, t * 30) }
  was = now
  if (i % 15 === 14) {
    const g = now === undefined ? undefined : inGateFrame(gate, now.at), him = now === undefined ? 0 : Math.abs(wrap(Math.atan2(at.x - now.at.x, at.z - now.at.z) - now.facing))
    log.push(`${(i / 30).toFixed(1)} s [${tick}]: he ${x(at).toFixed(1)} m before the gate, ${looksAt === undefined ? 'looks along the road' : 'looks at it'}; ${g === undefined ? 'nobody' : `it ${now!.does} at ${(g.x * gate.from).toFixed(1)}, ${g.z.toFixed(1)}, ${(went * 2).toFixed(1)} m/s, turned ${((turned * 180) / Math.PI).toFixed(0)} deg, at most ${((most * 180) / Math.PI).toFixed(0)} a second, ${((him * 180) / Math.PI).toFixed(0)} deg off him`}`)
    ;[went, turned, most] = [0, 0, 0]
  }
})
mkdirSync(out, { recursive: true })
writeFileSync(join(out, `film-${name}.txt`), [`${road.name}: ${gate.area}, ${gate.dear!.name}, ${gate.dear!.species}; ticks 9 to ${walk.ticks}, ${((walk.ticks - 9) / 30).toFixed(1)} s`, ...log, `ends: ${walk.ends}`].join('\n') + '\n')
console.log(readFileSync(join(out, `film-${name}.txt`), 'utf8'))
if (!flags.has('dry')) await shot(walk, out, name, Number(flags.get('parts') ?? 3))
process.exit()
