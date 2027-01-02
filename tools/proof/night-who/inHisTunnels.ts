// What happens in a tunnel, in his own ones (breach/hisWays.ts), for the eye: node tools/proof/night-who/inHisTunnels.ts OUTDIR [1268] [sensible]
// He stands in the longest straight stretch under the landing, a few metres before the place; the thing is put there by hand, for a night has one or two of them. Writes his-WHAT.json for `?state=`. ISLES: the folder the islands are kept in.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../../src/contract/game.ts'
import type { Tick } from '../../../src/contract/ids.ts'
import { hisWays, wallBeside } from '../../../src/core/breach/hisWays.ts'
import { alongTunnel, tunnelMetres } from '../../../src/core/breach/tunnelHappens.ts'
import { KNOCKER } from '../../../src/core/data/unasked.ts'
import { floorBelow } from '../../../src/core/land/place/below.ts'
import { keepNegativeZero } from '../../../src/core/save.ts'
import { landed } from '../../play/pageNightFrom.ts'
import { keptIsle } from '../../play/tunnelDoors.ts'

const [out = 'dist/look-states', seed = '1268', builder = 'sensible'] = process.argv.slice(2), act = landed(await keptIsle(Number(seed), builder)), { level, breach: b } = act, ways = hisWays(level), way = ways.reduce((best, h, k) => (tunnelMetres(h) > tunnelMetres(ways[best]!) ? k : best), 0), h = ways[way]!
mkdirSync(out, { recursive: true })
for (const what of ['steam', 'speaker', 'phone', 'knock'] as const) {
  const side = (m: number): boolean => { const q = alongTunnel(h, m), s = { x: -q.dir.z, z: q.dir.x }; return wallBeside(level.land!.below!, q.at, what === 'knock' ? s : { x: -s.x, z: -s.z }) }
  const at = Array.from({ length: 80 }, (_, k) => 30 + k).find((m) => side(what === 'knock' ? m - KNOCKER.behind : m))!, stands = what === 'knock' ? at - KNOCKER.behind - 3 : at - 4, p = alongTunnel(h, stands), q = alongTunnel(h, what === 'knock' ? at - KNOCKER.behind : at), s = { x: -q.dir.z, z: q.dir.x }, to = what === 'knock' ? 1 : -1, look = { x: q.at.x + s.x * to, z: q.at.z + s.z * to }
  const tick = 3000 as Tick, state: BreachAct = { ...act, breach: { ...b, tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })),
    rooms: { ...b.rooms!, his: { been: [way], things: [{ way, what, metres: at, out: true, since: (tick - (what === 'knock' ? 330 : 20)) as Tick }] } },
    player: { ...b.player, at: p.at, feet: floorBelow(level.land!.below, p.at.x, p.at.z)!, yaw: Math.atan2(-(look.x - p.at.x), -(look.z - p.at.z)), pitch: 0, inside: null, underground: null } } }
  writeFileSync(join(out, `his-${what}.json`), JSON.stringify(state, keepNegativeZero))
  console.log(`${what}: ${at} m along a stretch of ${tunnelMetres(h).toFixed(0)}`)
}
process.exit()
