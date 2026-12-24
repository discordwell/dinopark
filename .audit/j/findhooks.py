import re
def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
def imp(p, line):
    s=open(p).read(); i=[m.end() for m in re.finditer(r"^(import .*|\} from .*)\n",s,flags=re.M)][-1]
    open(p,'w').write(s[:i]+line+"\n"+s[i:])
sub('src/contract/view.ts',[("  | 'cable.horn' | 'cable.starts'","  // R343: what is set where an area's ways are emptiest.\n  | 'find.tune' | 'find.dies' | 'find.flare' | 'find.lets'\n  | 'cable.horn' | 'cable.starts'")])
sub('src/core/data/heardWords.ts',[("  'jeep.starter': 'a starter","  'find.tune': 'dance music, thin and small, out of a little speaker',\n  'find.dies': 'the music sinking, slower and lower, and a click',\n  'find.flare': 'something burning with a hard hiss, and spitting',\n  'find.lets': 'a string slipping, and a squeak of rubber',\n  'jeep.starter': 'a starter")])
sub('src/core/view/sounds.ts',[("    case 'jeep':\n      return jeepCues(event)\n","    case 'jeep':\n      return jeepCues(event)\n    // Heard from what it does (view/findsView.ts).\n    case 'find':\n      return []\n")])
sub('src/game/sound/voices.ts',[("  ...JEEP_VOICE,\n","  ...JEEP_VOICE,\n  ...FIND_VOICE,\n"),("import { JEEP_VOICE } from './jeepVoices.ts'\n","import { JEEP_VOICE } from './jeepVoices.ts'\nimport { FIND_VOICE } from './findVoices.ts'\n")])
sub('src/soundpage/night.ts',[("  { id: 'jeep.dead', sound: 'jeep.dead',","""  { id: 'find.tune', sound: 'find.tune', cue: ahead('find.tune', 1, 20), seconds: 5, tells: 'Somebody left it playing', event: 'every 4.1 s till he comes to it', reach: '62 m', deserves: 4 },
  { id: 'find.dies', sound: 'find.dies', cue: ahead('find.dies', 1, 3), seconds: 8, tells: 'And now it stops', event: 'once, as he comes', reach: 'at it', deserves: 3 },
  { id: 'find.flare', sound: 'find.flare', cue: ahead('find.flare', 1, 6), seconds: 3, tells: 'Somebody was here a moment ago', event: 'every 1.1 s', reach: '34 m', deserves: 5 },
  { id: 'find.lets', sound: 'find.lets', cue: ahead('find.lets', 1, 5), seconds: 2, tells: 'It has come loose', event: 'once, as he comes', reach: 'near it', deserves: 4 },
  { id: 'jeep.dead', sound: 'jeep.dead',""")])
sub('src/core/view/firstPersonView.ts',[
("    lamps.push(...jeepLamps(level, b))\n","    lamps.push(...jeepLamps(level, b))\n    entities.push(...findEntities(level, b))\n    lamps.push(...findLamps(level, b))\n"),
("...jeepMoments(level, b, seconds),","...jeepMoments(level, b, seconds), ...findMoments(level, b, seconds),"),
])
imp('src/core/view/firstPersonView.ts',"import { findEntities, findLamps, findMoments } from './findsView.ts'")
sub('src/core/acts/breach.ts',[("  b = stepStirs(level, b, events)\n","  b = stepStirs(level, b, events)\n  b = stepFinds(level, b, events)\n"),("import { stepStirs } from '../breach/stirs.ts'\n","import { stepStirs } from '../breach/stirs.ts'\nimport { stepFinds } from '../journey/finds.ts'\n")])
sub('src/core/journey/legs.ts',[
("export const layingOf = (isle: Pick<Isle, 'areas'>, j: Journey): Laying => ({ halls: 1,","export const layingOf = (isle: Pick<Isle, 'areas' | 'seed'>, j: Journey): Laying => ({ halls: 1, finds: findsOf(isle, j),"),
])
imp('src/core/journey/legs.ts',"import { findsOf } from './finds.ts'")
sub('src/core/breach/oneNight.ts',[
("  const { roomed, tall } = laidOut(act, heart, how)\n","  const { roomed, tall: bare } = laidOut(act, heart, how), tall = withFinds(bare, how?.finds ?? [])\n"),
])
imp('src/core/breach/oneNight.ts',"import { withFinds } from '../journey/finds.ts'")
sub('src/core/journey/finds.ts',[
("/** Whether he has come to one of them,","""/** The area with them set in it, what stands of them with its body. */
export function withFinds(level: BreachLevel, kinds: readonly FindKind[]): BreachLevel {
  const finds = layFinds(level, kinds)
  if (finds.length === 0) return level
  const bodies = finds.flatMap((f, i) => FIND_BODIES[f.kind].map((b, k): Collider => {
    const [c, s] = [exact.cos(f.facing), exact.sin(f.facing)], [x, z] = b.at, center = { x: f.at.x + x * c + z * s, z: f.at.z - x * s + z * c }, y = groundAt(level, center)
    return { id: `find:${i}:${k}`, shape: { kind: 'circle', center, radius: b.radius }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + b.high } }
  }))
  return { ...level, finds, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}

/** Whether he has come to one of them,"""),
("import * as exact from '../geom/exactMath.ts'\n","import * as exact from '../geom/exactMath.ts'\nimport type { Collider } from '../geom/shapes.ts'\nimport { FIND_BODIES } from './findPlaces.ts'\n"),
])
sub('src/core/breach/looseRounds.ts',[
("  // In the rooms of an area's heart,","  // By whoever set a lamp down or lit a flare on his way (src/core/journey/finds.ts).\n  for (const f of level.finds ?? []) if (FINDS.rounds[f.kind] > 0) lay(FINDS.rounds[f.kind], [0.8, -0.8, 1.2, -1.2].map((m) => ({ at: add(f.at, scale(right(f.facing), m)), from: add(f.at, scale(right(f.facing), m * 1.4)) })))\n  // In the rooms of an area's heart,"),
("import { LOOSE } from '../data/ownHands.ts'\n","import { LOOSE } from '../data/ownHands.ts'\nimport { FINDS } from '../data/journey.ts'\n"),
])
