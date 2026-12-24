def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/data/speech.ts',[
(" 'you.road': 60, 'you.hurt': 60, 'you.wreck': 40,"," 'you.road': 60, 'you.wreck': 40,"),
("   * and, where it matters (`again`), said from the start once it is over.","   * and, where it matters (`again`), said from the start once it is over (not \"One more like that and I am dead\": far-3 heard it anew after one more had come, and he was not)."),
])
sub('src/core/view/railCaps.ts',[
("export function railCaps(colliders: readonly Collider[], fences: ReadonlyMap<number, 'wire' | 'electric' | 'heavy'> = new Map()): RailCap[] {\n","export function railCaps(colliders: readonly Collider[], fences: ReadonlyMap<number, 'wire' | 'electric' | 'heavy'> = new Map(), gaps: readonly { readonly at: Vec2; readonly radius: number }[] = []): RailCap[] {\n"),
("    if (c.shape.kind === 'wall') pieces.push({ a: c.shape.a, b: c.shape.b, y: RAIL_CAP.tops[kind], across: RAIL_CAP.across, ...(wire === undefined ? {} : { wire }) })\n",
"""    // The site's edge has no fence where a road goes on through it (`gaps`), nor a cap there.
    if (c.shape.kind === 'wall') for (const { a, b } of kind === 'site' ? without(c.shape, gaps) : [c.shape]) pieces.push({ a, b, y: RAIL_CAP.tops[kind], across: RAIL_CAP.across, ...(wire === undefined ? {} : { wire }) })
"""),
("export function railCaps(","""/** What is left of a wall's line outside every gap. */
function without({ a, b }: { readonly a: Vec2; readonly b: Vec2 }, gaps: readonly { readonly at: Vec2; readonly radius: number }[]): { readonly a: Vec2; readonly b: Vec2 }[] {
  const l = exact.hypot2(b.x - a.x, b.z - a.z), dir = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, at = (t: number): Vec2 => ({ x: a.x + dir.x * t, z: a.z + dir.z * t })
  let left: [number, number][] = [[0, l]]
  for (const g of gaps) {
    const t = (g.at.x - a.x) * dir.x + (g.at.z - a.z) * dir.z, off = Math.abs((g.at.x - a.x) * dir.z - (g.at.z - a.z) * dir.x)
    if (off >= g.radius) continue
    const half = Math.sqrt(g.radius * g.radius - off * off)
    left = left.flatMap(([u, v]) => ([[u, Math.min(v, t - half)], [Math.max(u, t + half), v]] as [number, number][]).filter(([p, q]) => q - p > 0.05))
  }
  return left.map(([u, v]) => ({ a: at(u), b: at(v) }))
}

export function railCaps("""),
])
s=open('src/core/view/railCaps.ts').read()
# the doc comment stays with railCaps
i=s.index("/**\n * The caps of every collider"); j=s.index("*/\n",i)+3; doc=s[i:j]; s=s[:i]+s[j:]; k=s.index("export function railCaps("); s=s[:k]+doc+s[k:]
open('src/core/view/railCaps.ts','w').write(s)
sub('src/core/view/firstPersonView.ts',[
("new Map(park.pens.map((p) => [p.id as number, FENCE_WIRE[p.tier]] as const)))","new Map(park.pens.map((p) => [p.id as number, FENCE_WIRE[p.tier]] as const)), level.road?.ends.map((e) => ({ at: e.at, radius: ROAD_LIES.beyond.noFence })))"),
])
sub('src/core/data/houses/hearts/safari.ts',[("dress('claws', 22.4, 35.36, 0, 0.2), dress('claws', 26.6, 34.6, PI, 0.1)","dress('claws', 22.4, 35.36, 0, 1.75), dress('claws', 26.6, 34.6, PI, 1.75)")])
