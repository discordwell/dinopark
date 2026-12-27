import json
root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'
p = root + '.audit/e78.json'
edits = json.load(open(p))
for e in edits:
    if e['f'].endswith('belowView.ts') and e['a'].startswith('? { clip'):
        e['a'] = "clipTime: t.over !== undefined && (b.tick - t.over) / TICK_HZ < HAPPENS.glows ? 1 : 0 }"
        e['b'] = "clipTime: t.what === 'phone' && b.call?.find === -1 ? 1 : t.over !== undefined && (b.tick - t.over) / TICK_HZ < HAPPENS.glows ? 0.75 : 0 }"
    if e['f'].endswith('keeper.happens.ts'):
        e['a'] = e['a'].replace("p.position.set(0, rings ? 0.012 * Math.abs(Math.sin(t * 131)) : 0, 0)\n", "p.position.set(0, rings ? 0.012 * Math.abs(Math.sin(t * 131)) : 0, 0)\n")
        e['b'] = e['b'].replace("t > 0.5", "t > 0.9")
edits += [
    {"f": "src/contract/breach.ts", "a": "", "b": ""},
    {"f": "src/core/view/ownHands.ts", "a": "at: b.player.underground === null ? v3(u.at.x, u.at.y, u.at.z) : pipeHand(level, b, u.at),", "b": "at: b.player.underground === null ? u.at : pipeHand(level, b, u.at),"},
    {"f": "src/core/data/tunnelHappens.ts", "a": "", "b": ""},
]
edits = [e for e in edits if e['a'] != '']
json.dump(edits, open(p, 'w'), indent=1)
