root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:80])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


edit('src/core/breach/stiles.ts',
     ("/** What stands along a pen's edge:", "/** How far its board is over its own foot, the lower of its two; its posts go so far into the ground. */\nexport const stileHigh = (within: number, without: number): number => Math.max(within, without) * STILE.step + 0.2\n/** What stands along a pen's edge:"))
edit('src/core/view/firstPersonView.ts',
     ("v3(s.at.x, s.y, s.at.z), { facing: s.facing, variant: 100 * s.with", "v3(s.at.x, s.y - stileHigh(s.within, s.without), s.at.z), { facing: s.facing, variant: 100 * s.with"))
edit('src/contract/asset-names.ts',
     ("{ name: 'prop.stile', size: [1.4, 4.1, 7.2], pivot: 'centre', clips: [], what: \"The keepers' stile over a pen's fence, its board at the origin over the fence line,", "{ name: 'prop.stile', size: [1.42, 4.25, 7.2], pivot: 'base', clips: [], what: \"The keepers' stile over a pen's fence, its board over the fence line and its lower foot on the ground,"))
f = 'src/assets/looks/brochure/assets/prop.stile.ts'
s = open(root + f, encoding='utf-8').read()
i = s.index("  m.box(timber, 0, -0.03, 0, 2 * half")
j = s.index("  return instance(m.finish(false), {})")
body = ''.join('  ' + line + '\n' for line in s[i:j].rstrip('\n').split('\n'))
s = s[:i] + "  m.at([0, stileHigh(within, without), 0], 0, () => {\n" + body + "  })\n" + s[j:]
for a, b in (("within = Math.floor(variant / 100) || 10, without = variant % 100 || 10", "within = variant > 100 ? Math.floor(variant / 100) : 10, without = variant > 100 ? variant % 100 : 10"),
             ("import { STILE } from", "import { STILE, stileHigh } from"),
             ("Its board is at Y 0 and all of it hangs under that, for the ground on either side lies as it does.", "The lower of its two feet is on Y 0, for the ground on either side lies as it does.")):
    assert s.count(a) == 1, a
    s = s.replace(a, b)
open(root + f, 'w', encoding='utf-8').write(s)
