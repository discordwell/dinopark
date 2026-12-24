// Lays roads by themselves on a test park's men: how long it takes, what is on them, and a picture in letters.
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { metresOf } from '../../src/core/journey/roadLies.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { wayBetween, PERSON } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import type { Goal } from '../../src/contract/journey.ts'
const door = nightAtTheDoor('compact', 1, { way: 'map' })!
void goalsOf
const list: [string, Goal[]][] = [['landing', ['stables', 'aviary', 'safari']], ['landing', ['stables']], ['stables', ['safari', 'aviary']], ['hatchery', ['town']], ['safari', ['aviary', 'hatchery']]]
for (const [k, [from, to]] of list.entries()) {
  const t = Date.now()
  const act = roadNight({ seed: 17 + k, from: from as never, to, late: 1, bad: [], hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] }, door.act)
  const l = act.level, land = l.land!
  const count = (kind: string): number => land.stands.filter((s) => s.kind === kind).length
  console.log(`${from} > ${to.join('/')}: ${Date.now() - t} ms, metres ${l.road!.lines.map((x) => Math.round(metresOf(x))).join('/')}, ways ${land.ways.length}, ditches ${land.ways.filter((w) => w.id.startsWith('ditch')).length}, tracks ${land.ways.filter((w) => w.id.startsWith('track')).length}, bridges ${land.crossings.length}, stands ${land.stands.length} (trees ${count('tree')}, thickets ${count('thicket')}, rocks ${count('rock')}, logs ${count('log')}, reeds ${count('reeds')}), lamps ${land.lamps.filter((x) => x.on).length}/${land.lamps.length}, huts ${l.stations.length}, packs ${l.packs.length}, rounds ${l.prowl!.rounds.map((r) => `${r.habit}:${Math.round(r.metres)}`).join(' ')}`)
  for (const e of l.road!.ends.slice(1)) {
    const a = act.breach.player.at, s = l.road!.ends[0]!
    void a
    const from_ = { x: s.at.x - Math.sin(s.yaw) * 3, z: s.at.z - Math.cos(s.yaw) * 3 }, to_ = { x: e.at.x - Math.sin(e.yaw) * 3, z: e.at.z - Math.cos(e.yaw) * 3 }
    const w = wayBetween(l, { fit: PERSON.fit, bounds: false } as never, { ...from_, y: groundAt(l, from_) }, { ...to_, y: groundAt(l, to_) }, 400000)
    console.log(`   to ${e.to}: there ${w?.there}, ${Math.round(w?.metres ?? 0)} m`)
  }
}
