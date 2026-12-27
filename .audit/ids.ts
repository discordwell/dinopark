// node .audit/ids.ts <asset>: the keys of an asset on the compact park and the bodies at its place
import { oneNight } from '../src/core/testing/oneNight.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { worldOf } from '../src/core/ground/world.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
const { level, park } = oneNight('compact'), s = breachScenery(level, park)
for (const e of [...s.entities, ...(s.life?.laid ?? [])].filter((x) => x.asset === process.argv[2]).slice(0, 5)) console.log(e.key, e.variant, collidersIn(worldOf(level).set, { min: { x: e.at.x - 0.6, z: e.at.z - 0.6 }, max: { x: e.at.x + 0.6, z: e.at.z + 0.6 } }, () => true).map((c) => `${c.id} ${c.blocksMove}`).join(' | '))
