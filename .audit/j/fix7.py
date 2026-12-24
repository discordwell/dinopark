def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/view/firstPersonView.ts',[
("    entities.push(...findEntities(level, b))\n    lamps.push(...findLamps(level, b))\n  }\n","  }\n  if (level.finds !== undefined && b.player.underground === null) {\n    entities.push(...findEntities(level, b))\n    lamps.push(...findLamps(level, b))\n  }\n"),
])
sub('src/core/view/findsView.ts',[("return [lamp('fire', [0, 0], 0.7, -7.5 * k, 'hall')]","return [lamp('fire', [0, 0], 0.7, -7.5 * k)]")])
D='src/core/data/houses/hearts/'
sub(D+'stables.ts',[("tube(57, 21, 3, false), lantern(70.6, 21, 3.6),","{ ...tube(57, 21, 3), beat: { every: 9, lit: 5.2, at: 4 } }, lantern(70.6, 21, 3.6),")])
sub(D+'safari.ts',[("bulb(57, 38, F + 2.8), lantern(36, 55.4, 4.4, false),","bulb(57, 38, F + 2.8), lantern(36, 55.4, 4.4),")])
sub('tools/look/house-rooms.ts',[
("//     the page is opened at each leg","//     and of what is set where its ways are emptiest (R343, src/core/journey/finds.ts), from sixteen metres and from four\n//     the page is opened at each leg"),
("houses: houses?.houses ?? [],","finds: (game.level.finds ?? []).map((f) => ({ ...f })), houses: houses?.houses ?? [],"),
("road: boolean; houses: House[];","road: boolean; finds: Find[]; houses: House[];"),
("    for (const { name, eye } of shots) {\n","""    if (only === undefined || only.includes('finds')) for (const f of it.finds) for (const metres of [16, 4]) {
      const p = { x: f.at.x + metres * Math.sin(f.facing), z: f.at.z + metres * Math.cos(f.facing) }
      // Its height is the page's to say: the eye stands on the ground there.
      const y = await page.evaluate((q) => (window as unknown as { __fpGround?: (x: number, z: number) => number }).__fpGround?.(q.x, q.z) ?? 0, p), g = await page.evaluate((q) => (window as unknown as { __fpGround?: (x: number, z: number) => number }).__fpGround?.(q.x, q.z) ?? 0, f.at)
      look(`find-${f.kind}-${metres}`, p, f.at, y + 1.65, g + 0.8)
    }
    for (const { name, eye } of shots) {
"""),
("import type { Cartridges, House } from '../../src/contract/houses.ts'\n","import type { Cartridges, House } from '../../src/contract/houses.ts'\nimport type { Find } from '../../src/contract/journey.ts'\n"),
])
