// node load.mjs [park.json ...]: each park's animals, free land and cash at the end of round 3, at the cut and at the end of round 6, priced by rounds.json.
import { readFileSync } from 'node:fs'
const here = (p) => new URL(p, import.meta.url)
const rounds = JSON.parse(readFileSync(here('rounds.json'), 'utf8'))
const price = rounds.species.rows
const files = process.argv.length > 2 ? process.argv.slice(2) : ['follower-1', 'optimiser-7', 'careful-11'].map((n) => here(`../parks/${n}.json`))
for (const file of files) {
  const park = JSON.parse(readFileSync(file, 'utf8'))
  console.log(`${park.name}: the cut came by ${park.game.cut.by} on day ${park.game.cut.day}; rounds 1-6 ${park.game.rounds.map((r) => r.outcome).join(', ')}`)
  for (const when of ['end3', 'cut', 'end6']) {
    const s = park[when]
    if (!s) { console.log(`  ${when}: none (the cut came at the bell)`); continue }
    const a = s.animals
    const kinds = Object.entries(a.bySpecies).map(([id, x]) => `${x.heads} ${id}`).join(', ')
    const paid = Object.values(a.bySpecies).length && Object.entries(a.bySpecies).reduce((m, [id, x]) => m + x.pens * price[id].priceM, 0)
    const land = s.land.parcels.map((p) => `${p.round}:${p.usable}${p.openColumns ? '' : '(shut)'}`).join(' ')
    console.log(`  ${when}: round ${s.round} day ${s.day}, $${s.cashM}M (raptor pens it buys at $${price.velociraptor.priceM}M: ${Math.floor(s.cashM / price.velociraptor.priceM)}), ${s.counted} of ${s.ask} guests counted`)
    console.log(`    ${a.all} animals, ${a.hunters} hunters, ${a.raptors} raptors (05 counts ${a.night05?.own ?? '-'} at night): ${kinds}; their animals cost $${paid}M`)
    console.log(`    free cells by parcel ${land}; ${s.land.usable} open to build on, the largest free square ${s.land.largestSquare.side} by ${s.land.largestSquare.side}, block ${s.land.largestRect.w} by ${s.land.largestRect.h}`)
  }
}
