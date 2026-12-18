// Usage: node tools/core-trace.ts <seed> <follower|optimiser|careful> [--map] [--night all|none|stop]
// Plays one game of the builder's new core and prints every click and day, then the park as text.
// At the Ice Age's cut (04 8) the night breaks every pen ('all', the default: today's night opens nearly
// all), none ('none'), or the game stops there ('stop').
import { FB_SPECIES } from '../src/core/data/frontBack.ts'
import { reading } from '../src/core/frontback/hand.ts'
import { H, KIND, W, type FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'

const seed = Number(process.argv[2] ?? 1)
const player = (process.argv[3] ?? 'follower') as PlayerName

const LETTER: Record<string, string> = {
  gallimimus: 'g', stegosaurus: 's', triceratops: 't', diplodocus: 'D', dilophosaurus: 'd', velociraptor: 'r', tyrannosaurus: 'T',
  visitorCenter: 'V', lab: 'L', yard: 'Y', station: 'S', control: 'C', shelter: 'H',
}

export function drawPark(park: FbPark): string {
  const rows: string[] = []
  const r = reading(park)
  const fronts = new Map(r.pens.map((p) => [p.pen.corner, p]))
  for (let y = 0; y < H; y++) {
    let row = ''
    for (let x = 0; x < W; x++) {
      const c = y * W + x, k = park.kind[c]!
      if (k === KIND.path) row += '='
      else if (k === KIND.lane) row += '-'
      else if (k === KIND.under) row += '+'
      else if (k === KIND.pen) {
        const pen = park.pens.find((p) => p.id === park.owner[c])!
        row += fronts.get(c) ? String(fronts.get(c)!.stars) : LETTER[pen.species]
      } else if (k === KIND.building) {
        const b = park.buildings.find((p) => p.id === park.owner[c])!
        row += b.armoury ? 'A' : LETTER[b.kind]
      } else if (k === KIND.plot) row += 'P'
      else row += park.terrain[c] === 'water' ? '~' : park.terrain[c] === 'ridge' ? '^' : park.terrain[c] === 'forest' ? '"' : '.'
    }
    rows.push(row)
  }
  return rows.join('\n')
}

const mode = process.argv.includes('--night') ? process.argv[process.argv.indexOf('--night') + 1] : 'all'
const night = mode === 'stop' ? undefined : (park: FbPark) => {
  const broken = mode === 'none' ? [] : park.pens.map((p) => p.id)
  const a = park.attack!
  console.log(`  THE CUT (${a.by}) day ${a.day}: parts ${a.parts} of N ${a.wait} (${a.security.join(', ') || 'no security done well'}), ${park.pens.length} pens; the night breaks ${broken.length}; morning`)
  return { ending: 'contain' as const, broken, fallen: [] }
}
const g = playGame(seed, player, (before, action, after) => {
  const d = reading(after).guests - reading(before).guests
  console.log(`  r${before.round} d${before.day + 1} ${JSON.stringify(action)} $${(before.cashM - after.cashM).toFixed(1)} guests ${d >= 0 ? '+' : ''}${d} -> ${reading(after).guests}`)
}, { night })
let i = 0
for (const d of g.days) {
  const ph = g.phases[i++]!
  console.log(`day ${d.day} r${ph.round} clicks ${ph.clicks}${ph.stuck ? ' STUCK' : ''}${ph.noFit ? ' nofit' : ''} guests ${d.guests} counted ${d.counted} +$${d.takingsM.toFixed(1)} -$${d.upkeepM.toFixed(1)} breakouts ${d.breakouts.map((b) => `${b.pen}:${b.steps}st $${b.billM.toFixed(1)}`).join(' ')} -> ${d.verdict}`)
}
const r = reading(g.park)
console.log(`end: round ${g.park.round}${g.park.over ? ' after the bell' : ''} attack ${JSON.stringify(g.park.attack)} cash ${g.park.cashM.toFixed(1)} guests ${r.guests} breaches ${r.breaches.join(',')} refused ${g.refused}`)
for (const p of r.pens) console.log(`  pen ${p.pen.id} ${p.pen.species} ${p.pen.name} stars ${p.stars} lack ${p.lack} steps ${p.keeperSteps} reach ${FB_SPECIES[p.pen.species].reach} guests ${p.guests} scenes ${p.scenes.join(',')}`)
if (process.argv.includes('--map')) console.log(drawPark(g.park))
