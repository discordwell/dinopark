# The second fight: wound, run, follow, come in (lane/pack, round six)

Chosen at the test door only (`&fight=wound`, read into `BreachState.fight`); absent, the night is today's. Raptor and dilophosaurus pairs only: compies, large animals and the big one keep their rules. Every number is `WOUND` in `src/core/data/animals.ts`.

**A pair's states** (each animal carries its pair's; `Actor.turned`):
1. **Whole** (no `turned`): today's hunt, unchanged: asleep, rises, shadows and hisses (05 rule 4), comes, shows itself a second in the frame (R154), crouches, leaps.
2. **Wounded**: a round that meets a whole one before its leap (any mode but `leap`) does not kill it: it is `damaged` and lives. A round in the leap, or on one already wounded, kills. Event `packWounded`; the view already limps a damaged walk and run (Astra's `limp`, `limpRun`).
3. **Running**: on that round, wound or kill, the pair turns from you and runs (mode `flee`, `WOUND.runSeconds`), the hurt one limping. Event `packRuns` (sound: the chitter going away). So do the pairs awake to you within the shot's earshot: they saw what the rifle does.
4. **Following in view**: then, for the night, each turned animal keeps `keepMetres` from you (the wounded farther, `keepHurtMetres`), on the edge of your frame (`keepDegrees` off your look, inside it), and walks with you; standing, it is drawn in Astra's `watch` (mode `wander`). Silent: no hiss, no tell, nothing on the screen but the animals. Event `packFollows` (sound's settle). A round at a follower is a round before its leap: it wounds or kills, and the pair runs again.
5. **Coming in**: only on easy prey. Every follower that has you in its line of sight (within `riseMetres`) rises at once, and that rise is the tell: 05 rule 4's warning pose and hiss for R81's 3 s (sound's hiss), then it comes as a whole pair comes, earning the frame for a second before it may strike (R154, R139). Event `packRises` with why. It hunts until its leap ends, a round turns it again, or it loses you; then it falls back to following (`packFollows`).

**Easy prey, in the rules' terms**: the rifle holds no round (`rounds === 0`, from the shot that spends the last one: the next press is the click), a state: a follower that comes into sight of an empty rifle rises then; or a hit has just landed on you or a man (`WOUND.hitSeconds`), a moment. Measured (pack-table.md): reading the whole hurt (until you mend) as easy prey made a slow player's hurt a spiral (17 to 37 rises a night, 4 nights in 10 lost on compact and sprawling), so the moment it is, 07's own words; undo `WOUND.risesWhileHurt` true.

**Where I read 07 rule 18 differently, and chose:**
- "Every pair of its zone": the test parks have no zones. The pair hit and the pairs awake to you within 48 m turn; sleeping pairs are met as today. Undo: `WOUND.witnessesTurn` false (only the pair hit).
- "When the rifle clicks empty": a player who counts and never clicks would never be easy prey, and the click would be the only way to lose. Empty is the state; the click is only the sound of it.
- "In view": the owner, "if the player doesn't see it it doesn't matter", and "You got tailed and ambushed when you were busy? Feels exactly the same as a bullshit scripted death." So followers stand inside the frame's edge, near enough to read in the dark (16 m, the wounded 24 m), and two tells come before any strike: the rise (3 s) and the second in the frame.
- A wounded one comes in too, limping (`hurtPace`), and one more round kills it: so a kill in the leap (a short window, a hard shot) leaves one fewer to come later, and a wound (the long crouch, an easy shot) is safer now. That is the choice; with both a round a pair, neither is free.
- 07's line "maybe I should leave one alive" is words on screen; not built here.

**A clever player** shoots in the stalk or crouch to turn a pair with one round, never lets the rifle reach 0 with followers in sight (goes to a rack at 2), counts the eyes at the frame's edge, kills in the leap when sure, and when hurt makes for a lit station before the rise reaches it. **A careless one** fires until the rifle is empty, is hit, and every follower in sight rises at once.
