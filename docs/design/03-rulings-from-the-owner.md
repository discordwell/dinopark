# Rulings from the owner's playtest, 2026-12-17

The owner played the hosted build at `11b303a` and redirected the project. His words are in [`../owner-notes.md`](../owner-notes.md) and win over everything else. This file says what the coordinator decided from them, so that every lane builds the same game. It continues the numbering of [`02-rulings-from-play.md`](02-rulings-from-play.md). Where a ruling here disagrees with `00-frame.md`, `01-mechanics.md` or an earlier ruling, this one stands until those documents are brought into line.

A `[...]` in the owner's notes marks a passage he set aside on purpose. Nothing here designs for what it held.

Each ruling says whose it is: **Owner** quotes him, **Reading** is the coordinator's interpretation and can be changed.

## The two halves

**R31. Until the break the player has no body (Owner).** "As a person you don't really exist in the game world until breakout." "until the big break you never see your character in the world." Every first-person moment before the breach is removed: the demo walk into the pen, the pen inspections, the test ride (rules 5 and 42 of the mechanics), any view of the founder, any hands, any first-person camera.

**R32. The switch is a complete surprise (Owner).** "the point of the perspective switch from isometric 2D to 3D is that it comes as a complete surprise." Nothing a player sees before the break may hint that a first-person game exists: no tooltip, key hint, loading line, tip, page title, link to the asset viewer, save label or help text. This binds the game's own pages. The README and STATUS may say it for developers, below a spoiler line.

**R33. Personal risk in the first half is a choice without a camera (Reading).** The owner's older line stands beside the new one: "some risks you can only see when your character gets into the pens himself. The game says it's risky but it isn't." For now the three risk acts that were walks (the demo, an inspection, the test ride) are choices on the builder and the console that resolve at once: the same effect on risk, on what is found and on who is where at the break, with a result in a line. R39 replaces them with where you sit.

**R34. The seed starts built (Owner, Reading).** "being forced to manually build initial stuff for the park, is not very exciting. I have to click to put down a visitor center. Okay why?" The visitor center and the research lab stand when the game starts, placed by the game. The first thing the player does by hand is the first choice with a decision in it: which animal, where its pen goes, where guests look at it. A click with no decision in it is removed wherever it is found.

**R35. Few words (Owner, Reading).** "There's way too much text." One instruction on screen at a time. A part appears in the palette when the round introduces it. A number appears when the player has done something that moves it. Tables and breakdowns are one click away, never open by default.

