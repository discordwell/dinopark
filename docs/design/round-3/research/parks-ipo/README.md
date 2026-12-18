# The six parks again, at the IPO's cut

The same six files as [`../parks/`](../parks/README.md), same schema, dumped again by the oracle lane on
2026-12-18 from main at 58ad9993 (again after bac6c226: the night held more pens, so the graph shut their fences): `node docs/design/round-3/research/parks/dump.ts docs/design/round-3/research/parks-ipo`
(about 5 s). `../parks/` stays as it was: 05's text cites it.

What moved. At 05238a27 the live game cut after Series A, and the three reference parks were Series-A
parks (four plant-eaters, no built station). Since 17:41Z on 2026-12-18 the cut is inside the IPO's
Ice Age (`CUT_AFTER_ROUND = ICE_AGE.round`), and `referencePark` builds the optimiser's seed 4, the careful
player's seed 33 and the optimiser's seed 16 at that cut: six-round parks of 10 to 13 pens, 5 or 6 of them
hunters, 4 or 5 stations built. The three six-round parks are the same builders' parks; only today's night
on them (the generator's packs and relays) differs from the old dump.

`node sim.mjs --parks ../research/parks-ipo` (from `synthesis/`) plays 05's rules on these.
