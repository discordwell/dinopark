# 08: finding your way out

Written 2026-12-19 by the owner's side, from two messages of his sent about 21:00Z and a third at 22:15Z. His words
are whole in [`../owner-notes.md`](../owner-notes.md) under "The map, the air, and the coward's way out", "Zone control
and the keeper tunnels" and "Jeeps, tamed mounts, blood and the growl". Where this document quotes him the quote is exact. Everything marked **[mine]** is a gap I filled and
is his to overturn; section 13 lists them.

This document changes parts of 05 (the night), 06 and 07 (the island). Section 11 says which. It is a design to build
from in two steps: section 12 says what can be built on today's night at once and what needs a design round first.

## 1. What changes, in one table

| His words | What it means |
|---|---|
| "we do not want a guiding arrow" | No arrow on the screen, no mark over a job, no lit trail that leads to the next one. The player reads a map. |
| "the game does not pause while you look at the map" | The map is held in the hands. The night goes on behind it. |
| "a circle where it's like, 'I'm approximately here.'" | The map shows about where you are and about which way you face. Looking for a while makes both exact. |
| "There's always a checkpoint and a pistol." | Every tunnel from a command center ends at a guard checkpoint, built without a click. The character takes a pistol and the map there, in a short scene. |
| "The map is of the park in a pristine state." | The map shows what the player built. It shows nothing the night did to it. |
| "The game basically lies to you a little bit" | The first objective is the airfield or the town. On arrival it is not enough, and the real places to go are marked. |
| "shut off the sensors that are detecting a breach ... for each zone" | The real places are one room in each zone. The first-person game is going from zone to zone. |
| "You pretty much have to go through a pen." | Each of those rooms is reached through a pen, and the pen's animal is still in it. |
| "you can catch a jeep ... once you get out of your car, you're going to have to hide" | Between zones there are jeeps and tamed animals to ride. Both are fast and both are noticed. |
| "the order in which you get to different zones will determine how well defended and how messed up they are" | The island gets worse as the night goes on. Which zone to do first is a real choice. |
| "Let's not have a danger glow ... you hear them growl" | Danger is heard, with a direction. Red on the screen means one thing: the player's own blood. |
| "your air power is going to be forcibly grounded" | No helicopter ever saves the player. Storms or flying animals see to it. |
| "you switch from primary mode to RTS mode" | Small breakouts by day are fought on a second screen. The big one starts on that screen. |
| "signal the all clear ... at the expense of your guests" | One choice, made in seconds, before the first-person night: the coward's way out. |

## 2. The map

### 2.1 Nothing points the way

Deleted from the night: the guiding arrow in every form, the mark that hangs over a job, the corner sign that counts
jobs, and any light laid to lead from one job to the next **[mine: the last one; a lit trail is an arrow by another
name]**. Lamps stay on the things the player built, because a lamp on a tower or a gate is a landmark that can be
matched to the map.

His: "It should indicate that you need to look at the map." So the only prompt is a small picture of the folded map
with its key, shown when an objective is new or has changed, and gone the moment the map is opened **[mine]**.

### 2.2 Holding it

- M raises the map and M lowers it. The night does not pause. His, on 2026-12-20: "Map tutorial should say to press M
  to bring up the map."
- The map fills the lower two thirds of the view. The top third still shows the world **[mine]**.
- While it is up the weapon is lowered and cannot fire, and the player walks but cannot run **[mine]**. This is what
  makes looking a risk. Lowering the map is instant.
- Warnings still work with the map up, because they are sounds (section 10). A player caught reading the map heard a
  growl first.
- The map cannot be read while driving or riding (section 5.6) **[mine]**. The player stops to look.

### 2.3 The circle and the fan

His: "when you look at your map, it takes you a little while to figure out exactly where you are and where you're
facing, because where you're facing is important". And: "That does seem a little bit too hard" about making the
player do all of it unaided. So the character finds their bearings and the player waits and watches.

- The map does not turn with the player. North is always up **[mine]**. A map that turns would answer the facing
  question for free.
- **Where you are** is a pencil circle: "I'm approximately here." The true place is somewhere inside it, not at its
  centre **[mine]**; a circle centred on the truth would be a dot with decoration.
- **Which way you face** is a fan drawn from the circle. The true direction is somewhere inside the fan.
- Both tighten while the map is held up, and loosen while it is down. Starting numbers, to be tuned by play **[mine]**:

| | Loosest | Tightest, walking | Tightest, standing | Time from loosest to tightest, standing |
|---|---|---|---|---|
| Circle (radius) | 60 m | 12 m | 3 m | 5 s |
| Fan (half angle) | 90° | 30° | 8° | 5 s |

- With the map down, the circle grows by 1 m for each 8 m walked and the fan by 10° for each quarter turn; a run, a hit
  or a grab loosens both at four times that rate **[mine]**. A player who checks often waits a second. A player who ran
  from a pack for a minute waits five.
