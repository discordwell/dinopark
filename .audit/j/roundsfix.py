def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/contract/ownHands.ts',[
("export interface LooseRounds {\n  readonly id: number\n  readonly at: Vec2\n","export interface LooseRounds {\n  readonly id: number\n  readonly at: Vec2\n  /** They lie in the keepers' room of this zone, below ground (`BreachLevel.rooms`). Absent: above it. */\n  readonly zone?: number\n"),
])
sub('src/core/breach/looseRounds.ts',[
(" * nobody's way. Laid once,"," * nobody's way; by a siren in its room, and in a house on its floor (`liesAt`). Laid once,"),
("  // By each job the gate waits for, before its box and to one side, seen from its lever.\n","  // By each job the gate waits for, before its box and to one side, seen from its lever; a siren's in the room it stands in (till 2026-12-24 over it, in a pen's pit).\n"),
("    const stand = add(r.box, scale(forward(out2), 1.3))\n","    const stand = add(r.box, scale(forward(out2), 1.3)), room = r.zone === undefined ? undefined : level.rooms?.[r.zone]\n    if (room !== undefined) {\n      const n = LOOSE.atJobs[i % LOOSE.atJobs.length]!\n      const at = [near, far, 0.9].flatMap((m) => [1, -1].flatMap((s) => [0.4, 1.4, 2.4].map((f) => add(stand, add(scale(right(out2), s * m), scale(forward(out2), f)))))).find((p) => clearBelow(room, p))\n      if (n > 0 && at !== undefined) out.push({ id: out.length, at, zone: r.zone!, facing: (out.length * 2.399) % (2 * Math.PI), what: n >= LOOSE.box ? 'box' : 'rounds', rounds: n })\n      return\n    }\n"),
("/** The ids of what the fallen leave,","""/**
 * How high they lie: on the ground, on the lowest floor of a house over it (a playtester of 2026-12-24 "found no loose rounds all night": a house's rounds lay under its
 * floor, by a metre and a half or by their own height), on the floor of a keepers' room.
 */
export function liesAt(level: BreachLevel, { at, zone }: LooseRounds): number {
  if (zone !== undefined) return -depthUnder(level, level.rooms![zone]!)
  const ground = groundAt(level, at)
  return !inArea(level, at) ? ground : Math.max(ground + HOUSE_PAVING, floorAt(worldOf(level), at, ground + LOWEST_FLOOR))
}
/** A house's paving is drawn so thick over the ground (data/houses/build.ts `ground`); its lowest floor, if it stands on legs, is no higher than this and a step. */
const HOUSE_PAVING = 0.03
const LOWEST_FLOOR = 1.3

/** The ids of what the fallen leave,"""),
("import { groundAt } from '../ground/world.ts'\n","import { floorAt, groundAt, worldOf } from '../ground/world.ts'\nimport { inArea } from '../../level/built.ts'\nimport { clearBelow, depthUnder } from './roomPlace.ts'\n"),
])
sub('src/core/breach/usable.ts',[
("    for (const t of lockedOf(level)) if (t.zone !== undefined && t.zone === zone) locked(t)\n    return best()\n",
 "    for (const t of lockedOf(level)) if (t.zone !== undefined && t.zone === zone) locked(t)\n    for (const r of looseNow(level, b)) if (r.zone !== undefined && r.zone === zone && !b.hands.taken.includes(r.id) && distance(at, r.at) <= ARM.metres.rounds && offLook(at, yaw, r.at) <= radians(ARM.lookDegrees)) found.push({ u: { kind: 'rounds', rounds: r, at: { x: r.at.x, y: liesAt(level, r) + 0.05, z: r.at.z } }, off: offLook(at, yaw, r.at) })\n    return best()\n"),
("    if (b.hands.taken.includes(r.id)) continue\n    add({ kind: 'rounds', rounds: r, at: { x: r.at.x, y: groundAt(level, r.at) + 0.05, z: r.at.z } }, ARM.metres.rounds)\n",
 "    if (r.zone !== undefined || b.hands.taken.includes(r.id)) continue\n    add({ kind: 'rounds', rounds: r, at: { x: r.at.x, y: liesAt(level, r) + 0.05, z: r.at.z } }, ARM.metres.rounds)\n"),
("import { looseNow } from './looseRounds.ts'","import { liesAt, looseNow } from './looseRounds.ts'"),
])
sub('src/core/view/ownHands.ts',[
("  const loose = looseNow(act.level, act.breach).filter((r) => !taken.includes(r.id)).map((r): EntityView => ({\n","  const { level, breach } = act, room = belowRoom(level, breach) ? zoneOfPen(level, breach.player.underground!) : undefined\n  const loose = looseNow(level, breach).filter((r) => !taken.includes(r.id) && r.zone === room).map((r): EntityView => ({\n"),
("at: { x: r.at.x, y: groundAt(act.level, r.at), z: r.at.z }, facing: r.facing,","at: { x: r.at.x, y: liesAt(level, r), z: r.at.z }, facing: r.facing,"),
("import { looseNow } from '../breach/looseRounds.ts'","import { liesAt, looseNow } from '../breach/looseRounds.ts'"),
])
