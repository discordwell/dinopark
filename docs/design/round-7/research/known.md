# What is known: games and the real world, for round 7

Written 2026-12-19 for the five designers of round 7, by a research agent of the coordinator. It is not the owner's.

**This is an original game.** Every game below is described for the lesson in it. No game's level, creature, interface, wording or name is to be copied.

How to read it:

- Each point names the game or the place and the page that was read for it.
- A point marked **(from memory)** could not be confirmed from a page read here. Some were seen only in a search engine's summary.
- His side's research already covers three neighbouring subjects, and this file does not repeat them: `docs/research/fair-attacks.md` (when an unseen animal may hurt the player), `docs/research/hurt-without-a-bar.md` and `docs/research/maps-and-bearings.md`.
- Numbers are the sources' own. None is measured in this game.

## (a) Hiding with no meter

### Known to work

- **Sound tells the enemy's state.** In Thief, guards' speech was "the primary medium" through which they told the player both where they were and what they felt. The guards "rarely 'cheat'" about what they know. (Thief: The Dark Project postmortem, https://www.gamedeveloper.com/design/postmortem-i-thief-the-dark-project-i-)
- **Awareness comes in steps.** A Thief guard ignores a brief glimpse or a brief noise, searches after a longer one, and investigates a suspicious sound before it turns hostile. (Wikipedia, https://en.wikipedia.org/wiki/Thief:_The_Dark_Project)
- **Cover can be read in the world itself.** Its designer: "In *Thief* the safe boundary is often between light and shadow." Carpet and grass are quiet; metal and tile are loud. Darkness fails when a guard is close in front. (Same page.) Thief also had a visibility gem on screen. That is a meter and is barred here. The lesson to keep is that the boundary and the floor can be seen and heard.
- **A carried light gives the player away.** In Alien: Isolation the flashlight is spotted "almost immediately". Ambient light makes no difference to the alien. (Game data analysis, https://www.gamedeveloper.com/design/revisiting-the-ai-of-alien-isolation)
- **The search narrows.** A heard sound puts the alien into "stalking": it searches inside a radius that "gets tighter on subsequent passes", with random paths and looks. Each sense reading decays, and once it decays the alien "will have to find you all over again". An ambush has a set duration, then the alien gives up. (Same page.)
- **The director names an area and never the spot.** The alien's director "never tells the alien exactly where you are". When menace peaks it sends the alien away for a rest. On the easiest setting the alien's vision is cut "by over a third". (Same page.)
- **Searching from where the player could have gone.** Occupancy maps (Damián Isla, 2005; the game Third Eye Crime, 2013): once line of sight breaks, the chance that the player is in each place spreads outward from the last place seen, and guards look where it is highest. (Al Enezi and Verbrugge, AIIDE 2020, https://cdn.aaai.org/ojs/7425/7425-52-10738-1-2-20200923.pdf)
- **The world as alarm.** In Hunt: Showdown crows, dogs and a hurt horse are the alarms, and "There is no fake": every sound has a real cause. The designers say they made tension "by depriving players of information". (PlayStation Blog, https://blog.playstation.com/2020/02/17/listen-closely-insight-into-the-sound-design-of-hunt-showdown/)
- **Lights that flicker as the hunter nears.** In Amnesia: The Bunker the lights flicker as the creature gets close, a warning the developer compares to Alien: Isolation's scanner. Testers in an early build "didn't know where he was" while it roamed in the light, so the team kept it in its holes more, and fear rose. (SUPERJUMP interview with Fredrik Olsson, https://www.superjumpmagazine.com/the-making-of-amnesia-the-bunker/)
- **Noise makes ordinary actions into choices.** In The Bunker the player hears the creature react to the flashlight, to running and to moved objects even while it is in the walls. Breaking a door or turning a rusty valve becomes a weighing of risk. (Point'n Think interview, https://www.pointnthink.fr/en/frictional-games-the-bunker-a-turning-point-for-the-series/)
- **A hunter that adapts is accepted when it adapts to what the player did.** The alien starts to search lockers and vents only after the player has escaped that way several times. Players "never criticized" this pseudo-learning. (Game data analysis, above; Švelch, Game Studies, https://gamestudies.org/2002/articles/jaroslav_svelch)

### Known to fail

- **Animals that cannot show what they feel.** Thief's makers blame "the more limited expressibility of non-human creatures" for players disliking the monster levels. (Thief postmortem, above.) Trespasser's dinosaurs could barely show what they felt, and their senses were not blocked by objects. (His side's `docs/research/fair-attacks.md`.) This game's hunters are all animals.
- **A hunter that seems to know.** Alien: Isolation players called the alien "psychic", spoke of a "homing beacon", and believed in an "invisible tether" (Polygon's words). The tether "created too many tiresome and tedious encounters". Only 15.1% of PlayStation owners had finished the game after three months. (Švelch, above.)
- **Hiding as the only answer.** Frictional's Thomas Grip: "I am growing quite bored with the standard "run and hide"-gameplay." A commenter on the same post set out the loop: spotted, run, "Hide until the monster forgets about you", creep to the exit. Grip adds that failure is binary and replays break immersion. (https://frictionalgames.blogspot.com/2017/05/6-reasons-for-having-defenseless.html) The Bunker's team tested every mechanic against one question: "Can you just hide under a table for a while? Is that still the solution?" (SUPERJUMP, above.)
- **A flaw players find.** Penumbra's dogs could not reach a player standing on a box, and "the dogs become easy to defeat". Mazes with monsters became "mostly... annoying". (https://frictionalgames.blogspot.com/2019/10/9-years-9-lessons-on-horror.html)

### What a hunter that lost the player does next

- **Searches the last place, narrowing.** Alien: Isolation, above. Players accepted it as long as it seemed to follow its senses.
- **Gives up and leaves.** The alien returns to the vents after a search or an ambush of set length. Resident Evil 2's pursuer does not camp at a save room; a player says he goes into a "dumb terminator search mode", and another advises "Listen to his footsteps." (Steam thread, https://steamcommunity.com/app/883710/discussions/0/1743358239843105853)
- **Waits at the door.** Some players say Resident Evil 3's pursuer waits outside a door he saw the player use. **(from memory)**
- **What players called unfair** was a hunter that stays near without a cause they could see. (Švelch, above.)

## (b) A guarded door

### Known to work

- **A short task facing the wall, warned in advance.** Saving in Alien: Isolation "requires three seconds", during which Ripley "must face the wall, unable to see any threats". The station warns before she starts if enemies are near. Stations are "never more than ten to fifteen minutes apart". A blogger calls it the game's clearest "illusion of safety": reaching one is a relief, and the danger remains. (https://awkwardmixture.blogspot.com/2016/10/alien-isolation-attempt-to-create.html)
- **A long task is a different game.** In Dead by Daylight one survivor needs 90 seconds at a generator, raised from 80 in 2022 because "Many players feel like generators are powered too quickly". That length works with several players, skill checks and a hunter who patrols between many machines. (https://comicbook.com/gaming/news/dead-by-daylight-generator-90-seconds-repair/)
- **A safe room is the breath.** In The Bunker the safe room is "the first time they take a breath". (SUPERJUMP, above.) Left 4 Dead keeps threats low for 30 to 45 seconds after a peak, "or until Survivors have traveled far enough toward the next safe room". Its designers list "Limping into the safe room with a mob hot on your heels" as a moment they built for. (Valve, GDC 2009 slides, https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)
- **Warnings before a peak.** Left 4 Dead's big events "start with a angry crowd shrieking in the distance, implying chaos is on the way soon". (Same slides.)
- **Patrols with pauses give the gaps.** Tutorials agree that gaps come from a patrol's stops, that a patrol with no stops is trivial, and that two loops on the same cycle should be avoided. **(from memory: tutorial pages seen only in search summaries)**
- **Real keepers do the same thing.** Keepers open a den's slide from a separate room and look before they enter. See (i).

### Known to fail

- **A chore repeated.** The Bunker's team feared its generator would become a chore "that you need to fill up over and over again". (SUPERJUMP, above.)
- **A door that never holds.** Dino Crisis made its dinosaurs "smash through walls and doors to get to you", so that "'Escape' for the player thus means running, always running". (Shinji Mikami, 1999, https://shmuplations.com/dinocrisis/) That is the opposite of this game's room, which is never broken into. The lesson is that a door's promise must be plain and must hold.
- **Being hit during an action that cannot be stopped.** Covered by rule 7 of `docs/research/fair-attacks.md`.

### Exits

- **A room with more than one exit** turns the choice of exit into the choice of route. Left 4 Dead's safe rooms are a known case; their doors and windows let players see out. (Left 4 Dead wiki, seen only in a search summary) **(from memory)**
- **No game was found** whose enemies wait at the exit the player used to enter a safe place and leave the others open. Resident Evil 2's pursuer searches instead. (Steam thread, above.)

## (c) Lethal against non-lethal

### Known to work

- **The dart for animals guns barely stop.** Mikami: "the smartest approach would be to put them to sleep with some kind of tranquilizer gun." Darted dinosaurs are "still a danger until they're completely knocked out", and "You don't know when they'll wake up either". Sleeping dinosaurs are "very cute", and "you almost feel some reluctance about killing them". A missed dart is a shock. (Dino Crisis interview, https://shmuplations.com/dinocrisis/)
- **Few bullets as a tool.** In The Bunker the bullets "are not going to kill the monster – it's going to be a tool", and the creature will "come back and take two bullets next time". (SUPERJUMP, above.)
- **Non-lethal is harder in its own way.** Dishonored's designers made non-lethal options a mandate across the whole game. Raphael Colantonio: "you have to be slow, you have to be cautious". (NBC News, https://www.nbcnews.com/tech/tech-news/10-tips-playing-dishonored-without-shedding-drop-blood-flna1c6327490)
- **The world answers the favourite tool.** In Metal Gear Solid V the soldiers of an outpost a player keeps storming put on helmets and armour, while places the player leaves alone keep "basic guys". (Steam thread, https://steamcommunity.com/app/287700/discussions/0/527274088393900126/)
- **A sleep weapon that works only in a condition.** Monster Hunter's tranquilliser bombs capture only a weakened, limping monster. **(from memory)**
- **Doses that grow with size.** In ARK the largest animals need dozens to over a hundred darts. **(from memory)**
- **A delay that can raise the alarm.** In Deus Ex: Human Revolution a darted guard takes several seconds to fall and can alert others in that time. **(from memory)**

### Known to fail

- **A sleep weapon that answers everything.** Metal Gear Solid V players call the tranquilliser a "degenerative mechanic" and the late game an "arcade dolphin diving simulator", and ask for darts that are costly, scarce and slower. **(from memory: forum pages could not be opened)** Even after the soldiers adapted, one player found "silenced tranq rifles are pretty solid". (Steam thread, above.)
- **Fun, safe killing ends dread.** In Dead Space the fear became "oh great, another necromorph to dismember!" (https://frictionalgames.blogspot.com/2019/10/9-years-9-lessons-on-horror.html) With weapons, "the monsters become target practice". (https://frictionalgames.blogspot.com/2017/05/6-reasons-for-having-defenseless.html)

## (d) Loud fast travel

### Known to work

- **The vehicle as lifeline.** Days Gone's director: "the bike is your lifeline to the world… It keeps your ammo", and "If you can't find your bike, you can't save the game." The muffler upgrade is "so that you don't make as much noise", and "there's nothing more terrifying than being low on gas". (PlayStation Blog, https://blog.playstation.com/2019/04/23/building-deacons-bike-in-days-gone/)
- **The noise lands where the engine stops.** A State of Decay 2 player: "Every time i exit my vehicle, I have to fight off 20 zombies that come running." (Steam, https://steamcommunity.com/app/495420/discussions/0/3318610798941308845/)
- **Noise that varies with the vehicle's state.** In Project Zomboid a damaged engine and a worn muffler make a car much louder: one player measured two cars of one model at 35 and 57. A police siren is used as a lure. (Steam, https://steamcommunity.com/app/108600/discussions/0/3415433633270928791/)
- **A mount is cared for because it can die.** Red Dead Redemption 2's horse dies for good. Rockstar: "To cement the strength of the bond we had to make it vulnerable". (https://gamerant.com/red-dead-redemption-2-horse-dead/) Players split between calling it a punishment for things outside their control and calling it the point; some began fleeing fights to keep the horse safe. **(from memory: the forum page could not be opened)**
- **The alarm the player sets off.** Left 4 Dead's car alarm gives "Double anticipation: Of not setting it off, and of the mob that comes when you do". (Valve slides, above.)

### Known to fail

- **A vehicle that clears what its noise brought.** The State of Decay 2 answer to the crowd at the door is "Stay in your vehicle and back over them. Repeat till clear"; another player calls it "just not nearly as fun". (Steam, above.) If the jeep can run down what its engine called, the noise costs nothing.
- **A vehicle that comes back free.** Before Red Dead Redemption 2 shipped, a commentator predicted anger from players used to vehicles that return. **(from memory)**

## (e) A world that worsens

### Known to work

- **One place's state set by which places came before.** In Mega Man X, "Defeat Chill Penguin and Flame Mammoth's stage will freeze over"; another boss's fall "wreaks Spark Mandrill's home"; a third floods a forest. The change is fixed by what is beaten when the stage is chosen, and is seen in the stage itself. (https://www.mmhp.net/GameHints/MMX1.html)
- **A pursuer that takes the map.** In FTL each jump lets the fleet advance and "slowly take over more of the beacons", and a captured beacon holds an elite enemy. The player "cannot typically revisit waypoints". (Wikipedia, https://en.wikipedia.org/wiki/FTL:_Faster_Than_Light)
- **A clock gives agency when it can be read.** A Dead Rising player: "it GAVE tension and AGENCY." Another: "if the timer is too long then its very existance is meaningless." (Steam, https://steamcommunity.com/app/427190/discussions/0/350542683197016374/)
- **Not everything every time.** Valve: "Designers often want everything to be experienced, every time - resist the temptation", and "Set up many possible moments, knowing few will happen at any run". (Valve slides, above.)

### Known to fail

- **A cause the player cannot see.** Metal Gear Solid V's adapting soldiers puzzled players: some thought it was story progress, some could not read the map's icons, and one learned the cause from a loading tip. (Steam, above.)
- **A clock that does not match the world.** Dead Rising players "hate the fake timer", with "1 hour being 5 minutes". (Steam, above.) Hostages there lose health on a hidden clock while their mission still shows as open. **(from memory)**
- **Judging by a line the player never saw.** See Frostpunk in (h).

### Fixing state on first entry

- No source was found that discusses the choice directly. Mega Man X does it: a stage is as the beaten bosses leave it when the player enters. **(from memory: many games build a level when it is first entered)**

## (f) A small fight inside a builder

### Known to work

- **Show the threat before it lands.** Into the Breach telegraphs every enemy attack so that "every death felt like your own fault", and makes it "very clear how or why you failed". Buildings are the stake: "you may choose to sacrifice a mech to save the city." (Justin Ma, https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-)
- **Loss and recovery in place of game over.** Tynan Sylvester on RimWorld: "Loss is an essential part of a story, not its conclusion", and "your mechanics must include loss and recovery". Its art aims to be "Easily identifiable", with "Minimal noise" and an "Intensity hierarchy". (GDC 2017 slides, https://media.gdcvault.com/gdc2017/Presentations/Sylvester_Tynan_RimWorld_Contrarian_Ridiculous.pdf)
- **Peaks and rests.** Valve: "Constant, unchanging combat is fatiguing", "Long periods of inactivity are boring". (Valve slides, above.) RimWorld's storyteller was modelled on Left 4 Dead's director. **(from memory)**
- **A cause the player can act on.** Jurassic World Evolution players who learned that "dinos only attempt to break out when they are unhappy" stopped having breakouts. One sends a unit ahead of a storm to dart the animals likely to break out: "Once the storm's gone, I wake them up and nothing happens." (Steam, https://steamcommunity.com/app/648350/discussions/1/3559414588259620273/)
- **Unit kinds taught by loss.** In Prison Architect riot police with batons are tough, while armed guards' fire makes rioters give up but kills and can lose a gun to the crowd. **(from memory)** In Jurassic World Evolution 2 escaped flying reptiles panic guests and must be darted from the capture helicopter. **(from memory)**

### Known to fail

- **Too often, and a chore.** A Jurassic World Evolution player has to "fix fences and tranq dinosaur every 5 minutes or so"; another calls darting "the mini game of darts" and the alternative an "irritatingly slow click"; another asks "What the ♥♥♥♥ is the point of having more secure fences if the dinosaurs can just break out of any of them?" Several ask for the response units to be automated. (Steam, above.)
- **Units that act without sense.** In the same game, units "automatically go home the moment they don't have an active order", so a helicopter heads home while "I've got 4 velociraptors running wild". Micromanaging a crisis is "more irritating than fun". (Steam, https://steamcommunity.com/app/648350/discussions/1/3559414588266897632/)
- **Breakouts the player cannot prevent.** Players who saw escapes at full comfort called them random and unfair. (Steam, above.)

## (g) The interface is an object

### Known to work

- **A glimpse at a tense moment.** Her Story is played on an old police desktop. "Every now and then, during moments of tension in the clips", the "lights flicker, providing a glimpse of 'your' face looking into the old CRT monitor". It raises the question "who are you as a player". (Diggit, https://www.diggitmagazine.com/articles/suspicious-comeback-fmv-games; PC Gamer: "the sickly glow of a buzzing CRT monitor", https://www.pcgamer.com/her-story-review/)
- **Screens as the room's tools.** In Five Nights at Freddy's the player is "confined to an office" and watches cameras. Cameras, doors and lights draw on one store of power, and when it runs out "the cameras become inoperable, the doors open and the lights go out". (Wikipedia, https://en.wikipedia.org/wiki/Five_Nights_at_Freddy%27s_(video_game))
- **A guiding voice turned around.** BioShock's helpful voice "has been subtly manipulating you all along". It was "a monumental twist few could see coming". (TheGamer, https://www.thegamer.com/revisiting-bioshock-would-you-kindly-twist-15-years-later/) Players who replay hear the clues at once. **(from memory)**
- **A look that explains itself.** Inscryption's degraded picture was made "to explain that it's a camcorder". (Daniel Mullins, https://gamerant.com/inscryption-interview-developer-daniel-mullins-3d-retro-horror-games/)

### Known to fail

- **A primed audience.** Mullins: "fans would be disappointed if it was exactly what it looked like." His players expected a twist from his earlier games. (Same interview.) TheGamer says such a trick today is one "experienced players will be able to sniff out from miles away". (Above.)
- **A reveal that promises what the game does not give.** After BioShock's twist the player has free will in the story, yet "you simply couldn't; the game wouldn't let you." (TheGamer, above.)
- **Foreshadowing noticed late.** Inscryption's grain and its start-up screen are listed by fans as clues found after the reveal. **(from memory)**

## (h) A bad button with a clock

### Known to work

- **A plainly labelled selfish choice that pays.** In BioShock harvesting the Little Sisters gives more of the game's power. Clint Hocking felt the theme through it: harvesting seemed "not only the best choice mechanically, but also the right choice". (https://clicknothing.com/2007/10/07/ludonarrative-d/) Its endings follow the choice. **(from memory)**
- **Very little time.** Telltale's The Walking Dead was built on "awful choices, not much time to consider those choices". Its end-of-episode screen compared each player's choices with everyone's and became "a platform for social commentary". (Postmortem, https://www.gamedeveloper.com/design/classic-postmortem-telltale-games-the-walking-dead-2012)
- **The clock as a line.** The Walking Dead's timer is "a rapidly shortening line". When it runs out, a choice is made or the hero stays silent. (Erion, Journal of Games Criticism, https://gamescriticism.org/wp-content/uploads/2024/08/erion-5-a.pdf)
- **Most players refuse the bad option the first time.** A former BioWare designer: "Something like 92% of Mass Effect players were Paragon", a figure from near launch. (https://www.kitguru.net/gaming/matthew-wilson/over-90-percent-of-mass-effect-players-chose-the-paragon-path/)

### Known to fail

- **Paying the good choice as well.** BioShock rewards rescuers with gifts. Commenters: "it insultingly cheapens my moral choice if I'm rewarded anyway"; "The game should have given you no adam at all for you rescue." One dissenter liked the gifts. (Hocking's post, comments.)
- **Silence called valid and then punished.** The Walking Dead says "silence is a valid option", but staying silent often means death and a restart. (Erion, above.)
- **An ending that judges by a hidden line.** Frostpunk's ending judged the laws the player signed. A player who thought he had governed humanely found the game implying "I've basically only done bad or horrible things"; others speak of "an invisible line in the skill trees". Defenders answer that the meters "aren't good and evil meters". (Steam, https://steamcommunity.com/app/323190/discussions/0/1696045708647035850/)

## (i) True details from the real world

### How keepers reach dangerous animals

- **Zoos Victoria, rules for its most dangerous animals** (20 species that "may require firearm intervention"):
  - An **air lock** is a "double gate or door system to enable secure entry to or exit from enclosure".
  - An **interlocking system** puts "automatic, safety rated locking mechanisms on all doors, gates and slides leading into or between animal areas".
  - The **keeper area** is "inside facility, no animals". **Slides** are openings for animals; **doors** are for people.
  - "Secured" means "closed, pinned (where present) and locked". A **yellow line** marks the safe distance, the animal's reach included.
  - Keeper A and Keeper B carry radios and hold a "two-way conversation with scripted words said out loud". Before anyone enters, a "Positive Visual Account" places each animal.
  - (https://www.zoo.org.au/cat1-induction/)
- **San Francisco Zoo, May 2023:**
  - The grizzly Kiona's den door is a slide worked from an adjoining keeper's room by a metal bar. Its lock "could be fastened even without the door being securely closed". The room was dark, and a second keeper assigned to check the door missed it.
  - A keeper heard footsteps, took them for a co-worker's, and turned to see the bear. He ran round the grotto, through the door into the keeper area, and out through a gate he closed behind him.
  - The almost 500-pound bear then roamed the keeper area. A gate, a regular door and a chain-link barrier kept it from the public. Keepers coaxed it into another yard.
  - The fixes: lighter walls, painted "Open" and "Closed" signs, and latches that make keepers close the door before they can lock it.
  - (San Francisco Chronicle, 17 April 2024, in https://media.api.sf.gov/documents/SF_Chronicle_Additional_Articles_APR-MAY_2024.pdf)
- **Great Plains Zoo, snow monkeys:** "crank actuators to lift doors remotely", an automatic lockout, and a padlockable loop so the monkeys cannot work the hardware. There are "viewing windows from the keeper area into the animal areas". The keepers have 19% of a 135 m² building, and the animals are shifted indoors each night. (https://zoolex.org/gallery/show/1635/)
- **Palm Beach Zoo, 2016:** a keeper went into the tiger night house where a tiger had been moved earlier that day, without first radioing her partner as was normal. (NBC News, https://www.nbcnews.com/news/us-news/palm-beach-zoo-defends-decision-tranquilize-tiger-after-fatal-attack-n564436)

### Tranquilliser darts

- **The darts take minutes.** At Palm Beach, darts "typically take three minutes to take effect". The tiger was darted at about 2:06 p.m., and medics could safely go in at about 2:12. Meanwhile it stood over the keeper "prey guarding", ears back. Bullets were ruled out for fear of hitting her and of ricochets off concrete and steel. (NBC News, above.)
- **36 wild lions in Kruger:**
  - They lay down on their chests after about five to seven minutes, stopped responding after about 10.5 to 11 minutes, and "could be safely handled within 12 minutes of darting".
  - Working time is about an hour, and no lion woke by itself before 56 minutes. Some stirred when moved or at the team's noise.
  - Body mass was guessed by eye, so lions got 2 to 4% less drug than intended. One mix: 0.6 mg/kg tiletamine-zolazepam with 0.036 mg/kg medetomidine.
  - Staff tested each lion with a 3 m pole from a vehicle, then blindfolded it and hobbled its front legs. Darted lions were guarded from other lions and hyaenas until they recovered.
  - (Donaldson et al. 2023, https://www.scielo.org.za/j/jsava/a/D3YMNDrFMjwRVq99ch8J89d/?lang=en)
- **India's procedure for straying tigers:**
  - Induction "may vary from 10-15 minutes", with "minimal disturbance". The dose is chosen on the spot from the animal's health, "level of excitement", sex, time of day and temperature. Males get more than females.
  - A fast drug is preferred for "minimal movement of animal following darting". Teams approach by vehicle or trained elephant, or dart from a raised platform. The hindquarters are the preferred target.
  - Crowds make capture dangerous, so the district bans gatherings. Only the state's Chief Wildlife Warden may permit a tiger to be killed, with the reasons in writing.
  - (NTCA SOP, https://ntca.gov.in/assets/uploads/sops/SOp_Straying_Tiger.pdf)

### What zoos do in an escape

- **Radio codes** (Australian standard; many American zoos are similar): Code Red is a dangerous animal (lion, tiger, male giraffe), Code Blue a hazardous one, and Code Yellow a harmless one. Only the senior keeper usually gives the all clear. (Wikipedia, https://en.wikipedia.org/wiki/Emergency_response_team_(zoo)) Jungle Cat World adds Code Green for a drill. (Police1, https://www.police1.com/the-tacticalist/articles/danger-at-the-zoo-a-look-at-weapons-response-teams-at-animal-parks-vQLortyi8ArACofG/)
- **Order of priorities:** public, staff, animal, recapture. Guests are taken at once to secured buildings and the perimeter is sealed. The team is "veterinarians armed with tranquilizer equipment, zoo firearms team and animal management staff". The usual kit includes a fire extinguisher, nets, a catch pole and fladry (flags on a line). (Wikipedia, above.)
- **Who decides to kill.** Jungle Cat World's policy: "Only the Director or Emergency Coordinator can issue the command to kill an escaped animal". Its reasons include a person hurt or threatened and an animal past the perimeter fence. "Whenever possible, the shooter should stay in a vehicle". "Never run after the animal." "If you must shoot, shoot to kill." Most major zoos keep 12-gauge shotguns and high-powered rifles. (Police1, above.)
- **Cincinnati, 2016:** a child fell into the gorilla moat. Keepers called two females in, but the male stayed in the yard with the child, and the response team shot him. (Wikipedia, above.)

### Helicopters, storms and birds

- **Hurricane Katrina, 2005:** Coast Guard helicopters were flown out of the storm's path the day before. They waited at Houma and launched "When the winds reduced to 60 kts, the maximum wind that the helicopters could turn the rotor for starting". The first rescue came at 2:50 that afternoon. (https://cgaviationhistory.org/2005-hurricane-katrina/) The wind grounds a helicopter at its pad, and the air returns once the wind drops.
- **A hawk brought down a helicopter, Louisiana, 2009:**
  - A red-tailed hawk of about 1.1 kg hit a Sikorsky S-76 at 850 feet and 135 knots. It shattered the windshield and jolted handles that cut both engines to idle.
  - The crew had "about 6 seconds or less to react". Nine were aboard and one lived.
  - Bird-strike rules for windshields covered only new types after 1996.
  - (https://aerossurance.com/helicopters/fatal-s76c-birdstrike-2009/) The bird struck the glass, nowhere near the rotor.

### A town and a hazardous neighbour

- **Shoreham nuclear plant, Long Island:**
  - After Three Mile Island, plants needed evacuation plans worked out "in cooperation with state and local governments".
  - In 1983 the county legislature voted 15 to 1 that the county "could not be safely evacuated". Leaving by land meant going "at least 60 miles (97 km) back through New York City". The governor refused to approve the utility's own plan.
  - The finished plant ran only "low-power 5 percent tests". It cost $6 billion and was sold to the state for one dollar in 1992.
  - (Wikipedia, https://en.wikipedia.org/wiki/Shoreham_Nuclear_Power_Plant) A town's emergency plan can decide whether a dangerous site runs at all.

## Ten warnings for a designer, most important first

1. **An animal must show what it knows, with its body and its sound, or players will call it psychic.** Thief's monster levels and Trespasser's dinosaurs failed here, and Alien: Isolation's "tether" was its most hated trait. Write down every state an animal can be in (unaware, curious, searching, hunting, lost the player, watching an exit) and what each looks and sounds like, before any rule of hiding.
2. **Hiding must never be the whole answer.** Players tire of run, hide and wait (Grip). Every hiding place needs a reason to leave it: something in this game's night that runs down while the player waits, as the generator did in The Bunker.
3. **Real darts take minutes, and a darted animal is dangerous until it is down.** Lions took five to seven minutes to lie down, tigers 10 to 15 minutes to go under, and the Palm Beach darts about three. 08's four seconds is a game's compression. Say that it is one, keep the danger in the gap (Dino Crisis), and keep the time to waking unknown to the player.
4. **The plentiful dart must not answer everything.** Metal Gear Solid V's tranquilliser became the whole game. Give darts a cost the player can see: the delay, the size of the animal, and the fact that it wakes. Keep bullets few, so killing never becomes target practice.
5. **A slow act with the back turned works when it is short and the danger is known beforehand.** Alien: Isolation's three seconds at a wall, with a warning of enemies nearby, was praised. Ninety seconds works only in a game built around it. No bite may start during the wheel (`fair-attacks.md`, rule 7).
6. **Worsening must be seen in the place and read as the player's doing.** Mega Man X's frozen and flooded stages show the cause. Metal Gear Solid V's players could not tell why the soldiers changed, and Dead Rising's players hated a clock that did not match the world.
7. **A loud vehicle's cost must be one it cannot fix.** If a jeep can run down what its engine drew, as cars do in State of Decay 2, the noise is free. Stopping the engine must start the danger.
8. **A small breakout must have a cause the player can read and change, and must not come too often.** Jurassic World Evolution's breakouts every few minutes, at full comfort and with units that drive home in a crisis, are the model to avoid. Show the threat before it lands (Into the Breach), and let loss be survivable (RimWorld).
9. **The chair's move must be a glimpse, brief and unexplained.** Her Story shows a face only at tense moments. Players primed to expect a twist look for one (Inscryption), and a reveal promises something the game must then give (BioShock). Anything more than the move risks the surprise.
10. **Most players refuse a plainly labelled selfish button, and an ending must judge by what they could see.** 92% of Mass Effect players took the good path. BioShock paid the good path too well, and Frostpunk judged by a line players never saw. The endings here turn on whether a guest died, so guests must be visible on the response screen before the button is offered.
