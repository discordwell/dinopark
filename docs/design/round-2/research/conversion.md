# Conversion: playing inside what you built

Web tools worked. **[read]**: I opened the page today. **[search]**: from today's search-result text only. **[memory]**: unchecked today.

## Findings

**Your build, seen from inside, is the payoff.**
- *Dungeon Keeper.* Molyneux: since you build your own dungeon, "it would be great to experience that dungeon as one of your creatures"; he wanted to go further but "didn't have the time". [read] https://www.gamedeveloper.com/business/let-the-lionheads-roar-a-1997-interview-with-peter-molyneux-demis-hassabis. The heroes who invade walk the corridors you dug. [memory]
- *SimCopter.* Fans "flocked in to tour their SimCity 2000 creations in 3D", and missions gave "structure to the exploration of a beloved city". [read] https://www.hardcoregaming101.net/simcopter/. The builder secretly set the difficulty: you fetch police from a police station's roof, imported cities need more stations "to allow for speedier dispatches", and a "well thought out city" built on highways is "a pain" because emergency vehicles cannot use them. [search] https://en.wikipedia.org/wiki/SimCopter, https://www.mobygames.com/game/973/simcopter/reviews/windows/
- *Prison Architect, Escape Mode.* You play an inmate in your own prison or in a downloaded one. It "flips the game on its head": you "personally do everything" you once watched. [read, truncated] https://www.pcgamer.com/au/prison-architect-escape-mode/
- *Dwarf Fortress.* Adventure mode lets you walk into your fallen fortress, "guarded by the creatures that ended your fortress". [search] https://dwarffortresswiki.org/index.php/23a:Adventure_mode

**The halves must feed each other, and each must be a whole game.**
- *ActRaiser.* Each region runs action, then sim, then action. Your action score raises the region's population cap, and the sim supplies the magic you use in action. [search] https://en.wikipedia.org/wiki/ActRaiser. Reviews call the sim the weaker half, and ActRaiser 2 dropped it. [search] Monster lairs raid the town until you build over them. [memory]
- *Spore.* Soren Johnson: "the play at each stage was fairly shallow because the team was making five games at once ... making one good game is usually hard enough." [read] https://gamingbolt.com/?p=174091. Critics read the first four stages as "prolonged tutorials". [search]
- *Brütal Legend.* The marketing hid the RTS, and Schafer later blamed "poor messaging". He wrote a letter telling players not to play it as an RTS, and a reviewer found the stage battles "never fully explained". [search] https://gamingbolt.com/brutal-legend-suffered-because-of-poor-messaging-says-tim-schafer, https://kotaku.com/tim-schafer-explains-how-to-play-brutal-legend-453112113. The postmortem: "we had no idea how to make an RTS". [read] https://www.gamedeveloper.com/pc/postmortem-behind-the-scenes-of-i-brutal-legend-i-
- *Inscryption.* Act 2 changes genre but keeps the card rules, and losing there costs nothing. [search] https://en.wikipedia.org/wiki/Inscryption
- *Evil Genius.* Agents raid the lair you built, but they "go into your base without much fuss" and "I was still not getting any warnings from my cameras". [read] https://www.gamedeveloper.com/design/missed-it-by-that-much-or-when-great-games-go-bad-the-world-domination-part-

**Hidden consequences feel fair when the game shows it keeps score, and unfair when players can game them.**
- *Undertale.* Flowey turns up after you kill Toriel, even if you killed him in an earlier run, and he knows you. Endings change after a reset. [search] https://undertale.wiki/w/Genocide_Route. The opening teaches mercy, so later judgement is about something you chose. [memory]
- *RimWorld.* Raid size scales with colony wealth, so players practise "wealth management" to shrink raids. A "wealth-independent" mode was added. [search] https://rimworldwiki.com/wiki/Raid_points
- *Super Mario Maker.* You can upload a course only after clearing it yourself. [search] https://microsite.nintendo-europe.com/super-mario-maker-manual/enGB/page_05.html

