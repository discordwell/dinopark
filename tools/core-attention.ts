// Usage: node tools/core-attention.ts [--seeds 1-20]
// R150's table: which animal leads each scripted player's night (attention.ts leaderOf on his park at the cut, the
// field ParkState.leader), by species, how often it is the park's largest kind, and how often none leads; then the
// three test parks' leaders.
import { FB_SPECIES } from '../src/core/data/frontBack.ts'
import { attentionOrder, leaderOf } from '../src/core/frontback/attention.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'
import { REFERENCE_PARK_NAMES, parkAtTheCut, referencePark } from '../src/core/testing/referenceParks.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [a, b] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]

console.log(`seeds ${a}-${b}, the park at the cut`)
console.log('player      none  largest  leaders by species (games)')
for (const player of PLAYERS) {
  const by = new Map<string, number>()
  let none = 0, largest = 0, n = 0
  for (let seed = a; seed <= b; seed++) {
    const park = parkAtTheCut(seed, player)
    n++
    const lead = leaderOf(park)
    if (lead === null) { none++; continue }
    const pen = park.pens.find((p) => p.id === lead)!
    by.set(pen.species, (by.get(pen.species) ?? 0) + 1)
    if (FB_SPECIES[pen.species].side >= Math.max(...park.pens.map((p) => FB_SPECIES[p.species].side))) largest++
  }
  console.log(`${player.padEnd(11)} ${String(none).padStart(4)}  ${String(largest).padStart(7)}  ${[...by].sort((x, y) => y[1] - x[1]).map(([s, k]) => `${s} ${k}`).join(', ')}   (${n} games)`)
}
for (const name of REFERENCE_PARK_NAMES) {
  const { park } = referencePark(name)
  const top = attentionOrder(park).slice(0, 3).map((x) => `${park.pens.find((p) => p.id === x.pen)!.species} ${x.weight}`)
  console.log(`test park ${name}: ${top.join(' > ')}`)
}
