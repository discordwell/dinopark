// Usage: node tools/way-rings.ts [built parks, default WAY_PARKS.built] [--rows] [--metres=50]
// The coordinating session's ruling J (2026-12-21, R203): for every ring the paper draws (the airfield, the town's gate,
// each sensor), on the reference parks and the built ones, the share of the open ground inside the ring (PLACE_SIGNS.ringMetres
// round its sign) from which its sign is in sight (nothing that stops sight between, within reading distance) and from
// which it is read (also in front of a face, no more than offSquareDegrees off square-on); per kind the least, the tenth
// percentile, the median and the five worst parks. `--rows` prints a line a ring; `--metres` measures a ring that wide in
// place of PLACE_SIGNS.ringMetres (50: the ring as the paper drew it before R203). src/core/breach/ringSight.ts.
import { ringSight } from '../src/core/breach/ringSight.ts'
import { WAY_PARKS } from '../src/core/data/mapNight.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'

const args = process.argv.slice(2)
const count = Number(args.find((a) => !a.startsWith('--')) ?? WAY_PARKS.built)
const rows = args.includes('--rows')
const metres = args.find((a) => a.startsWith('--metres='))?.split('=')[1]
const kinds = new Map<string, { park: string; open: number; inSight: number; read: number }[]>()
for (const p of wayParks(count)) {
  const way = p.act.level.way!
  for (const sign of way.signs ?? []) {
    const r = ringSight(p.act.level, way, sign, 2, metres === undefined ? undefined : Number(metres))
    const kind = sign.place
    const list = kinds.get(kind) ?? []
    list.push({ park: `${p.name}${sign.job === undefined ? '' : ` job ${sign.job}`}`, ...r })
    kinds.set(kind, list)
    if (rows) console.log([p.name.padEnd(13), kind.padEnd(8), `${sign.job ?? ''}`.padEnd(3), `open ${r.open}`.padEnd(9), `in sight ${(r.inSight / r.open).toFixed(3)}`, `read ${(r.read / r.open).toFixed(3)}`].join(' '))
  }
}
const pct = (xs: number[], q: number): number => xs[Math.min(xs.length - 1, Math.floor(q * xs.length))]!
for (const [kind, list] of kinds) {
  for (const by of ['inSight', 'read'] as const) {
    const shares = list.map((r) => r[by] / r.open).sort((a, b) => a - b)
    const worst = [...list].sort((a, b) => a[by] / a.open - b[by] / b.open || (a.park < b.park ? -1 : 1)).slice(0, 5)
    console.log(`${kind.padEnd(8)} ${by.padEnd(8)} rings ${list.length}: least ${shares[0]!.toFixed(3)}, p10 ${pct(shares, 0.1).toFixed(3)}, median ${pct(shares, 0.5).toFixed(3)}; worst ${worst.map((w) => `${w.park} ${(w[by] / w.open).toFixed(2)}`).join(', ')}`)
  }
}
