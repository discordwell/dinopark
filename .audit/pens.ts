// node .audit/pens.ts <seed>... : every pen of each area of the night as the night has it: what he did for its animal by day, how it is held tonight, where its animal is
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { areaOf } from '../src/core/areas/state.ts'
import { kinOf } from '../src/core/areas/bred.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { penGround } from '../src/core/breach/roomPlace.ts'

for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, journey = startJourney(isle)
  journey.areas.forEach((area, k) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { level, breach } = layLeg(isle, { ...journey, seen: journey.areas.slice(0, k + 1), done: journey.areas.slice(0, k), leg: { kind: 'area', area } } as never) as any
    const site = areaOf(isle, area)!.site
    console.log(`== ${seed} ${area}: ${level.animals.length} animals, ${site.pens.length} pens, big ${level.bigOne?.pen}, headline ${level.headline.pen} at ${breach.headline.at.x.toFixed(0)},${breach.headline.at.z.toFixed(0)}`)
    for (const a of level.animals) {
      const p = site.pens.find((q) => q.id === a.pen), h = level.rooms.flatMap((r: { hatches: unknown[] }) => r.hatches).find((x: { pen: number }) => x.pen === a.pen), g = penGround(level, { pen: a.pen })
      const mid = { x: (g.min.x + g.max.x) / 2, z: (g.min.z + g.max.z) / 2 }
      const mine = breach.actors.filter((x: { pen: number | null }) => x.pen === a.pen)
      const loved = p === undefined ? '-' : [p.named && 'named', p.coat && 'coat', p.look && 'look', kinOf(isle.bred, p.who)?.of && 'bred', p.zoo && 'zoo', p.tower && 'tower', (site.decor ?? []).some((d) => d.of?.pen === p.id) && 'statue'].filter(Boolean).join(' ')
      console.log(`  ${a.pen} ${p?.name ?? '?'} ${a.species} [${loved}] ${a.state}${a.night ? ' ' + a.night : ''}${a.away ? ' away' : ''} hold ${h?.hold ?? 'none'}${h?.keeps ? ' keeps' + (h.keeps.pack ?? '') : ''} fence ${h?.fence ?? '?'} square ${(g.max.x - g.min.x).toFixed(0)} actors ${mine.map((x: { kind: string; at: { x: number; z: number }; mode: string; pack: number | null }) => `${x.kind.slice(0, 5)}:${x.mode}:${x.pack ?? ''}@${distance(x.at, mid).toFixed(0)}`).join(' ')}`)
    }
  })
}
