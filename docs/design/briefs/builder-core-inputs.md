# Inputs for the builder's core, from the build and the people who played it

Written 2026-12-18 by the coordinator for the design round behind `04-builder-core.md`. It is not a design. It is what the lanes learned from building and testing the first half as it stands on the site, so the redesign starts from evidence. Each item names where the full account is.

The owner's verdict it answers to: "it didn't have a clear sense of direction or objective or gameplay mechanics and it's not a city builder ... it does just feel like a pile of stuff", and "I found the mechanic with paths confusing as designed."

## Who played, and how

Five agents played the first half as strangers: from the screen only, with real clicks, without reading the code or the design. Their accounts are `docs/play/first-timer/README.md` (the first plays), `docs/play/fourth-half/README.md` and `docs/play/fifth-half/README.md`. Scripted players (a careful one, a thrill seeker, three kinds of first-timer, two that do only what the advisor says) play every build over 30 seeds; their numbers are in `docs/design/economy-account.md`. Three blind judges saw screenshots and only the owner's sentence about the look; their judgements informed the art and are not in the repository.

## What the strangers found

### The walk was the wall, and removing the fight left nothing in its place

1. The first two strangers lost 17 and 37 minutes laying the guest walk. The second did exactly what the advisor said for 44 minutes and never opened the park. None of that time was a decision about danger or money.
2. The fix (ruling R78) made the walk lay itself: a viewing point placed at a pen brings its own path, drawn and priced in the hand before the click. After it, no stranger fought the walk. The fifth stranger did not mention the walk as a thing they did at all.
3. With paths that lay themselves, every park is a tree of out-and-back spurs, and a linear builder and a sprawling builder make the same park (R85). The order of the tour, novelty, reveals, the finale and lulls (rules 18 to 27) still score the park, but no stranger ever knew they existed. They show only as a number in the hand that changes for reasons the player cannot see. The fifth stranger: a platform's menu price is $2.0M and its price in the hand $5.4M, "a walk is drawn with it, but the hand does not say so".
4. A blind judge of the current screenshots called the layout "four rectangles and some spurs ... There is no road grid and there are no blocks." The self-laying walk produces dead ends at kiosks and buildings with no path to them.

So the walk as a tour is confusing when the player must build it and invisible when they need not. In neither form was it the game.

### There is nothing to survive in the first half

