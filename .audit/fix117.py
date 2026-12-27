root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:100])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


edit('docs/design/03-rulings-from-the-owner.md', (
    "**R400. The frame beside it.**",
    "**R401. What they know of him is whether he has hurt one.** The coordinating session's (2026-12-27, `home/unasked`), reversible; a playtester who has worked with dogs for eleven years and does not shoot at animals (far-9), bitten by two\n"
    "raptors: \"I pointed the rifle straight up and FIRED ONE SHOT AT THE SKY. BOTH RAN. ... BEST MOMENT so far.\" Until then whoever had fired once was known by no pair within hearing any more, and no pair of the island needed less of him\n"
    "for it. Now that his gun has spoken is no matter; that it has hurt an animal is, to all who hear that shot and for the whole night. A shot that misses one close by its head (`BANG.misses`) is as if it had hit, for that pair: it was looked\n"
    "at down a barrel, and what went by was meant for it. A bang that hits nobody frightens: the pair that is about him near by runs, and begins its count of him again. At the first it runs up to twenty-eight metres, at the next within seven\n"
    "minutes, whichever pair it is, nine; after that none of them minds it, and every second time it is back to see what that was. It is as loud as ever and calls whoever hunts within its hearing; those he has taught what his gun does (R372)\n"
    "lie in wait for it as they did. Bites a night, over nine islands (`tools/play/hidden.ts`): one who never fires 4.9; one who fires at the sky once when he is bitten 6.6 before and 5.1 now; one who does so at every growl 6.7 before, and 4.2\n"
    "now with sixteen shots. With a longer run and each pair counting for itself that last one had 1.9: then the sky was the answer to everything. Undo: `BANG.runs` empty; `HandsState.hurtOne` set by any shot.\n\n"
    "**R400. The frame beside it.**"), (
    "or, where none of them lives, breath.\n",
    "or, where none of them lives, breath.\nThe young one of the hatchery's hall answers whoever comes to it before he has found its lamp (far-8: \"it stands like a statue, no reply to anything\"): it turns to him, is quiet while he is down by it, comes close, goes some steps after\nhim as he goes, and lies down by him where he stays. And no leg of a footbridge stands before a stair out of a sunk way (far-9, held there three times: \"I saw the stairs and could not step on them\"): `tools/play/ups.ts`.\n"))
edit('docs/design/12-the-night-across-the-island.md', (
    "or been after him and given him up, and has never heard his\n  gun, comes up to him when it finds him, looks at him, and lets him be from then on; not where he runs from it. While he carries a gun he has not fired all night, the island knows him as it would know the gun\n",
    "or been after him and given him up, and does not know him\n  for one who hurts them, comes up to him when it finds him, looks at him, and lets him be from then on; not where he runs from it. While he carries a gun and has hurt nothing with it all night, the island knows him as it would know the gun\n"), (
    "- **An area's own unasked thing** (R389;",
    "- **A bang that hits nobody** (R401; `BANG` in `src/core/data/prowl.ts`, `prowl.ts` `stepMind`): the pair about him near by runs from it, the first time far, the next not so far, and then not at all for some minutes. What they keep of him is whether he\n  has hurt one (`PairMind.his`, `HandsState.hurtOne`), or shot close by one. `tools/play/hidden.ts sky` and `skies` play one who fires upward.\n- **An area's own unasked thing** (R389;"))
