// node .audit/deckfar.ts <seed>...: how far each deck's open edge is from its pen's fence; and how many prints lie near who stands by a pen that is empty
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { notAtHome, standsBy, tracksOf } from '../src/core/breach/atHome.ts'
import { aloft } from '../src/core/breach/aloft.ts'
import { DECK } from '../src/core/breach/decks.ts'
import { penSquare } from '../src/core/breach/roomPlace.ts'
import { groundAt } from '../src/core/ground/world.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
import { homeEntities } from '../src/core/view/homeView.ts'
import { besideThePen } from '../tools/play/homes.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), { level, park, breach } = act
    for (const l of level.loved ?? []) {
      const sq = penSquare(level.animals.find((a) => a.pen === l.pen)!.cells, level.cellWorldMetres), e = breachScenery(level, park).entities.find((x) => x.asset === 'platform.deck' && park.views.some((v) => `view:${v.id}` === x.key && v.pen === l.pen))
      const by = besideThePen(act, l)
      const prints = by === null ? [] : homeEntities(level, { ...breach, player: { ...breach.player, at: by } }).filter((x) => x.key.includes(':print:'))
      if (e === undefined) { console.log(seed, area, l.name, 'no deck'); continue }
      const p = { x: e.at.x + 2 * Math.sin(e.facing), z: e.at.z + 2 * Math.cos(e.facing) }, off = Math.hypot(Math.max(0, sq.min.x - p.x, p.x - sq.max.x), Math.max(0, sq.min.z - p.z, p.z - sq.max.z))
      const player = { ...breach.player, at: p, feet: groundAt(level, e.at) + DECK.high, underground: null, inside: null }
      console.log(seed, area, l.name, 'deck off', off.toFixed(1), 'aloft', aloft(level, player), 'by', standsBy(level, { player, opening: null } as never)?.name, 'empty', notAtHome(level, breach, l), 'tracks', tracksOf(level, l).length, 'near', prints.length, prints[0] && `${prints[0].at.y.toFixed(3)} over ${groundAt(level, prints[0].at).toFixed(3)}`)
    }
  })
}
