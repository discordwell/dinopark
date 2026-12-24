def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/view/findsView.ts',[
("/** Farther than this nothing of them but their light is in the frame. */\nconst DRAWN = 80\n\n",""),
("    if (distance(f.at, b.player.at) > DRAWN) return []\n",""),
("lamp('near', [0, 2.4], 1, 6.5 * k, 'hall'), lamp('far', [0, 6], 1.7, 6 * k, 'hall')]","lamp('near', [0, 2.6], 1.5, 6.5 * k, 'hall'), lamp('far', [0, 6.4], 2.2, 6 * k, 'hall')]"),
])
sub('src/core/journey/finds.ts',[
("        .find((p) => off(p) >= FINDS.clear * 0.8 &&","        .find((p) => off(p) >= FINDS.clear * 0.8 && open(p) &&"),
("  const out: Find[] = []\n","  // Nothing that stands within so far of it but leaves and grass.\n  const set = worldOf(level).set, open = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - FINDS.room, z: p.z - FINDS.room }, max: { x: p.x + FINDS.room, z: p.z + FINDS.room } }, (c) => c.blocksMove).length === 0\n  const out: Find[] = []\n"),
("import { groundAt } from '../ground/world.ts'","import { groundAt, worldOf } from '../ground/world.ts'"),
("import type { Collider } from '../geom/shapes.ts'\n","import type { Collider } from '../geom/shapes.ts'\nimport { collidersIn } from '../geom/colliders.ts'\n"),
])
sub('src/core/data/journey.ts',[("  aside: [5, 7, 9, 4],\n","  aside: [5, 7, 9, 4],\n  room: 3.2,\n"),(" `aside`: so far beside his way;"," `aside`: so far beside his way; `room`: with so much open ground round it;")])