**Attachment is cheap if it can be lost.**
- *XCOM.* Producer Garth DeAngelis: "you can name a character after a relative and customize their look"; it "means something" because "your soldiers can die, for good". Losing his mom was "heart-wrenching!" [read] https://gamedeveloper.com/business/how-i-xcom-i-enables-players-to-tell-their-own-stories. The memorial lists each soldier's kills and last operation. [search] https://kotaku.com/remembering-the-fallen-and-the-decisions-for-which-the-5916627

**The switch.**
- *Doki Doki Literature Club.* Players come in "making fun of it as a tropey anime game" and end up "caring about the characters (and possibly very scared of them)". [read] https://kotaku.com/doki-doki-literature-clubs-horror-was-born-from-a-love-1819724999. It was free because Salvato feared that buyers would feel ripped off. [search, TV Tropes] The turn lands at a chapter's end and works through the dating sim's own UI. [memory]
- *Frog Fractions.* Its edutainment opening is camouflage. To surprise players who now expected a surprise, Crawford hid the sequel: "I would not put my name on it." [read] https://gamedeveloper.com/design/-i-frog-fractions-2-i-surprising-players-who-expect-to-be-surprised

## What this means for Dinopark

1. **One table, two uses.** One table in code gives each builder object type (six at most) a day job and a night role. Keeper gate: the feeding route, then a shortcut. Security station: coverage, then light, ammo and a posted guard. Armory: a compliance cost, then the rifles. Fence grade: the odds of a breakout, then which animals are loose. The night adds nothing the player did not build, apart from the opening set. (SimCopter, Dungeon Keeper)
2. **Coverage circles by day are pools of light by night.** The regulation overlay ("a station within 500 m of every main path") draws circles. At night each circle is the exact area where that station's lamps shine, its guard can step in and its rack refills. The player studied those shapes all week, so the night is fair, yet nothing in the day hints at it. (SimCopter, Undertale)
3. **Rebalance by moving errands, never by scaling numbers.** The generator places the broken relays and the exit key so that the shortest walk through them all is 350 to 550 m of path. A park built for an easy exit gets sent around; a sprawling one gets errands nearby. No hidden multiplier on animals, health or damage exists to game. (RimWorld)
4. **Clear check before serving.** When the switch fires, the generator builds the path graph and runs the scripted first-timer on it. If either fails, it moves the errands and tries again. One finished park, already proved, ships with a debug option that drops straight into the attack. It is the owner's test save and the park the night is tuned on. (Mario Maker, Prison Architect)
5. **Name animals and guards, and tie each to a place.** Each hatchling gets a generated name, editable in one click and shown on its pen sign. Each guard is posted to a station the player built and earns a nickname by stopping a daytime breakout. A guard who dies at night is written in blue ink where it happened, and the score screen lists the fallen with their stations and deeds. (XCOM; answers "I don't know who these people are")
6. **The breach fires on a placement, not a clock.** Passing the IPO threshold arms the breach. It fires when the player confirms the next new exhibit or zone. Good security holds off the arming by days, up to a hard cap. The half-placed exhibit stays at night as staked-out scaffolding. (The owner's "planning a new bit"; DDLC)
7. **The first 30 seconds: recognition, then one verb.** Out of the tunnel the camera faces the player's last build site. The first animal seen is a named one from the nearest pen, at a distance, under its tag. No new text appears until the map. (Dungeon Keeper, SimCopter)
8. **The night's verbs are the day's verbs.** Mending a weak post with the wrench becomes holding E at a relay. Sending the team to a siren becomes a guard stepping in. The map is the builder's own view. Only walking and shooting are new. (ActRaiser, Inscryption)

## Traps

1. **Teaching the second genre through its hardest test** (*Brütal Legend*). Nobody explained the stage battles, and the designer had to write a letter on how to play. The night teaches by doing in its first minute and asks for no mastery.
2. **Two thin games** (*Spore*, *ActRaiser*). Stages were watered down, early ones read as tutorials, and a sequel cut the weaker half. A builder that reads as a prologue earns no investment, and the conversion has nothing to burn.
3. **A difficulty multiplier players can see** (*RimWorld*). Wealth-scaled raids bred "wealth management". Once players find what makes the game harder, managing it becomes the game.
