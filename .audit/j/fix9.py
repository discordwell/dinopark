def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/contract/view.ts',[("readonly pool?: 'sodium' | 'torch' | 'street' | 'hall' | 'ember' | 'exit';","readonly pool?: 'sodium' | 'torch' | 'street' | 'hall' | 'ember' | 'exit' | 'flare';")])
sub('src/core/view/findsView.ts',[
("return [lamp('fire', [0, 0], 0.7, -7.5 * k)]","return [lamp('fire', [0, 0], 1.7, -7 * k, 'flare'), lamp('over', [0, 0], 3.6, -7 * k)]"),
("pool?: 'hall' | 'street',","pool?: 'hall' | 'flare',"),
])
sub('src/core/journey/finds.ts',[
("(c) => c.blocksMove).length === 0\n","(c) => c.blocksMove).length === 0 && !leaves.some((s) => distance(s.at, p) < s.radius + (s.half ?? 0) + FINDS.room * 0.7)\n"),
("  // Nothing that stands within so far of it but leaves and grass.\n  const set = worldOf(level).set,","  // Nothing stands within so far of it, and no fern before it.\n  const leaves = level.land.stands, set = worldOf(level).set,"),
("openBetween(level, w.at, p, 0.5))","openBetween(level, w.at, p, 0.3))"),
])