- **A sign settles it.** Standing within 5 m of a thing whose name is on the map (a pen's gate sign, a tower, a
  checkpoint, a zone's room) makes the circle tight the moment the map is raised **[mine]**. This teaches the habit
  that makes the mechanic kind: when lost, walk to something with a name.

### 2.4 What the map shows

- The park as the player built it, in the builder's own colours and shapes, so the player recognises it at once
  **[mine: the same picture]**. His: "The map has to be good enough to show the features".
- Objectives, highlighted: "Objectives are highlighted on your map."
- Points of interest, off until asked for: "You can also click to show points of interest, like places where you can
  get ammo, but you have to guide yourself."
- Nothing the night did. No animals, no bodies, no broken fences, no blocked ways, no wrecked helicopters. "Incidentally
  not everything is revealed on the map and this is important. The map is of the park in a pristine state."
- Marks are added in pencil, as the character would add them: a ring round a new objective, a cross through one done
  **[mine]**.

### 2.5 The lesson

His: "A very quick tutorial when you pick the map up, explaining what the circle and arrow represent (uncertainty).
It'll say something like":

> "You built this park... you do remember how to find your way around, don't you? If you ever get lost, you can look
> at the map for a bit to get your bearings."

Then, on its own line, "Press M to bring up the map." **[mine: the wording; the instruction to say it is his]**

His line is shown once, the first time the map is in the hands, marked in the code as his with the date. Under it the
map's margin carries two small drawings with two words each, "about here" by a circle and "facing about so" by a fan
**[mine]**. No other text. At the checkpoint the circle is tight, because the character knows where the tunnel comes
out; the player first sees it loose after their first walk.

### 2.6 What other games show

[`../research/maps-and-bearings.md`](../research/maps-and-bearings.md) reads twenty games with held or markerless maps,
each claim checked against its page. What it changes here:

- **Nobody has shipped this.** No game was found whose position circle tightens, or whose facing steadies, while the
  player looks. The nearest are a submarine game whose plotted position decays unless an officer works the chart, and
  one where a passer-by marks your place only while the map stays open. So the numbers in 2.3 have no precedent and are
  settled by a prototype and by play, not by argument.
- **Vague, never wrong.** The circle always contains the true place and the fan the true facing. Players forgive a map
  that is unsure and read one that is wrong as a bug. This was already 2.3's rule; it now has a source.
- **Wreckage must look like wreckage.** Wherever the night differs from the map (a flattened fence, a blocked path), the
  ground shows plainly that the night did it, or players blame the map. No shipped game was found whose map shows a
  place as it was before a disaster, so this too is new.
- **Landmarks carry the whole mechanic.** From any point on a main path, at least one lit thing that is drawn on the
  map is in view; every objective and every weapon station stands beside something tall that shows on both the map
  and the skyline. In this game the player placed those things by day, so the builder must see to it: towers, gate
  signs and lamps come with what is built, as paths do **[mine: that the builder guarantees it]**.
- **Light decides where reading is quick.** In one game a held map is dark and hard to read in shade. Here: the circle
  tightens at half speed in the dark and at full speed under a working lamp **[from the research, inferred there]**.
  A lamp is then a place to read and a place to be seen.
- **Reading in the open should get you caught; reading with your back to a wall should not.** The time to tighten is
  tuned so that a pair can reach a player who reads in the open and a player against a fence usually finishes. The
  check is a record of where players are hurt with the map up.
- **Being lost must stay short.** Players of these games accept the effort when the world gives them things to check
  against. No source measures how long is too long; the playtests in section 12 ask whether it was frightening or
  tiresome.

## 3. The checkpoint

### 3.1 In the builder

His: "there's always a checkpoint at the tunnel to the command center, this is enforced when you build! and when I say
'enforced' what I really mean is not like it says, 'Oh you have to click it separately.' Just when you place the
command center and you place the tunnel, the exit of that tunnel, it just pops up. You don't control it."

So a guard checkpoint stands at every tunnel exit from the moment the tunnel is placed. It costs nothing, has no
button, and cannot be sold or moved apart from its tunnel. It is one of the things that build themselves, like a
pen's path.

### 3.2 The scene

His: "as you exit your character walks by the guard checkpoint ... they pick up a pistol that has been stashed there
... and picks up the map so you don't actually pick it up. It just happens."

- It plays in first person, a few seconds, with no cut to another camera **[mine, from his ruling that the view never
  cuts to a guard]**. Hands take the pistol from under the desk and the map from the wall. Then the lesson's line.
- Nobody can walk past the weapon or the map now. An agent playtester on the sprawling test park took the dead guard
  who held the rifle and the map for scenery and played 11 minutes 50 seconds unarmed. That cannot happen again.

### 3.3 The pistol, and the other guns

- The night starts with a pistol and few rounds: 7 **[mine]**. His earlier ruling stands: "giving you the rifle early
  and keeping a low ammo count" becomes a pistol at once and a low count.
- The rifle, his at 23:10Z: "I think that you have to find a rifle at a weapon station. You get a pistol along with a
  map because there's a little guard post outside and in the cutscene you pick both of them up." A weapon station is
  a thing the player built by day; it shows on the map as a point of interest when asked for. Which built thing it is
  (04's armoury, a guard station) is for the coordinator **[mine]**.
- Tranquilliser darts are in every zone's room, as many as can be carried (section 5.4).

## 4. The first objective, and what is true

His: "Your first objective is to go straight to the airfield or into town, where you can escape. Once you arrive, you
find that it's a bit harder than expected And you have to go around to these various sites and those will be marked on
your map. The game basically lies to you a little bit but that's intentional."

**What the map says at the checkpoint.** Two places are ringed: the airfield and the gate to town. The player chooses.

**What is true.**

- At the airfield: "when you get to the choppers they will have been completely destroyed." Nothing flies in either
  (section 6).
- At the town's side: "there's a containment barrier between the park and town that you simply can't cross. In an
  emergency it shuts, trapping everyone inside, and can only be opened by an all-clear from either the primary command
  hub or the detector stations."
- The primary command hub is the room the player was driven out of. So the all-clear has to come from the detectors,
  one in each zone (section 5). At either place the character rings those rooms on the map. These are his "various
  sites".

**His answer, at 22:45Z** (he was asked where the player finally gets out): "I did in fact change my mind. It first
points you towards the town and the airstrip. You find out very quickly that your ride out has gotten fucked up. You
can try to radio and then they'll be like, 'Oh we had to turn back,' or 'The storm is just too nasty.' You're going to
want to figure out another way. Then your player character will comment that, sort of, there is a way out to the town
but the gates are completely locked down as an emergency measure (that the town insisted on when the park was being
built). In order to do that you're going to have to get to the sensors that are holding the lockdown and jimmy with
them."

So, in order:

1. The map rings the town and the airstrip.
2. At the airstrip the ride out is wrecked. The player can try the radio. The answer is one of his two lines: with an
   aviary, "Oh we had to turn back"; in a storm, "The storm is just too nasty." Both are marked in the code as his.
3. The character says, in a line or two, that there is a way out to the town, and that its gates are locked down as an
   emergency measure. The character then rings the sensors on the map. The exact words are not his yet; a draft goes
   to him before it is built **[mine]**.
4. The way out is the gate to town, once the sensors in every zone have been dealt with.

**Why the gates lock.** His: "an emergency measure (that the town insisted on when the park was being built)". The
town did not want the animals, and the lockdown was its price for the lease. This can be shown by day without a word
about the night: the council's letter at the island's founding names the lockdown as a condition **[mine]**, and each
small breakout shuts the gate of the zone it happens in until that zone's sensors read clear, which the response screen
(section 7) shows shut and then open **[mine]**. The night is the same rule with every zone tripped at once and nobody
left at the hub to clear it.

**A player who goes to the town first** finds the gate shut, and the character says the same thing there **[mine]**.
The radio is at the airstrip only, so that player never hears the rescuers. The plane with missing parts in 07 section
11 goes, because an aircraft that can be mended contradicts "your air power is going to be forcibly grounded".

**The tour survives.** His earlier rule was that repairs send the player through the zones they built and cared
about. The detectors do that work now: one in each built zone, so the night visits everything the player made. Which
zones can be skipped, if any, is for the design round; my start is none **[mine]**, with the night's length held by
the number of zones a player has at the cut.

## 5. Each zone is a level

His: "the basic mechanic of the first person is going from zone to zone."

### 5.1 The room at the middle

His: "at the center of each zoo area, you have like a zoo control. This is basically where the keepers gather. You
know it has like access tunnels to all the pens ... This is also going to be like a large room. This is going to have
like medical facilities for dinosaurs. It'll have a lot of tranquilizer stuff."

This document calls it the zone's control room. On screen a zoo's is "Zoo control", his name.

- **In the builder:** "The game will basically force you to like build this zoo infrastructure. You can build it
  manually but it'll be like, 'Hey, you need maintenance access to all of these pens.' Generally this is done through
  underground and you build the one room and it just has like everything." So: the advisor says that line when a zone
  gets its second pen **[mine: the moment]**, one click builds the room, and a keeper tunnel lays itself to every pen,
  then and for each pen added later. A player who wants to can place the room themselves.
- 04's brown keeper lane and keeper yard become this: the lane is the tunnel seen from above, and the yard is the room
  **[mine]**. The builder keeps one idea for how keepers reach animals, not two.
- **Is it the command center?** He left this open: "So this is not the same as the. Command center per se. Maybe maybe
  it is." My answer is no **[mine]**. There is one command center in a park, it is where the player sits, and it is
  lost at the start of the night. There is one control room in each zone, and they are where the player must go. The
  first zoo has both, standing apart.

### 5.2 Zones with no zoo

His: "even if you don't have a zoo, if you have a dinosaur stable ... a hunting area ... an aviary ... a breeding
area. Those are primary areas. Even if you never built the zoo, there are some facilities that come with the area so
it basically gives you a prebuilt level."

Every kind of zone comes with its own room and its own ground, so every zone is a level without the player having
designed one:

| Zone | Its room | What the ground is like at night [mine] |
|---|---|---|
| Zoo | Zoo control, under the middle | Pens round a hub; fences, gates, towers |
| Stable | The stable block's tack room | Stalls and a yard; ridden animals know people |
| Hunting area | The hunters' lodge | Open ground with blinds; long sight lines |
| Aviary | The aviary's keeper room | A net overhead, torn |
| Breeding area | The hatchery | Small rooms, incubators, the young |

How these map onto 07's four settings for open land is for the design round.

### 5.3 Getting in

- "You can get in through the main entrance as well but it's going to be locked." The front door does not open
  tonight. Nothing on the night's side unlocks it **[mine]**.
- "The gates back in from the dinosaur exhibits are not locked because who would do that? If somebody falls in they
  need to be able to get out. It's like a wheel that you have to turn".
- "The keeper tunnels are like submarine doors. They're going to be hard for dinosaurs to access. It's a combination
  of a little tunnel and a hefty lock. This is something that's actually secure."
- "If it's a velociraptor or a small dinosaur, then you can build something that the dinosaur just can't get up. You
  could build a ladder for example."

So the way in is a hatch inside a pen: a low tunnel mouth with a wheel, or for a pen of small animals a ladder up to
it. Turning the wheel takes time, about 3 seconds, with the player's back to the pen **[mine: the time]**.

"You pretty much have to go through a pen. This makes it hard because the dinosaurs are going to be like patrolling
their pens ... the pen dinosaurs are the the dinosaur leaders." And: "You'll want to find a pen that you can access.
You might have to wander around a bit or you could get lucky, or take a risk, or kill the dinosaur if it's inside its
pen."

That gives the player four honest choices at every zone, and choosing is the game:

1. **Look for an empty pen.** Some animals have left theirs. It costs time on the surface.
2. **Wait for the animal to turn away.** It patrols; there are moments. It costs nerve.
3. **Kill it in its pen.** It costs rounds the player does not have many of, and a large animal is stunned, not
   killed, so for a large animal's pen this buys seconds only.
4. **Dart it first** (section 5.4), from outside the fence, and cross while it sleeps. It needs darts, which come from
   the room the player has not reached yet. So the first zone is always the hardest **[mine]**.

### 5.4 Inside

- It is safe. No animal gets in. The first hit mends here, as it does in 05's lit stations today, and those stations
  are replaced by these rooms **[mine]**.
- The detector: "you have to like shut off the sensors that are detecting a breach. There's like a manual thing that
  you have to do and you have to do that for each zone." One held action at one panel, a few seconds **[mine]**. The
  map's ring round this zone gets its cross.
- Darts: "You'll have all the tranq ammo that you can carry, keeping in mind that at this point you'd probably rather
  be killing the damn things than tranquilizing them." A dart gun hangs in every room. Darts are plentiful and slow;
  bullets are scarce and final **[mine, the rest of this point]**: a dart takes about 4 seconds to drop a raptor, which
  then sleeps about 3 minutes and wakes; a large animal needs three and only slows. A dart does nothing to a leap
  already begun. Darts are for the pen you are about to cross. Bullets are for the thing already on you.

### 5.5 Getting out

"Once you're inside you can then go to any pen. You can open the door. You might want to try a few doors. If the
dinosaurs see you go inside, they're going to be watching the exit so you'll have to pretty much exit some different
way, another way than you came in."

- The room has one tunnel to each pen of the zone. Each ends at a hatch with a small window **[mine: the window]**.
  Trying a door means looking through it, or opening it a hand's width.
- If an animal saw the player go in, it and its mate wait at that hatch. This follows 06's rule for the animals: what
  the player did not show them, they do not know. A player who got in unseen may leave by the same hatch.
- The hatch the player leaves by decides where in the zone they come up, so it is also the choice of route to the
  next zone. The map is read here, in safety, with a tight circle.

### 5.6 Between zones: jeeps and tamed animals

The zones of an island are far apart. He gave two ways to cross faster than on foot.

**A jeep.** "If it's like a safari area, you can catch a jeep. It's a bit of a drive. Driving is generally going to be
a fast way to travel although it might be fairly noticeable. The dinosaurs will certainly be attracted to it ...
Basically once you get out of your car, you're going to have to hide. You're going to have to book it and you're going
to have to stay undetected and you're going to have to hide."

- Jeeps stand where the player's safari zones put them by day. A zone with no safari has none **[mine]**.
- Nothing small catches a jeep on a track **[mine]**. The cost comes at the end of the drive: every animal that heard
  the engine comes to where it stopped. Starting numbers **[mine]**: heard across a whole zone; the first animals
  arrive 20 to 40 seconds after the engine stops.
- So the choices are where to stop and what to do in those seconds: stop short and walk the rest unseen, or stop at
  the pen and run for the hatch.
- Hiding and staying undetected are his words, and this night has no rules for them yet beyond 06's "what the player
  did not show them, they do not know". The design round writes them: what counts as cover, what an animal that lost
  the player does next, how the player knows they have been lost.

**A tamed animal.** "A tamed dinosaur: you can ride them. You can hop on one. you can pick up Dino treats in the
stables."

- Mounts are in the stable zones the player built. A treat is what lets the player mount one **[mine: he named the
  treats, not their use]**.
- A mount is faster than walking, slower than a jeep, and quiet **[mine]**. To the hunting animals it is food: "rideable
  dinosaurs will be eaten, most of them at least." A mount bolts when a pack closes, with or without its rider
  **[mine]**.

### 5.7 The later you come, the worse it is

"Generally the order in which you get to different zones will determine how well defended and how messed up they are.
if you have one remote to hit, then the dinosaurs will have had plenty of time to take control of the island. You can
base it a little bit on playtime but vehicles will be smashed and rideable dinosaurs will be eaten, most of them at
least."

On the jeeps: "They will smash some of them up, kind of in the same way that if you're in a creepy eldritch temple and
you killed all the cultists, maybe you just go around all the creepy-looking statues and you take a baseball bat to
them. They are the works of the enemy. There are a lot of Jeeps and They aren't necessarily going to get around to all
of them. If you're coming in near the beginning, it'll be very easy generally to find one because they haven't really
given a shit." And: "You can find a vehicle. Maybe you have to fix it because there's one that they didn't do."

A zone's state is fixed at the moment the player first enters it. It depends first on how many zones the player has
already cleared, and a little on the night's clock **[mine: the weighting, from "a little bit on playtime"]**:

| The zone is entered | Jeeps [mine] | Mounts [mine] | Men still holding out [mine] | The stable, the lodge, the rooms above ground |
|---|---|---|---|---|
| First or second | Most run | Most alive | A few, at their posts | As the day left them |
| In the middle | Some run; some need a fix | Some alive | One or two, hiding | Turned over |
| Last | All smashed but one, which needs a fix | One, or none | None | Wrecked; the animals hold it |

- A fix is one held action with a part found within sight of the jeep **[mine]**.
- This makes the map's first reading a plan. The far zone is cheapest to reach now and worst to reach last. The near
  zone can wait, but its jeeps will not.
- The control rooms underground never fall. His, at 23:10Z: "the underground keeper access rooms are never broken
  into." So the night can always be finished.

## 6. The air

### 6.1 By day

His: "helicopters are really good. You can shoot them and they can't really shoot back. They can't jump at you so
your park is going to want to have a couple of rapid response helicopters."

- A helicopter is the strong answer to a small breakout of anything that walks.
- **An aviary changes that.** "If you have an escape from the aviary, they will fuck up helicopters. You can have a
  dude with a machine gun from the side but he's going to struggle to hit a naturally flying target. Basically if it
  gets in the rotor, the rotor will chop it up but helicopter rotors are not meant to go through dinosaur so the
  helicopter will probably crash. And if it flies at it from below, suddenly you have an angry pteranodon pecking at
  your helicopter. so if there is an aviary breach, you want to be taking them out with ground troops."
- The flying animals are fragile: "Real life birds have hollow bones so they're light enough to fly; pteranodons
  aren't going to have the sheer mass of a land-based dinosaur. They're birds, not dragons." Men on the ground kill
  them easily. Helicopters sent against them are lost.
- **A park with no aviary** meets storms: "there are occasionally tropical storms that helicopters can't fly in." A
  small breakout in a storm has to be fought on the ground too.

So the player learns by day, on the response screen, the two things that ground helicopters. Nothing tells them why it
matters.

### 6.2 On the night

"the dinosaurs will absolutely wait for one of those to make their big break. If you do have an aviary you can call
for help via radio and the rescuers will report that they can't get in, some flying dinosaurs attacked them and forced
them to turn back. Either way, your air power is going to be forcibly grounded; it's a trump card and the dinosaurs
know it and they can and will wait for the right moment."

| The park | The night | What the player finds |
|---|---|---|
| No aviary | Comes in a tropical storm | Rain and wind; the helicopters wrecked on their pads; the radio says "The storm is just too nasty." |
| An aviary | Comes on any night; the net is torn | Shapes overhead; the helicopters wrecked; the radio says "Oh we had to turn back" |

- The radio call is his, and it is the one use of the radio in this document. It happens at the airfield, where the
  radio is **[mine: the place]**. It is one exchange, and a storm night has it too: "The storm is just too nasty." The larger radio passage in his notes stays unbuilt until he asks.
- In a storm, rain covers quiet sounds. The growl before an attack is never one of them: it is mixed to carry through
  rain **[mine]**, so section 10's rule holds on a storm night too.
- Whether flying animals attack a player on foot, and how, is for the design round. My start **[mine]**: they do not
  kill; they circle over a player in the open, and animals on the ground read the circle. Cover overhead breaks it.

The helicopter that flies in to end today's night goes, with its sign and its board. The drawn helicopter is used for
the wrecks.

## 7. The response screen: small breakouts by day

His: "let's actually talk about the RTS escapes that are not the full breach."

### 7.1 The move between screens

His: "a cutscene of your view fuzzing and zomming out, indicating that your main interface was a monitor, then your
viewpoint moves to the side (you're moving your chair to another terminal) and then zooms into the RTS control screen.
This cutscene plays when a small breach happens and when it ends (in reverse, you move your chair right back to the
main control terminal) and acts as slight foreshadowning that you are, in fact, a person."

- This changes a standing rule. Until now nothing before the break could hint at first person. Now this one thing
  may, and nothing else: no hands, no body, no voice addressed to "you", no first-person view of any place. What is
  seen between the screens is a dark room out of focus and the glow of two monitors **[mine]**. About two seconds
  each way **[mine]**.
- His ruling "As a person you don't really exist in the game world until breakout" still holds for everything else.

### 7.2 What is done there

He has named the pieces: rapid response helicopters, ground troops, a man with a machine gun at a helicopter's side,
breakouts from pens and from the aviary. He has not designed the screen, and neither does this document. A design
round does, to these fixed points **[mine]**:

- One breakout is over in one to three minutes.
- The player gives few orders: which unit goes where. Units fight by themselves.
- What is at stake is on the screen: guests near the breakout, the animal itself (a dead animal is a lost one), and
  the men.
- It teaches, by playing, exactly three things the night relies on: helicopters win against anything that walks;
  flying animals and storms ground helicopters; a tripped detector shuts a zone's barrier until it is cleared.
- The security rating of a zone (07 section 10) and the threat dial are what make breakouts rare or common.

## 8. The break, and the coward's way out

### 8.1 How the night starts

His: "When the big breech first happens, you switch from primary mode to RTS mode". It starts as every small breakout
has started: an alert, the chair, the response screen. Then: "breaks start happening all over and it should become
very overwhelming very quickly."

- When it comes is the animals' choice: in a storm, if there is no aviary. 07's hidden trigger (the fifth piece of the
  Ice Age ground) stays as the earliest moment it can come; with no aviary it then waits for the next storm
  **[mine]**. The player is still in the middle of planning something, which was his wish.
- The helicopters are sent and lost, or cannot fly. The player watches the strong answer fail.

### 8.2 The two buttons

1. "You can trigger a full evacuation alarm once that's happened; it says 'Warning: this will close the main gates
   until disabled'". Guests go to shelters and escapes; the barrier shuts. If the player never presses it, the
   detectors shut the barrier themselves when the command center's own wall is reached **[mine]**, so the night's
   problem is the same either way.
2. "once the dinos start pounding on the outside for a few seconds you also have the option to signal the all clear;
   it'll say underneath (This will make your own escape signficiantly easier at the expense of your guests)."

Both strings are his and are marked in the code with the date. The second is shown with his spelling corrected unless
he says otherwise **[mine]**.

"Once they break through you're forced out of the screen and into first person mode for the rest of the game so if
you're going to take the coward's path you have to do it quickly." The window from the first blow on the wall to the
break is 20 seconds **[mine]**.

### 8.3 What the all-clear does

**[mine, all of it; he gave the button and the endings]** The barrier opens and stays open. Shelters unlock, and
guests who were safe walk out into the night because the board says it is over. The animals have easier food than the
player. The night that follows is one walk, from the checkpoint to the gate to town, with no detectors to reach. It
is still first person and still dangerous. It is short.

### 8.4 The endings

| How the player got out | What follows |
|---|---|
| Out, without the all-clear | His: "the option to continue playing your current park or to sell out and start a new one". |
| Out by the all-clear, and a guest died | His ending scene: some accuse the player; most think it "an unfortunate accident"; "Plenty of commentators note that these sorts of multi-system failures seem to be uncommonly frequent when dinosaurs are involved, but for some that's simply part of the allure of these prehistoric titans." Then "your investors force you to sell and you go on to have a successful career heading PR & crisis response at United Healthcare." No option to continue. |
| Out by the all-clear, and every guest lived, or there were none | His, at 23:25Z: "you get to continue playing ... the same screen as though you had survived and you'll get an achievement. It'll say, 'The failure of the evacuation alarm was concerning, but your other security measures were successful.'" |
| Dead | As 05 has it. |

What decides between the two all-clear endings is whether any guest died, not whether the button was pressed. He
expects the second to be rare: "if you're just weird like that, if you build a super janked foreknowledge park". His
"You could even get, 'Well okay.'" is kept as a possible line for that screen; where it goes is his to say.

## 9. What the player finds on the way

- **A hardened guest resort.** "the external power line will have been cut and all the shutters will be closed. They
  can't let you in, because they can't open something that dinosaurs can't open." Faces at a slit; no door. It is a
  landmark and nothing else.
- **A resort that is not hardened.** "absolute chaos you can get supplies and find survivors but there will be
  dinosaurs in the middle of hunting them! Or it'll be empty except for a few prowling dinos because everyone
  evacuated to either a boat or a hardened shelter." Which of the two depends on whether the player built a shelter or
  an escape in reach of it **[mine]**.
- **Guest escapes.** "If you place evac options around the map you will find that those have been smashed up as well."
  They saved guests. They do not save the player.
- **The helicopters.** Wrecked.

What the player built for the guests decides how many guests live, and so what park there is to continue. None of it
is a way out for the player.

## 10. An unseen animal may warn, but may not simply bite

His rule, in his words: "Generally if the enemy jumps the player from out of nowhere it's not great. If you are
running out in the open and something sees you and you're not doing anything to break line of sight ... and you're
running away. It's running behind you. You kind of deserve that death. If you're sneaking about and watching your
angles and then something jumps from where you could not have seen and just bites you, you probably did not deserve
that death. Audio cues are one approach."

On the other way of doing it: "Helldivers, literally, they have enemies just ... pause at your back, which leads to
some fairly funny moments where you turn around and get jumped by all the enemies who have been politely waiting in
line to attack you." Today's night does a version of that: an animal that closed unseen walks round and stands a
second in view before it strikes. It is fair, and it is the thing he describes as funny.

So the rule is about what the player did, not only about where the animal stands:

1. **A player the animal has seen, who runs in the open and does not break its sight, may be hit from behind.** The
   chase is heard the whole way. That death is earned.
2. **A player who has not been warned may not be hurt.** The warning is a sound with a direction. His, at 22:15Z: "I
   think audio cues are fine instead of a danger glow. Let's not have a danger glow but you can hear directionally
   where they're prowling around. You will hear that before they're going to attack: you hear them growl."
3. **A warning leaves time to do something.** How long between the growl and the attack is for the research and for
   play.

So there are two sounds to build, each placed where the animal is: prowling, which says something is near and on
which side; and the growl, which always comes before an attack and never without one **[mine: "never without one"; a
growl that sometimes means nothing teaches the player to ignore it]**. **The owner, 2026-12-21, on the other half ("always comes before an attack"):** that is the default, not a law. "Getting jump-scared and killed in a horror game shouldn't happen all the freaking time but it's fine if it happens occasionally. They just don't growl and they just murder you because that adds, like, it's a horror thing. This is one of those: know the gameplay rule before breaking the gameplay rule." So a bite with no growl is counted and reported (`tools/night-growls.ts`), never engineered out and never a reason to hold a build; and he names a technique he has not yet asked for: "a really nasty scare that the player is totally expected to fall for", early, so that they watch their back for the rest of the night. The red wash at the screen's edge goes.

### 10.1 What other games do, and what follows

[`../research/fair-attacks.md`](../research/fair-attacks.md) reads how some thirty games handle this, 54 claims
checked against their pages. On his example: no developer source explains why Helldivers 2's enemies seem to wait
behind the player. What is documented there is the opposite fault, enemies that detect a nearby player "no matter if
they can see you", and the research holds it up as the case to avoid.

The research's rules, which agree with his and say how:

1. **An animal knows only what its own eyes and ears told it.** Walls and cover block both. When it loses the player
   it searches from the last place it sensed them. The game may steer it toward an area and never to the spot. This is
   06's "what the player did not show them, they do not know", now with sources, and it is what makes hiding possible.
2. **Turn and call, then chase.** An animal does not chase or bite until it has turned to the player and called. After
   that, while the player has not broken its sight, it may run them down and bite from behind. That is his earned
   death, exactly.
3. **Nothing appears, or is moved, where the player can see.** An animal lying in wait sits ahead on the player's way
   and gives a glimpse before it strikes.
4. **Every animal sound comes from that animal, and none is played for effect.** An animal close enough to bite sounds
   different from one farther off.
5. **Unseen takes longer.** From its growl to its bite, an animal outside the view takes longer than one in view, so
   the warning always lands first. Starting numbers **[mine]**: 2 seconds unseen, 1 second in view. No source gives a
   figure for an attack from out of view.
6. **One at a time, the one in view first.** When both of a pair are in reach, one bites. The other waits where the
   player can see it, or circles wide and calls. It never waits silently at the player's back. This is the cure for
   what he laughed at.
7. **No bite during an action the player cannot break off** (turning a hatch's wheel is the exception that the player
   chooses knowingly **[mine]**), and after a bite lands no other animal starts in for a set rest.

**What changes in today's night.** The animal that closed unseen no longer walks round to stand a second in view. It
growls from where it is, behind or beside, and takes the longer time. The player who turns has a shot; the player who
runs in the open has earned what follows.

**Where the research and he differ.** The research's eighth rule, from two sets of accessibility guidelines, is that
every warning also shows on the screen with its direction. He ruled the other way at 22:15Z: "Let's not have a danger
glow". His ruling stands. The guidelines' point is met by a setting, off by default, that draws each sound as a small
mark on the side it came from **[mine]**. Agent playtesters cannot hear either: the play tool's list of sounds gives
each sound's side and nearness, and that list is their ears.

**Not everything in the dark is hunting you.** An agent playtester spent two of their last rounds on a stegosaurus:
"In the dark it was a black shape like a raptor." His answer: "great emergent gameplay here :)". So this stays.
Nothing on the screen marks an animal as dangerous or harmless, the sight behaves the same over both, and a
plant-eater in the dark is a shape to be judged with rounds the player cannot spare.

**Not settled by any source:** how long the rest after a bite should be for two hunters and one player; whether the
one-at-a-time rule should lift in the open, as one series did on purpose so that open fights are lost; how a game
teaches its warning sounds. Play settles these.

**Red means blood.** He asked what the "danger glow" was: a red wash at one edge of the screen, on the side an unseen
animal was coming from. The night used red for two more things, a plain red rim when the player was hurt and the red
light of a flare, and two of three agent playtesters mixed them up. Flares were deleted at 10:39Z today; at 23:00Z he said "Flares are
fine, by the way", so they come back. With the wash gone, red at the edges of the screen means the player is hurt, and
it is drawn to say so; a flare's red is a light in the world, on the ground or in the hand. His: "Red rim should look like blood when you're hurt. It should be like Call of
Duty, sort of little blood, like bloodshot eyes, all around the screen. Maybe like a heartbeat sound ... You can make
it very clear that it's a health indicator." How that series and others draw and sound it is being written up in
[`../research/hurt-without-a-bar.md`](../research/hurt-without-a-bar.md); the hurt screen is built from that.

## 11. What this changes in the other documents

| Document | What goes | What replaces it |
|---|---|---|
| 05, the night | The arrow and everything built to make it readable; the job count on the corner; the helicopter ending | Section 2; the gate to town |
| 05 | The rifle at the door, the dead guard who holds it, the map at your feet | Section 3 |
| 05 | Lit stations as the safe place; jobs as hold-E sites of several kinds | Each zone's control room and its detector (section 5) |
| 05 | An unseen animal always walks into view before it strikes | It growls from where it is and takes longer to bite (section 10.1) |
| 05 | The red wash at the screen's edge for an unseen animal; the plain red rim when hurt | Prowling and a growl, heard with a direction; blood at the screen's edges with a heartbeat (section 10) |
| 04, the builder | The keeper lane and keeper yard as separate ideas | The control room and its tunnels (5.1) |
| 04 | Nothing before the break hints at a person | One hint: the chair between two screens (7.1) |
| 06 and 07 | The attack is a cut at the Ice Age click | The same moment, arriving as a breakout on the response screen (8.1) |
| 07 section 11 | The wrecked plane and its parts | The detectors; the airfield is where the lie is found (section 4) |
| 07 section 11 | The town as the costly other way out | The town's gate as the way out, behind the barrier |
| 07 section 10 | Nothing goes | The rating also sets how often small breakouts come (7.2) |

Kept from all of them: the guard who dies in front of the player, the player's own first hit, large animals stunned
and not killed, the night drawn only from the park's own animals, the count of what the player paid attention to, the
animals' rules in 06 section 7a, and that nothing of the animals' minds is ever explained on a screen.

## 12. Order of work

**Now, on today's night and test parks**, because none of it waits for a design round:

1. Delete the arrow, the marks over jobs, the corner count and the lit trail. Keep the lamps on built things.
2. The held map of section 2, with the starting numbers, and the lesson's line.
3. The checkpoint at the tunnel's exit in the builder, and its scene; the pistol.
4. The first objective and the lie, with today's jobs standing in for detectors: two rings at the start, the wrecked
   helicopters at the pad, the shut barrier at the gate, then the rings round the jobs.
5. The red wash goes. Prowling and the growl are heard from where the animal is, and a growl comes before every
   attack. The hurt screen is blood at the edges with a heartbeat. The play tool lists each sound with its side.
6. Agent playtesters on a fast machine, asked: minutes lost; seconds spent with the map up; whether they ever knew
   where they were; whether being lost was frightening or tiresome; for each hurt, what they heard before it and from
   which side.

**How an agent playtester plays.** His, on 2026-12-20: "we should not force the agents to do reaction time; when you're
doing that you need to have them working on a FPS basis ... This should just be part of the harness so future agents
don't need to relitigate it." And: "build a harness so that the agent can play the game without forcing it through
the UI. We want to have both; we want to make it use the UI in order to test the UI and we want to have it where it's
just playing the game natively so we can test game balance!" So there are two tools, and each account says which it
used:

- **Through the screen, frame by frame.** The real page, pictures and keys, but the game's clock moves only when the
  agent acts, by a counted number of frames. Thinking costs no game time and the machine's speed does not matter. An
  action takes effect a quarter of a second of game time after the picture it answers, which is a person's reaction
  **[mine: the quarter second]**. This tests what a person sees and can do.
- **Without the screen.** The game's rules alone, with the situation given as words and numbers and actions taken by
  name. It is fast, runs many nights and many islands, and tests balance: rounds, minutes, money, how often a man is
  lost. It says nothing about whether a picture reads.

**What an agent playtester is told.** His: "Because agents think in terms of text, this is something where, even for
the stranger agents, you may need to provide basic game mechanic indications. There are certain things that humans
find easy to figure out because humans are very visual creatures." So a playtester's brief now carries half a page of
what a person takes in at a glance **[mine: the list]**: the keys; that blood at the edges of the screen means they
are hurt; that the list of sounds with sides is their hearing; that the map shows about where they are and sharpens
while held. It does not say what the night holds, where anything is, or what the goal is. He will play it himself and
give direction then.

**A design round first**, because these are new systems:

7. Zones as levels: the room, the hatches, the pens held by their animals, darts; jeeps, mounts, hiding, and the
   island that worsens through the night (section 5).
8. The response screen and small breakouts by day, with helicopters, storms and the aviary (sections 6 and 7).
9. The break on the response screen, the two buttons, the endings (section 8).

The round shows, with a prototype a cold player can use: that a player with the map finds a ringed place in under
three minutes in a park they did not build; that getting into a room through a held pen offers at least two of the
four choices in every zone of the test parks; that one small breakout takes one to three minutes and is understood
without text; and that a cold player sees the chair move and does not conclude the game will become first person.

## 13. Decisions of mine, and questions for him

Questions only he can answer (the first, where the player finally gets out, he answered at 22:45Z: the town;
section 4):

2. **What becomes of the rifle?** Answered at 23:10Z: found at a weapon station (section 3.3).
3. **The all-clear with no guests in the park.** Answered at 23:25Z (section 8.4): if every guest lived, the player
   continues, with an achievement and his line.
4. **"United Healthcare"** is a real company named in a public game. Kept as he wrote it unless he says otherwise.
5. **Flares.** Answered at 23:00Z: "Flares are fine, by the way", and at 23:10Z: "Flares are totally fine." Read as: they belong in the game. They come back,
   red, and are taught in play; with the edge wash gone there is nothing left to mistake their light for.

Decisions of mine he may overturn, in the order they appear: no lit trail (2.1); weapon down and no running with the
map up (2.2); north always up, and the true place off-centre in the circle (2.3); the numbers in 2.3; a named thing
nearby settles the circle (2.3); pencil marks (2.4); two drawings under his line (2.5); the scene stays in first
person (3.2); 7 rounds (3.3); the character's words are drafted for him (4); the council's letter names the lockdown, and the gate is seen to shut by day (4); a player who goes to the town first (4); no zone may be skipped (4); the advisor's line at a zone's
second pen (5.1); the keeper lane becomes the tunnel (5.1); zone control is not the command center (5.1); the front
door never opens (5.3); the room mends the player and replaces lit stations (5.4); how darts work (5.4); windows in
the hatches (5.5); where jeeps stand, how far the engine carries, what a treat is for, how a mount behaves (5.6); a
zone's state is fixed on entry, by order first and the clock second, and the table's contents (5.7); the radio at the airfield (6.2); the growl carries through rain (6.2); flying animals circle and do not kill (6.2); what shows between
the screens (7.1); the response screen's fixed points (7.2); the break waits for a storm (8.1); the barrier shuts by
itself (8.2); 20 seconds (8.2); what the all-clear does (8.3); which kind of ruined
resort the player meets (9); the three-part rule (10); a growl never comes without an attack (10); the setting that
draws sounds (10); 2 seconds and 1 second from growl to bite (10.1); the builder guarantees landmarks (2.6); what an
agent playtester is told (12).
