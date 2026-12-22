// Usage: node tools/way-rings.ts [built parks, default WAY_PARKS.built] [--rows] [--metres=50]
// The coordinating session's ruling J (2026-12-21, R203): for every ring the paper draws (the airfield, the town's gate,
// each sensor), on the reference parks and the built ones, the share of the open ground inside the ring (PLACE_SIGNS.ringMetres
// round its sign) from which its sign is in sight (nothing that stops sight between, within reading distance) and from
// which it is read (also in front of a face, no more than offSquareDegrees off square-on); per kind the least, the tenth
// percentile, the median and the five worst parks. `--rows` prints a line a ring; `--metres` measures a ring that wide in
// place of PLACE_SIGNS.ringMetres (50: the ring as the paper drew it before R203). src/core/breach/ringSight.ts.
// `--lamps` (R227, 2026-12-22): instead, of each ring's points that read its sign by the rules, the share from which a lamp's
// or a banner's post, drawn as the night draws it (its banner, its lantern), stands across the word on every face read from
// there; the rules' sight passes a post, so nothing else counts it. `--banners`: with a banner on every one, as before R227.
import { ringPoints, ringSight, signFaces, signRead } from '../src/core/breach/ringSight.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { WALK_LAMP } from '../src/core/data/look.ts'
import { PLACE_SIGNS, WAY_PARKS, WORDS_CLEAR } from '../src/core/data/mapNight.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { breachScenery, breachView } from '../src/core/view/firstPersonView.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'

const args = process.argv.slice(2)
const count = Number(args.find((a) => !a.startsWith('--')) ?? WAY_PARKS.built)
const rows = args.includes('--rows')
const metres = args.find((a) => a.startsWith('--metres='))?.split('=')[1]
/** Whether the disc `half` wide at `at`, `foot` to `top` metres up, covers part of a letter at `to` from the eye at `from`. */
const across = (from: Vec2, to: Vec2, letters: number, at: Vec2, [half, foot, top]: readonly [number, number, number]): boolean => {
  const d = distance(from, to)
  const [dx, dz] = [(to.x - from.x) / d, (to.z - from.z) / d]
  const [x, z] = [at.x - from.x, at.z - from.z]
  const along = x * dx + z * dz
  if (along <= 0 || along >= d || Math.abs(x * dz - z * dx) >= half) return false
  const up = (y: number): number => PLAYER.eyeHeight + ((y - PLAYER.eyeHeight) * along) / d
  return up(letters) < top && up(letters + PLACE_SIGNS.board.capMetres) > foot
}
if (args.includes('--lamps')) {
  const by = new Map<string, { park: string; share: number; lamps: string[] }[]>()
  for (const p of wayParks(count)) {
    const { level, park, risk } = p.act
    const way = level.way!
    const posts = [...breachView(p.act, []).entities, ...breachScenery(level, park, risk).entities].filter((e) => e.asset === 'prop.lamp')
    for (const sign of way.signs ?? []) {
      const read = ringPoints(level, way, sign).filter((q) => signRead(level, way, sign, q))
      const seen = new Set<string>()
      const hidden = read.filter((q) => signFaces(way, sign).filter((f) => distance(q, f.middle) <= PLACE_SIGNS.readMetres && (q.x - f.middle.x) * -Math.sin(f.yaw) + (q.z - f.middle.z) * -Math.cos(f.yaw) > 0).every((f) => {
        const before = posts.find((e) => WORDS_CLEAR.parts[e.variant === WALK_LAMP.bare && !args.includes('--banners') ? 'prop.lamp bare' : 'prop.lamp']!.some((part) => [f.middle, ...f.ends].some((to) => across(q, to, f.foot, e.at, part))))
        if (before) seen.add(before.key)
        return before !== undefined
      }))
      by.set(sign.place, [...(by.get(sign.place) ?? []), { park: `${p.name}${sign.job === undefined ? '' : ` job ${sign.job}`}`, share: hidden.length / Math.max(1, read.length), lamps: [...seen] }])
    }
  }
  for (const [kind, list] of by) {
    const worst = [...list].sort((a, b) => b.share - a.share)
    console.log(`${kind.padEnd(8)} rings ${list.length}: a lamp or a banner across the word from ${worst.filter((r) => r.share > 0).length} of them; median ${(worst[Math.floor(list.length / 2)]!.share * 100).toFixed(1)}%, most ${worst.slice(0, 6).map((r) => `${r.park} ${(r.share * 100).toFixed(1)}% (${r.lamps.join(' ')})`).join(', ')}`)
  }
  process.exit(0)
}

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