**R36. The advisor (Owner's lines, Reading for the role).** The builder has one voice, an advisor from the lab who talks to the boss a line at a time. These lines are the owner's, used word for word and marked in the code with a dated comment:

- “Underwhelmed? That’s apex predators for you.” Said when the player's first large predator arrives: a first-half scene in which it falls short of the film in the player's head.
- "What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!"
- "Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!"

Every other line the advisor says is written to match that voice and kept short.

**R37. The detail are people before they are lives (Owner, Reading).** "somebody is being dropped from the rota ... I don't know who these people are. I presume they're hired security guards." The rota messages are removed now. The six members of the detail are introduced in the first half the way a city builder would: a face and a name on the security station each one staffs, the same names on the console in the small breaches. Until that exists the first half does not name them.

**R50. A diplodocus (Owner's lines, Reading).** The advisor recommends "a diplodocus that’ll eat from their hands", and the notes offer "here’s the diplodocus pen and a jeep have fun". The park's animals gain a diplodocus: a very large, gentle herbivore whose exhibit is guests feeding it by hand, high appeal and almost no fear. It arrives with the new art. Until it exists the advisor's line that names it stays switched off.

## The first half as a picture

**R38. The builder is an isometric city builder (Owner).** "It should feel visually kind of like almost 2D isometric ... You can zoom in and zoom out but the city builder aspect should be bright ... not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors." "You can see people walking around the park but it's all isometric city-builder style." A fixed isometric angle, no perspective, no tilt, no horizon, at every zoom. Small people walk the park. The art is original: the games he named are a reference for the kind of picture, never for its contents.

**R39. You occupy a command center, shown by a purple glow (Owner, Reading).** "there's a purple glow to show which command center you're occupying." The player may build more than one command center and move between them. Reading: where you sit is the personal risk of the first half. A command center close to the pens shows what a far one cannot (what an inspection found, faster response in a small breach, a better rating). The game calls it risky. It is not, until the break, when the one you occupy is the dome the claw comes through and the place you walk out from. A far bolt-hole is safe until the IPO, as before. This replaces R33's stand-in choices.

## The break

**R40. The cut changes the medium (Owner).** "when the break happens the PoV switches to low-poly PS style visuals." "you go from this sort of bright almost cartoony vision of what's going on to basically horror." The breach is first person, lowish-poly, in the manner of first-PlayStation horror: low-resolution textures that suggest more than they show, darkness and fog that hide the draw distance, harsh small pools of light, grime on the same happy buildings, animals and faces slightly wrong, the camera at the height of prey. Not glitch art: he warned against reading "fucked-up textures" literally. The player must recognise the cheerful buildings they placed. Every asset has a builder form and a breach form that are plainly the same thing.

**R41. The opening scene, beat for beat (Owner).** It is the player's "first experience of the 3D world".

1. The view cuts to first person inside the command center the player occupies.
2. "like a second later a dinosaur claw rips through the command center dome and grabs a dude." The dude is a member of the detail: this is the initial cull.
3. "There's a tunnel at the back that you entered from so you basically have to run through it; a velociraptor will jump in and chase you if you're slow."
4. "You shut the door on it and you're outside, in the actual point from where it exists in your citybuiidet." The door is at the end of the tunnel; the player shuts it by hand. Outside is where that command center stands in the park they built.
5. "your character pans his view and a large dino just chomps a small dino in front of you." The game turns the view; the player does not.
6. The player picks up the map (R42).
7. "This is the sneaking part."

A rough version that hits all seven beats comes before a polished one that hits some. It is judged by one thing: "a danger that was abstract becomes suddenly real because you are not a disembodied mind you are a monkey."

**R42. The map (Owner).** "a map that looks a lot like a zoomed out isometric view of your park, and if you look at it for a while there's a medium-sized circle that zooms in to where your are. When something has changed (probably broken) he'll note it on the map in blue ink." The map is a picture of the builder's own view of the player's park, held in the hand. It shows no marker for the player at first; after a few seconds of looking a circle closes in on where they are. What has changed since the picture was taken (a broken fence, a dead relay, a wreck) is written on it in blue ink as the player comes across it. It replaces the overlay map.

## The breach

**R43. The truce (Owner).** "Yes the dinosaurs do in fact have a truce." Alone and quiet, the player is mostly ignored, down to "the tiny ones that would normally ignore you". Reading: the truce is the breach's resting state. Each animal or pack is ignoring, warning or hostile. Loud acts break the truce where they are heard: a shot, a sprint, a flare, a relay coming on. The animal that broke into the command center hunts by its own rules as before.

**R44. A companion breaks the truce (Owner).** "later on you'll get an NPC and if you stay too close for too long any Dino who sees you, even the tiny ones that would normally ignore you, starts shadowing you and hissing a warning. Then you fucking die as every nearby 'saur homes in on you with extreme prejudice and your squad won't take one for the team the second time." Staying close to a member of the detail for too long in sight of any animal starts the warning: it shadows and hisses. Keep it up and every nearby animal comes. Reading: the first time, a member takes the hit as the life system says; from the second time on, nobody does and the death is the player's.

**R45. You are weak (Owner).** "As yourself, you are slower and your vision is blurrier." The player walks slower than every hunter and sees less sharply than the builder ever showed. Reading: the breach starts unarmed. Weapons, rounds and lives come from the security stations, as the regulation line already promised.

**R46. What stands (Owner's older paragraphs).** The detail take what would be a lethal hit; members scattered by cowboy moves have to be found; nobody dies offscreen after the cull; breakages across the park must be fixed before the strongpoint's door opens; contain or escape is offered only if the first half went well; the regulation sentence; the funding rounds; two hours for a run. R28 to R30 stand where the truce leaves them standing.

## The art

**R47. The art starts again, all of it by Astra (Owner).** "the visuals are not Astra 6.3 ultra quality unfortunately. They're kind of janky ... you really maybe just start the visual stuff from scratch." The canopy style and its 68 assets are retired as the look of the game. They stay as stand-ins until replaced, so the build stays playable. The registry, the names, the viewer and the screenshot tools stay. Fewer assets per job, a brief per batch, and a second pass from photographs every time.

**R48. A look test first (Owner's agent, adopted).** Three candidate pairs of looks from Astra, each showing one spot twice: a pen, an animal, the visitor center, a path and guests in the builder look, then the same spot from eye height in the breach look. A blind panel picks. The candidates go on the hosted site on a page the game does not link to, and STATUS names the page and the pick. Nobody waits for the owner: the pick is built on, and he corrects what he sees.

**R49. The order of the new art.** What the player meets first is made first: the builder's ground, buildings, pens, people and animals; then the opening scene's set (the dome, the tunnel, the door, the claw, the map); then the rest of the breach.

## The opening and the truce in rules

These settle what the owner's scene and the truce need from the rules where his notes are silent. All are readings.

**R51. The opening is part of the breach's state, in phases.** `dome`, `tunnel`, `door`, `outside`, `map`, then `sneak`, which is the breach proper. The command center's inside (a domed room with the console, and a tunnel at the back that ends in a door) is one fixed layout in metres, the same for every park. Its door opens onto the cell outside the command center the player occupied, facing away from it.

- `dome`: the player can look but the claw comes about a second after the cut. It takes a member of the detail who was in the room. Then the player can move. Staying in the room more than a few seconds after the grab is death.
- `tunnel`: a velociraptor comes in behind the player a set time after the grab. It is faster than a walk and slower than a sprint over the tunnel's length, so a player who runs at once makes the door and one who hesitates does not.
- `door`: the player shuts the door by holding use at it. Shut in time, the raptor hits the door. Too late is death.
- A death anywhere in the opening restarts it at the grab. It costs no member and is not counted on the ending card: the scene is there to be felt, not to be failed.
- `outside`: the game turns the player's view, over about four seconds, to a large animal taking a small one a few cells away. The pair are placed by the level for this purpose. The player cannot move or look until it ends.
- `map`: the map lies at the door. Picking it up (use) ends the opening.

**R52. You leave alone.** The owner: "later on you'll get an NPC". This overturns the earlier ruling that one member always leaves the bunker with you. The member in the room is the one the claw takes. The others are at security stations, as before, and the first one found is the first companion.

**R53. Unarmed, slow, blurred.** The breach starts with no weapon and no flare. The first security station gives the rifle, rounds and a flare, and saves. Walking is slower than every animal that hunts; a sprint is short and loud. The view is blurred beyond a short distance (a number the screen reads from the data tables).

**R54. Attention.** Every animal or pack is `ignoring`, `warning` or `hostile`. Under the truce everything starts `ignoring` unless a rule says otherwise. A loud act (a shot, a sprint's footfalls, a flare, a relay coming on, a door) makes those that hear it `hostile` for a time, within a radius set per act; after that time without a new cause they return to `ignoring`. A quiet player walking past an `ignoring` animal is left alone at any distance, though large animals still hurt what blunders into them. What was already true and stands: a relay coming on wakes its packs (R19, now by its noise); the animal that broke into the command center hunts in strikes with its call first; R29 and R30.

**R55. The companion rule.** While a member of the detail is within a few metres of the player and any animal can see them, a clock runs. Past a first mark, every animal that sees them goes to `warning`: it shadows the player and hisses. Past a second mark, every animal within a wide radius goes `hostile` at once. Moving away from the companion runs the clock back. Members follow at a distance by themselves; standing next to one is the player's own doing. The first time the second mark is reached, a member takes the hit as a life. From the second time on in the same breach, none does.

**R56. The map's state.** The breach keeps: whether the map is picked up, how long it has been held up without a break (the position circle shows after about three seconds and closes in), and the list of notes in blue ink. A note is made when the player first comes within sight of something that differs from the park as built: a fence bay down, a relay dead, a wreck, a body, a building broken into. Each note has a place and a kind. Restored relays are noted too.


**R57. Darkness hides the world, never the way.** A reading, made after the first frames of the breach in the picked look: the panel asked for black beyond the lamps, and in black a player cannot tell where to walk. Lights are seen as small hard points long before what they light: a walk lamp with power, a security station's window, a gate's red beacon, a relay's lamp and the strongpoint show through the dark to about 120 m, while geometry still ends where the fog closes. A dead lamp shows nothing. So the walk is a line of lights where it has power and a gap where it has none, a station is a light to walk toward, and a relay coming on visibly lights a stretch of park, which is the breach's reward. Near the eye, the walk's edge separates from the lawn, so the paving can be followed without the map.

**R58. The picked look.** A blind panel of five judges picked the candidate "brochure" on 2026-12-17 (all five first), and the coordinator agreed. Its packet is [`docs/art/looks/brochure.md`](../art/looks/brochure.md). The park is Caldera Reserve; its mascot is Pip. The builder is real 3D under a fixed orthographic camera (45 degrees round, 30 degrees up) with flat inks and one projected shadow. The breach renders at 320 by 180 with hard pixels, RGB555 and an ordered dither, black beyond the lamps, signal red the one colour kept. Every asset is one file with both forms, asked for by name and look. The panel's standing warning: the mascot is the thing the owner is likeliest to find too cartoony; it was drawn calmer in the second pass and stays under review.

**R59. The sneaking is by sight (a reading; amends R43 and R54).** The first run of the truce as R43 read it showed the fault: a quiet player walked for a minute past twelve compies at one metre and nothing happened, and the danger the opening sets up went abstract again. The owner's sentence names "the tiny ones that would normally ignore you", so the others do not. Reading: the small ones (compies, gallimimus) and the plant-eaters ignore a quiet player, as before. A hunter (velociraptor, dilophosaurus, the large predator) that can see the player notices: a clock runs while it has line of sight within its sight range, the animal goes to `warning` at a first mark (it turns to face you, shadows you and hisses: the same warning the owner describes) and `hostile` at a second. Breaking line of sight or backing out of range runs the clock back. Sight range is short in the dark and long when the player stands in a lamp's light or sprints, so the lights that show the way (R57) also show you. Noise still works as R54 has it. Every state is something the player can read from the animal's pose alone: no meter. The tiny ones join in only under the companion rule, as he wrote.

**R60. The first rifle is not at the door (amends R53).** Measured: the unarmed stretch was one or two percent of the breach, about seven seconds, because the nearest station is one cell from the door. The stations near the door are dark: a refuge that saves, with no one in it and nothing in its locker. The first staffed station, with the rifle, rounds, a flare and a member, is far enough that a first-time player spends two to three minutes unarmed, crossing at least one hunter's ground.

**R61. A relay wakes its own (amends R19 and R54).** Bringing a relay on is loud at the relay. Its own packs go to `warning` first and turn hostile a few seconds later, so the player sees it coming and can choose where to stand. It does not wake the packs of other relays unless they are within the ordinary noise radius.

**R62. The companion closes up (amends R55).** Measured: with members trailing six metres behind, the companion clock fired once in 348 runs, so the owner's moment would never be seen. A member walks close behind the player, about three metres, and closes to two when the player stands still. The clock runs whenever a hunter or a small one can see the two of them together; to stop it the player keeps moving or leaves the member at a station (use on a member at a station door: they wait there; use again: they come). The first break still costs a member, and from the second nobody steps in.

**R63. A station's door is quiet.** A death caused by opening a refuge's door, from animals 34 m away that the player could not see, is arbitrary. Doors that make noise: the opening's door and a pen's gate.

**R64. The opening forgives a moment (amends R51).** Measured: a player who hesitates 1.5 s is caught, and a person must realise what happened, turn round and find the run key. Running at once, the door shuts with the raptor well behind; hesitating up to about three seconds still makes the door with it at your heels; walking the tunnel never does. The owner: "a velociraptor will jump in and chase you if you're slow."

**R65. Keeper tunnels stay** as the way to cross a hunter's ground unseen (R59 gives them their reason again). If runs under R59 still never use one, they are cut in the next round.

## From a first-timer's play of the whole game (2026-12-17)

An agent played trunk at `365ed2f` from the screen only, with real clicks and keys and no knowledge of the code: `docs/play/first-timer/README.md`, 21 findings with frames. The cut surprised it completely. It also took 17 minutes to close a walk because nothing names the visitor center, built what the advisor asked for and ended with a park valued at $7.8M against a gate of $355M, missed the IPO twice, was sold at -$4M, and never got out of the dome. The scripted personas all reach the IPO; a person who does what the game says does not. These rulings are readings; the owner's sentences they rest on are quoted.

**R66. The valuation is the first half's game, and it is on the screen while you build.** "Probably like an IPO mechanic where you’re incentivized to build the most dangerous park you can survive." An incentive nobody can see is not one. From Series A the top bar shows the value against what the IPO needs as one bar, and every part in the hand shows what placing it there would do to the value before the click, in the same units, so the player learns by building that a scarier animal closer to the guests is worth more and a heavier fence less. No table.

**R67. Doing what the game asks never ruins the park.** A player who does only what the advisor says, in the order it says it, reaches the first bell with a park worth at least two thirds of what the IPO needs, and the advisor's next line names the thing that closes the gap (an animal, a fence, a distance), not a sum. Meeting the regulation costs money, not most of the park's value: the stations the regulation requires may not take more than about a tenth of the value between them. A scripted player that only follows the advisor is added to the batch and held to this.

**R68. Every operations day ends with something that happened.** One line and one number that moved, tied to a place on the map: what the guests loved, what it earned, what nearly went wrong and where. A day on which nothing happens is a day the player waited through.

**R69. The valuation is never below zero**, and a park that cannot make the bell says why in the park's own terms. Missing the bell twice still sells the park and still leads to opening day (no ending before the break: the surprise depends on it); the sale card stays.

**R70. A small breakout is seen.** On the console the loose animal is drawn outside its pen where it is, the team sent is seen going from its station, and the line says who is at risk (guests, or the team) with the member's face once R37's portraits are in. An animal reported loose while it stands in its pen is a bug.

**R71. The dome is a room, and a second try is easier than the first (amends R51, R64).** The console and the dome's wall stop the player; the picture at the front of the dome shows the torn roof and the night above, never an open park at floor height that reads as a way out. The first try is the owner's scene as written. After a catch, the restart leaves the player already turned toward the tunnel (the claw's swipe throws them round), with the tunnel's mouth lit and in the middle of the view, and each further catch gives the raptor's drop another second. The run line stays. Nobody fails this scene more than a few times.

## From the sneaking's measurements (2026-12-17, 60 seeds, three personas, two profiles)

Every breach ends. A first-timer is unarmed for one to nearly three minutes in the larger parks. What the numbers show against the owner's words: careless players die mostly to compies woken by a sprint or a relay, the careful park's player is unarmed for 14 seconds, and one shot can wake four packs and turn a run into 80 minutes.

**R72. The small ones never hunt you for noise (Owner, Reading).** "any Dino who sees you, even the tiny ones that would normally ignore you, starts shadowing you and hissing a warning." The tiny ones normally ignore you: that is his rule. Compies and gallimimus do not turn on a player for a shot, a sprint, a flare or a relay; noise makes them scatter, which a hunter may notice and a player can read. They turn on you only when the truce breaks through the companion (R55, R62), when "every nearby 'saur homes in". A player's deaths come from hunters they could see, or from that moment.

**R73. One act wakes one thing.** A shot, a sprint or a relay brings the nearest hunting pack that hears it, with its warning first (R61), not every pack in range; a second act while the first pack is hostile may bring a second. A run where one shot wakes four packs is a grind, not a scare. Target for a careless first-timer: one to three deaths a run in every park shape, never a run over about 35 minutes.

**R74. No park arms you at the door (amends R60).** In every park, whatever its size, the walk from the door to the first rifle is at least about a minute and a half for a first-timer and crosses or skirts one hunter's ground. In a small, careful park that means the staffed station is the far one. A park with no hunters at all (only plant-eaters and small ones) still has the animal that broke into the command center abroad.

## From the economy's first measurements (2026-12-17)

Following the advisor now makes the IPO at the first bell, in 12 builder commands and three minutes of console. That fixes the first-timer's ruin and overshoots: a first half that short has few decisions, and it builds a park too small to be worth escaping from at night ("they should experience as much of the park as possible; they took the time to build it after all").

**R75. The first half is long enough to be the game, and the player decides (amends R67).** "Probably like an IPO mechanic where you’re incentivized to build the most dangerous park you can survive." The advisor leads by the hand through the seed round and up to the first opening day: an animal, its pen, a view, the walk, the station the regulation requires. That park is worth about two thirds of what the IPO needs (R67's floor stands; it is not exceeded by following alone). From then on the advisor steps back. The gauge shows the gap, the part in the hand shows what it would do to the value (R66), each day's result shows what the guests loved and what nearly went wrong (R68), and the money the opening days earn is what the next round is built with. The advisor names a move only when the player has stalled for a round or missed a bell. Closing the last third is the player's own choice of danger: a scarier animal, a closer view, a lighter fence, a nearer seat (R39). Measured targets: a sensible first-timer rings the bell after two or three rounds of building with opening days between, in 35 to 50 minutes, with a park of at least five pens on a walk of twenty cells or more; nobody who keeps building is sold. A scripted player that follows the advisor while it leads and then picks by the value shown in the hand is held to this.

**R76. The value does not lurch while you edit.** While a walk is open or being re-routed the gauge holds the park's value as it last stood finished, marked as pending, with what finishing would make it; it does not fall to a fraction and jump back. An animal bought before its view exists shows as an investment not yet seen ("out of sight"), not as a loss. No single ordinary move changes the value by more than about a quarter of the gate without the screen saying why.

## From the companion's moment as played (2026-12-17)

**R77. The first break is lived through (amends R55 and R62).** "Then you fucking die as every nearby 'saur homes in on you with extreme prejudice and your squad won't take one for the team the second time." The second time is only a threat if there was a first. Found by playing it with real keys: at the first break a pack's leaps landed in one tick and took both members and the player, or took the member and then the player a thirtieth of a second later; a person saw a reload and nothing else. Reading: at the first break in a breach, the first leap that would hit the player is taken by a member, who is seen to step in front and heard. That one hit costs one life, the member's. Every other leap already in the air at the player is spent, and the nearest animals fall on the member where they lie for about four seconds: that is the player's moment, and it is plainly a moment to run. Then they come, as any hostile animal does. One pounce never costs more than one life. From the second break on in the same breach nobody steps in, and the player dies as he wrote.

## From the second first-timer play (2026-12-17)

**R78. The walk lays itself (a reading; amends the walk's rules and R75).** A stranger who did exactly what the advisor said spent 37 of 44 minutes on the guest walk and never opened the park; the first play lost 17 minutes the same way ([`docs/play/first-timer/`](../play/first-timer/README.md)). The walk is the one tool in the first half a person fights, and none of that fight is a choice about danger. The owner asked for a city builder that feels "like a Pharaoh or Zeus": you place the thing, and a road is a drag. Rule: placing a viewing point at a pen's fence brings its own path. With no walk yet it runs from the visitor center; otherwise from the nearest walk cell. It finds its way round water, ridges and buildings, is paid by the cell, and is drawn in the ghost with its price before the click. Guests go out along it and come back. So a walk is always finished: there is no loop to close, no "walk's end" to find, and a park can open as soon as one animal can be seen. The guest-walk tool stays as a drag for a player who wants to shape the route (a loop, a short cut, the long way round past the big one); cells joined to the walk become part of it and the order of the stops follows the path, which Numbers may still change. Where no path exists the ghost says what is in the way. A pen nobody can see is marked on the map as unseen, by name. Measure: a first-timer goes from the Funded card to an open park in under about six minutes with no undo, and no state exists in which the park cannot open without the screen naming the pen and the reason. The time this frees is not idle time: R75's 35 to 50 minutes are spent choosing animals and danger.
