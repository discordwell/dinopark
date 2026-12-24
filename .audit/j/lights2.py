def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
D='src/core/data/houses/hearts/'
sub(D+'stables.ts',[
("bulb(36, 37.1, 3.4), bulb(12, 21, 2.9, false), tube(57, 21, 3, false), lantern(70.6, 21, 3.6, false), redLamp(3.4, 23.8, 2.6)]",
 "bulb(36, 37.1, 3.4), { ...bulb(12, 21, 2.9), beat: { every: 11, lit: 7.6 } }, tube(57, 21, 3, false), lantern(70.6, 21, 3.6), redLamp(3.4, 23.8, 2.6)]"),
("bulb(41.6, 21, 2.9), bulb(36, 37.1, 3.4, false), tube(12, 13, 2.95, false), bulb(15.6, 28, 2.6, false),",
 "bulb(41.6, 21, 2.9), { ...bulb(36, 37.1, 3.4), beat: { every: 14, lit: 10.8, at: 3 } }, tube(12, 13, 2.95, false), bulb(15.6, 28, 2.6),"),
])
sub(D+'hatchery.ts',[("bulb(120, 24, F + 2.8, false), redLamp(X1 - 0.3","{ ...bulb(120, 24, F + 2.8), beat: { every: 15, lit: 9.4, at: 6 } }, redLamp(X1 - 0.3")])
sub(D+'safari.ts',[("bulb(57, 38, F + 2.8, false), lantern(36, 55.4, 4.4, false), lantern(63, 55.4, 4.4), tube(58, 16, F + 2.9, false)]","bulb(57, 38, F + 2.8), lantern(36, 55.4, 4.4, false), lantern(63, 55.4, 4.4), { ...tube(58, 16, F + 2.9), beat: { every: 10, lit: 6.2, at: 2 } }]")])
