def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/breach/looseRounds.ts',[
("  if (zone !== undefined) return -depthUnder(level, level.rooms![zone]!)\n","  if (zone !== undefined) return -ROOM.floorDepthMetres - depthUnder(level, level.rooms![zone]!)\n"),
("import { LOOSE } from '../data/ownHands.ts'\n","import { LOOSE } from '../data/ownHands.ts'\nimport { ROOM } from '../data/room.ts'\n"),
])
sub('src/core/breach/usable.ts',[
("&& distance(at, r.at) <= ARM.metres.rounds &&","&& gap(at, { ...r.at, y: 0 }) <= ARM.metres.rounds &&"),
("const zoneOfPen = (level","export const zoneOfPen = (level"),
])
sub('src/core/view/ownHands.ts',[
("room = belowRoom(level, breach) ? zoneOfPen(level, breach.player.underground!) : undefined","room = belowRoom(level, breach) ? zoneOfPen(level, breach.player.underground) : undefined"),
])
sub('src/core/scripted/ownHandsBot.ts',[("    .filter((r) => !h.taken.includes(r.id) &&","    .filter((r) => r.zone === undefined && !h.taken.includes(r.id) &&")])
