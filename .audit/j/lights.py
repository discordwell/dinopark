def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/data/houses/hearts/safari.ts',[
("  lamps: [bulb(24, 38.4, 3.7), tube(24, 30, 3.6, false), redLamp(24, 20.5, 2.8)],\n",
 "  // \"90 seconds in black with nothing I could find\" (playtest far-3, 1609 to 1725): from under the shutter one sees the counter by the tube that is failing over it, the carton at its end in a\n  // light of its own, and through the grille the one that still burns in the store.\n  lamps: [bulb(24, 38.4, 3.7), { ...tube(24, 30, 3.6), beat: { every: 13, lit: 10.4 } }, { ...bulb(13.4, 25.2, 2.7), reach: 2.6 }, bulb(34.4, 11.4, 3.1), redLamp(24, 20.5, 2.8)],\n"),
])
sub('src/core/data/houses/hearts/landing.ts',[
("tube(57, 14, 2.9, false), bulb(56, 29, 2.8, false),","{ ...tube(57, 14, 2.9), beat: { every: 8, lit: 4.4, at: 3 } }, bulb(56, 29, 2.8),"),
])
