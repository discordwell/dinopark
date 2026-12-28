// Prints a zone as the rules hold it, a character a cell, as it is bought: node tools/areas/show.ts [seed] [kind]
import { landIsle } from '../../src/core/areas/acts.ts'
import { KINDS, heartOf, type Kind } from '../../src/core/data/areas.ts'
import { H, KIND, W, cellOf } from '../../src/core/frontback/park.ts'
import { shadeOf } from '../../src/core/areas/net.ts'
import { NOT_HIS, PIECE_ID } from '../../src/core/areas/site.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { withKind } from '../../src/core/testing/isleWith.ts'

export function drawArea(area: Area): string {
  const rows: string[] = []
  for (let y = 0; y < H; y++) {
    let row = ''
    for (let x = 0; x < W; x++) {
      const c = cellOf(x, y), k = area.site.kind[c]!, t = area.site.terrain[c]!, o = area.site.owner[c]!
      const ground = { open: '.', forest: 'f', water: '~', ridge: '^' }[t]
      const resort = area.resorts.some((r) => r.id === o), sky = area.sky, dark = sky ? shadeOf(area)[c] : 0
      if (o === NOT_HIS) { row += ' '; continue }
      if (sky?.masts.includes(c)) { row += 'M'; continue }
      if (sky?.lookouts.some((l) => l.id === o)) { row += 'L'; continue }
      if (dark && k === KIND.free) { row += t === 'open' ? ':' : t === 'ridge' ? 'n' : ground; continue }
      row += area.ride?.includes(c) ? (k === KIND.free ? 'o' : '%')
        : k === KIND.free ? ground : k === KIND.path ? '+' : k === KIND.lane ? '=' : k === KIND.under ? '#'
          : k === KIND.building ? (o >= PIECE_ID ? heartOf(area).pieces[o - PIECE_ID]!.what[0]!.toUpperCase() : resort ? 'R' : { visitorCenter: 'V', lab: 'K', control: 'C', yard: 'Y', station: 'S', shelter: 'H' }[area.site.buildings.find((b) => b.id === o)!.kind])
            : area.ranges.some((r) => r.id === o) ? (t === 'open' ? ',' : t === 'forest' ? 'F' : 'w') : (area.site.pens.find((p) => p.id === o)?.name[0]?.toLowerCase() ?? '?')
    }
    rows.push(row)
  }
  return rows.join('\n')
}

if (import.meta.main) {
  const seed = Number(process.argv[2] ?? 1), one = process.argv[3] as Kind | undefined
  for (const kind of one ? [one] : KINDS) {
    const isle = landIsle(seed, { cashM: 900, crates: [] }), area = kind === 'landing' ? isle.areas[0]! : withKind(isle, kind, 0).area
    console.log(`${area.id}, island ${seed}\n${drawArea(area)}\n`)
  }
}
