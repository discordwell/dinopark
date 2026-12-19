// node load.mjs [park.json ...]: each park's animals, cash and guests at the end of round 3 and at the cut, priced by numbers.json.
import { readFileSync } from 'node:fs'
const here = (p) => new URL(p, import.meta.url)
const numbers = JSON.parse(readFileSync(here('numbers.json'), 'utf8'))
const sp = numbers.species.rows
const files = process.argv.length > 2 ? process.argv.slice(2) : ['follower-1', 'optimiser-7', 'careful-11'].map((n) => here(`../parks/${n}.json`))
for (const file of files) {
  const park = JSON.parse(readFileSync(file, 'utf8'))
  const met = park.game.rounds.map((r) => `${r.round}:${r.outcome ?? 'open'}${r.metDay === null ? '' : `@${r.metDay}`}`).join(' ')
  console.log(`${park.name}: rounds (outcome@day met) ${met}; the cut by ${park.game.cut.by} on build day ${park.game.cut.day}, N ${park.game.cut.wait}`)
  for (const when of ['end3', 'cut']) {
    const s = park[when], a = s.animals
    const kinds = Object.entries(a.bySpecies).map(([id, x]) => `${x.heads} ${id}`).join(', ')
    const paid = Object.entries(a.bySpecies).reduce((m, [id, x]) => m + x.pens * sp[id].priceM, 0)
    const large = Object.entries(a.bySpecies).filter(([id]) => sp[id].marks.large).reduce((n, [, x]) => n + x.heads, 0)
    console.log(`  ${when}: round ${s.round} (${s.party}), day ${s.day}, $${s.cashM}M, ${s.guests} guests a day against ${s.ask} (${s.counted} counted), $${s.takingsM}M in and $${s.upkeepM}M out a day`)
    console.log(`    ${a.all} animals in ${a.pens} pens: ${a.hunters} hunters, ${a.raptors} raptors (${a.raptorsOutAtNight} out at night), ${large} large by R145: ${kinds}; bought for $${paid}M, sold for $${paid * numbers.move.sellShare}M`)
  }
}