5. The fourth stranger: "the gate decided nothing". The fifth: "I was never near failing ... I could not have lost this week by trying the obvious things." The fifth was past the IPO goal before the park opened ($389.5M of $355.0M) and rang the bell at 1.57 times the goal. Lowest cash was $11.8M.
6. The safe choice is free. In the hand a diplodocus was worth exactly what a raptor was (+$85.9M each) at 8% chance of escape against 81%.
7. The one escape in the fifth stranger's week was "back behind its fence in 7 seconds with nobody hurt", and the price on its card (-$55.7M) was never seen leaving the cash or the value.
8. An earlier build had the opposite fault: a player who did only what the advisor said could not make the IPO at all (the valuation went negative). Six rounds of tuning moved it from impossible to trivial without passing through a point where the goal was in doubt. The valuation has many terms (thrill, tour order, incidents, kills, the drill, the seat, the regulation's stations, cash) and no single lever a player recognises.

### What worked, by the strangers' own words

9. The hand. "The hand (the floating price card under the pointer) is the best thing in the half. It shows price, value, risk and a percentage before every click, and it taught me the game." Showing the consequence of a placement before the click, in the game's own units, is the one teaching device that every stranger used.
10. Decisions with a price on each button. The escape card ("Stun 50% -$55.7M or Lethal -$21.0M, then Send Reyes 7 s / 18% guests hurt or Send Dana 25 s / 35%") "was the one moment of the half that felt like a decision under pressure". The game paused for it.
11. Placement with a visible risk. "A platform at the T-rex costs $24.8M of risk where the animal alone cost $3.5M." "Two numbers in the hand changed my plan." The command center placed beside the tyrannosaur drew the advisor's "Risky, boss", but "the day never showed me what it changed".
12. One named step at a time. A Build menu that opens one group at a time, a button that shows a picture of what it is waiting for, and one advisor who says one instruction got every stranger since the third to an open park without help.
13. Money arriving as an event. Series B as a card with a choice (start the day, or rebuild with the money) gave the fifth stranger "one real move, which was worth +$131.4M".

### Where the time went

14. The fifth stranger's whole first half was 54 clicks, 12 pieces placed and 4 animals. The fourth's was 48 actions. That is the size of the current game: about a dozen placements.
15. Placing was the remaining friction: 13 refused hovers, 6 of them for one diplodocus pen. The ghost hangs down and left of the pointer, and a refusal paints the whole footprint red when one corner clashes.
16. The opening week: "two of four days I watched guests walk with nothing to press but Fast." Days stop only for a siren or for Series B.
17. Words. The first stranger's screens had 250 to 280 words each; the current ones have 20 to 30, and the owner and a blind judge still count too many: five dollar figures on one frame.

## What the scripted players measured

- A player who follows only the advisor reaches an ending on each of the eight seeds the publish gate plays, on every published build. At the bell that park is worth about two thirds of the goal by design (R67, R75) and the player must add to it.
- The dangerous park is offered the contain-or-escape choice 29 times in 30, the daring first-timer about half the time, a careful park never.
- A careful player who just misses the first bell and builds with the bridge round ends at 1.74 times the goal, ahead of one who just made it (about 1.0). Missing on purpose pays.
- Sirens came as close as 0.0 seconds apart before a rule spaced them.
- A stranger took 30 to 61 minutes of wall clock for the first half at an agent's pace (frames read one by one); the fifth's game clock at the IPO card was 549 seconds.

## What the build can carry into a redesign

These exist, are tested, and do not depend on the walk being a tour.

- A grid of 24 m cells; pens of several sizes with real fence bays and a gate; eight animals with a draw and a danger; fences of three strengths; viewing platforms and feeding decks; security stations with six named people; command centers the player can sit in, with a reach; a strongpoint; kiosks and dressing; guests who walk the paths and flee a loose animal.
- Paths that lay themselves from a placed thing to the nearest walk, priced in the hand, and a tool to join spurs into a loop.
- The regulation in the owner's words ("a security station located within 500m of all public areas") with coverage shown on the walk while a station is in the hand.
- Rounds of money as events (seed, Series A, Series B, a bridge) and a bell.
- A breakout by day with choices that each have a price, a team that is sent, and an outcome.
- The hand: any number the rules can compute for "what would placing this here do" can be shown before the click.
- A save format, scripted players that build whole parks, and checks that nothing before the cut hints at the second half.
- Art by Astra for all of the above in one look, with proof pages under `/look-*.html`; a daytime breakout drawn (animal in an alarm ring, guests running, the jeep with the member's portrait) that the game does not yet call.

## Questions the evidence raises and does not answer

1. What does the player lose by building badly, during the build and not only at night? Nothing now. Every stranger asked for it in some form.
2. If keepers, feed and waste become the logistics (the owner's "Dinosaurs need keeper access"), the paths gain a second user. The self-laying path was built for one user going one way. Two networks that must cross or share cells is the "how does it fit" problem of the games the owner names; one network was not.
3. The regulation is the only rule a stranger ever read as a rule ("Open the park went grey ... the regulation sentence"). It works as an excuse for security. It does not yet offer ways to cheat it that cost something later.
4. The current half is a dozen placements. The owner wants it "playable quickly" and also a city builder with mechanics introduced one at a time. The evidence says the first-time player needs one new thing per step and reads no explanation that is not in the hand.
5. The night is generated from whatever the park is. Anything the redesign adds to the builder (keeper roads, service gates, themed areas, armouries) is also a place in the night. The night's lanes need to know the new pieces' footprints and which of them a player can enter.
