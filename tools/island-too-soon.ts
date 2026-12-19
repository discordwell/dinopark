// Usage: node tools/island-too-soon.ts
// R161 (1d): raptors dropped too soon. On four lands, a dozen gallimimus at month 0 and six raptors dropped k months
// later, the keep off. Per k: the prey at the drop; the red heads the sign shows at the drop; the first month a red head
// shows, nobody touching the zone (as the sign is built: 0 is the drop); the outcome when the player does what the
// assistant teaches (the keep at the suggestion from the first red head, nothing else), 24 months on, and whether the
// pack crashed (starved to half a peak of 8 or more); and what the sign's "too soon" says at the drop (herd.ts
// starvesIn: the month a raptor first starves under that teaching, '-' for none within SIGN.ahead). Then whether a red
// head looked ahead a fixed number of months could tell the drops that crash or starve from those that hold.
import { SIGN, type IslandTerrain } from '../src/core/data/island.ts'
import { herdStep, redOf, starvesIn, suggestedKeep } from '../src/core/island/herd.ts'
import type { OurZone } from '../src/core/island/state.ts'

const zoneOf = (terrain: IslandTerrain, fields: number, prey: number, raptors: number, keep: number | null): OurZone => ({
  x: 0, y: 0, terrain, fromTown: 9, people: 0, priceM: 0, land: 'ours', use: { setting: 'tours', track: true, keep },
  herd: prey > 0 ? { kind: 'gallimimus', n: prey } : null, pack: raptors > 0 ? { kind: 'velociraptor', n: raptors } : null, pens: [],
  fields: (fields === 2 ? [{ planted: -99 }, { planted: -99 }] : []) as OurZone['fields'],
  buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
  attention: { zone: 0, herd: 0, pack: 0 }, toursSince: 0, peak: 0, crashes: 0,
})
const keepOf = (z: OurZone): number | null => (z.use.setting === 'tours' ? z.use.keep : null)
const step = (z: OurZone): OurZone => {
  const n = herdStep(z, 0)
  const keep = keepOf(z)
  const h = keep !== null ? Math.min(n.hunters, keep) : n.hunters
  return { ...z, herd: n.prey > 0 ? { kind: 'gallimimus', n: n.prey } : null, pack: h > 0 ? { kind: 'velociraptor', n: h } : null }
}
const redAt = (z: OurZone): number => { let x = z; for (let h = 0; h <= 12; h++) { if (redOf(x, 0) > 0) return h; x = step(x) } return Infinity }

interface Row { land: string; k: number; prey: number; redNow: number; redFirst: number; out: string; bad: boolean; soon: number | null }
const rows: Row[] = []
for (const [terrain, fields] of [['grass', 0], ['grass', 2], ['forest', 2], ['scrub', 2]] as const) {
  for (let k = 0; k <= 6; k++) {
    let z = zoneOf(terrain, fields, 12, 0, null)
    for (let m = 0; m < k; m++) z = step(z)
    z = { ...z, pack: { kind: 'velociraptor', n: 6 } }
    let t = z
    let peak = 6
    let crashed = false
    let starved = false
    for (let m = 0; m < 24; m++) {
      if (keepOf(t) === null && redOf(t, 0) > 0) t = { ...t, use: { setting: 'tours', track: true, keep: suggestedKeep(t, 0) } }
      const n = herdStep(t, 0)
      starved ||= n.starved > 0
      t = step(t)
      const after = t.pack?.n ?? 0
      peak = Math.max(peak, after)
      if (n.starved > 0 && peak >= 8 && after <= peak / 2) crashed = true
    }
    rows.push({ land: `${terrain}${fields ? '+2' : ''}`, k, prey: z.herd?.n ?? 0, redNow: redOf(z, 0), redFirst: redAt(z), out: `${t.herd?.n ?? 0}/${t.pack?.n ?? 0}${crashed ? ' crash' : ''}`, bad: crashed || starved, soon: starvesIn(z, 0) })
  }
}
console.log(['land', 'k', 'prey at drop', 'red at drop', 'first red (months)', 'taught, +24: prey/pack', 'starved or crashed', `sign's too soon (within ${SIGN.ahead})`].join('\t'))
for (const r of rows) console.log([r.land, r.k, r.prey, r.redNow, r.redFirst, r.out, r.bad ? 'yes' : 'no', r.soon ?? '-'].join('\t'))
const agree = rows.filter((r) => r.bad === (r.soon !== null)).length
console.log(`\nthe sign's too soon at the drop agrees with the outcome on ${agree} of ${rows.length} drops; the latest a too-soon drop starved: ${Math.max(...rows.filter((r) => r.soon !== null).map((r) => r.soon!))} months after the drop`)
for (let h = 0; h <= 4; h++) {
  const flagged = rows.filter((r) => r.redFirst <= h)
  console.log(`  a red head looked ahead ${h} month(s) shows at the drop on ${flagged.length}: ${flagged.filter((r) => r.bad).length} that starve or crash, ${flagged.filter((r) => !r.bad).length} that hold; misses ${rows.filter((r) => r.bad && r.redFirst > h).length} that starve or crash`)
}
