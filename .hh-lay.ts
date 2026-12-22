import { cutArea } from './src/core/areas/night.ts'
import { playIsle } from './src/core/areas/play.ts'
import { newArea } from './src/core/areas/site.ts'
import { areaOf } from './src/core/areas/state.ts'
import { withOneNight } from './src/core/breach/oneNight.ts'
import { atTheDoor } from './src/core/testing/cut.ts'
import { landingZoo } from './src/game/island/islandStart.ts'
import { writeFileSync } from 'node:fs'
const [seedS='2', months='30', ...hs] = process.argv.slice(2)
const seed=Number(seedS)
let t=Date.now()
let isle = playIsle(seed, landingZoo(seed), 'sensible', Number(months)).isle
console.log('isle', Date.now()-t, 'ms', isle.areas.map(a=>a.id))
for (const h of (hs.length?hs:['landing','stables','safari']) as any[]) {
  if (!areaOf(isle, h)) isle = { ...isle, areas: [...isle.areas, newArea(seed, h, 0)] }
  t=Date.now()
  const cut = cutArea(isle, h)!
  const t1=Date.now()
  try {
    const act = withOneNight(atTheDoor(cut.act))
    const l = act.level
    console.log(h, 'cut', t1-t, 'night', Date.now()-t1, 'rooms', l.rooms?.length, 'pens', l.animals.map(a=>`${a.pen}:${a.species}:${a.state}`).join(' '), 'packs', l.packs.map(p=>`${p.id}:${p.species}x${p.count}`).join(' '), 'rounds', l.prowl?.rounds.length)
    console.log(' door', l.door, 'airfield', l.way?.airfield.radio, 'town', l.way?.town.at, 'booth', (l.way as any).checkpoint ?? Object.keys(l.way!))
    for (const r of l.rooms ?? []) console.log(' room mast', r.mast.at, r.hatches.map(x=>`${x.pen}/${x.hold}`).join(' '))
    const cols = l.geometry.colliders.map(c=>({id:c.id, s:c.shape, m:c.blocksMove, v:c.blocksSight, b:c.band}))
    writeFileSync(`../hh/${h}.json`, JSON.stringify({cols, stands: act.park.stands, pens: l.animals.map(a=>({pen:a.pen,sp:a.species,cells:a.cells})), rooms:l.rooms, way:l.way, grid:l.grid, prowl:l.prowl, land: l.land, houses:l.houses, player: act.breach.player, stations:l.stations, door:l.door}))
  } catch (e) { console.log(h, 'FAILS', (e as Error).stack) }
}
