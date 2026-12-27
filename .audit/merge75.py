import re
root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'
rx = re.compile(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n', re.S)


def solve(f, make):
    s = open(root + f, encoding='utf-8').read()
    assert len(rx.findall(s)) == 1, f
    open(root + f, 'w', encoding='utf-8').write(rx.sub(lambda m: make(m[1], m[2]), s))


solve('src/core/view/firstPersonView.ts', lambda mine, theirs: mine.replace('trolley: true, ', 'trolley: true, chest: true, '))
solve('src/core/view/roomView.ts', lambda mine, theirs: theirs.replace('b.tick / TICK_HZ, key),', 'b.tick / TICK_HZ, key, slingNow(level, b, z)),'))
solve('src/game/scene/night.ts', lambda mine, theirs: mine.replace("'keeper.handcar',\n", "'keeper.handcar', 'keeper.chest',\n"))
