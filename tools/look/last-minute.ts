// Usage: ISLES=/tmp/isles node tools/look/last-minute.ts OUT [--night=1268:sensible:sneak] [--from=5] [--parts=3] [--dry]
// The last minute of a night, from the town's gate to the card, filmed as a player has it (walkFilm.ts). The night is played whole by the real rules by a scripted player on an island as it was built by day, and nothing is put into it by hand: who stands under
// the town's lamp is who lives, and who was heard on the radio or knocked on a pipe is who was. Kept in OUT as night-NAME.json as it was `--from` seconds before he goes through the gate. `--dry`: what comes when, and no film.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { restoreNegativeZero, keepNegativeZero } from '../../src/core/save.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { TOWN_END as T } from '../../src/core/data/townEnd.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { amongFor, manAt, owedOf } from '../../src/core/breach/townRoad.ts'
import { offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { fromGate, pastGate } from '../../src/core/journey/townEnd.ts'
import { cardView } from '../../src/core/view/cardView.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { nextLeg } from '../../src/core/journey/legs.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { root } from '../drive.ts'
import { landed } from '../play/pageNightFrom.ts'
import { keptIsle } from '../play/tunnelDoors.ts'
import { player, type Way } from '../play/waysPlayer.ts'
import { directed, shot } from './walkFilm.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'last-minute'), night = flags.get('night') ?? '1268:sensible:sneak', [seed, builder, way] = night.split(':') as [string, string, Way], name = night.replaceAll(':', '-'), FROM = Number(flags.get('from') ?? 5)

/** The night as it was some seconds before he goes through the town's gate. */
async function played(): Promise<BreachAct> {
  const isle = await keptIsle(Number(seed), builder)
  let act = landed(isle), plays = player(way), stood = { at: act.breach.player.at, since: 0 }, leg = 0, past: BreachAct[] = []
  for (let n = 0; n < 200 * 60 * TICK_HZ; n++, leg++) {
    const r = advanceBreach(act, plays(act, leg - stood.since))
    if (!r.ok || r.state.act !== 'breach') throw new Error('that night was over before he came to the town')
    act = r.state
    if (act.level.road?.town !== undefined) {
      if (act.breach.leaving !== undefined) return past[Math.max(0, past.length - FROM)]!
      if (leg % TICK_HZ === 0) past = [...past.slice(-20), act]
    }
    if (distance(act.breach.player.at, stood.at) > 9) stood = { at: act.breach.player.at, since: leg }
    if (!legOver(act)) continue
    console.log(`${act.journey!.leg.kind === 'area' ? act.journey!.leg.area : 'road'} after ${(n / TICK_HZ / 60).toFixed(1)} minutes: with him ${act.breach.withYou.join(' ')}, fallen ${act.breach.dead.join(' ') || 'nobody'}`)
    ;[act, plays, leg, stood] = [nextLeg(isle, act), player(way), 0, { at: act.breach.player.at, since: 0 }]
    stood = { at: act.breach.player.at, since: 0 }
  }
  throw new Error('he did not come to the town')
}
mkdirSync(out, { recursive: true })
const file = join(out, `night-${name}.json`)
if (!existsSync(file)) writeFileSync(file, JSON.stringify(await played(), keepNegativeZero))
const from = JSON.parse(readFileSync(file, 'utf8'), restoreNegativeZero) as BreachAct, town = from.level.road!.town!, line = town.way.at.map(([x, z]) => ({ x, z })), A = T.among, middle = pastGate(town.gate, A.middle.s, A.middle.side)
const high = (p: Vec2, y: number): Vec2 & { y: number } => ({ ...p, y: groundAt(from.level, p) + y })
const said: string[] = [], names = from.park.detail
let seen = ''
const walk = directed(from, ({ level, breach: b }) => {
  const l = b.leaving, { at } = b.player, { s } = fromGate(town.gate, at)
  // Through the gate on its own line, then down the way.
  if (s < 8) return { looks: high(pastGate(town.gate, s + 14, 0), 1.5), goes: pastGate(town.gate, s + 4, 0) }
  const on = pointAlong(line, offLine(line, at).along + 4).at, men = b.withYou.filter((m) => town.stand[m] !== undefined).map((m) => manAt(town, b, m).at), among = amongFor(b)
  // He goes up to them, stands while they have something for him, looking from one to the next, and goes on between them.
  const owed = owedOf(b), now = owed.findLast((o) => among >= o.at - 0.6), last = owed.at(-1), stays = l?.calls !== undefined && men.length > 0 && (among < 0 || among < (last?.at ?? 0) + 2.5)
  const who = now !== undefined ? manAt(town, b, now.member).at : men.length === 0 ? town.lamp : { x: men.reduce((n, m) => n + m.x, 0) / men.length, z: men.reduce((n, m) => n + m.z, 0) / men.length }
  const near = distance(at, middle) < 1
  return { looks: l?.wakes === undefined && s < 25 ? high(pointAlong(line, offLine(line, at).along + 20).at, 1.2) : stays && distance(at, who) < 30 ? high(who, 1.55) : high(distance(at, town.lamp) < 6 || s > A.middle.s ? pointAlong(line, offLine(line, at).along + 16).at : town.lamp, 1.5), goes: stays && near ? null : stays ? middle : on }
}, (act, tick, i) => {
  const l = act.breach.leaving, now = [l === undefined ? 'before the gate' : 'through', l?.wakes !== undefined ? 'the town wakes' : '', l?.calls !== undefined ? 'they say their names' : '', l?.among !== undefined ? 'he is among them' : '', l?.goes !== undefined ? 'it grows dark' : ''].filter((x) => x !== '').at(-1)!
  if (now !== seen) { seen = now; said.push(`${(i / 30).toFixed(1)} s [${tick}]: ${now}; with him ${act.breach.withYou.map((m) => names.find((d) => d.id === m)?.name).join(', ') || 'nobody'}`) }
}, 7 * 30)
if (walk.over !== undefined) { const v = cardView(walk.over) as { readonly title?: string; readonly lines?: readonly string[]; readonly deaths?: readonly string[]; readonly living?: string }; said.push(`the card: ${[v.title, ...(v.lines ?? []), ...(v.deaths ?? []), v.living].filter(Boolean).join(' | ')}`) }
writeFileSync(join(out, `film-${name}.txt`), [`island ${seed} of ${builder}, ${way}: ${((walk.ticks - 9) / 30).toFixed(1)} s`, ...said, `ends: ${walk.ends}`].join('\n') + '\n')
console.log(readFileSync(join(out, `film-${name}.txt`), 'utf8'))
if (!flags.has('dry')) await shot(walk, out, name, Number(flags.get('parts') ?? 3))
process.exit()
