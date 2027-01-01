# Owner's notes

These are the owner's own words, kept verbatim. They are the source of truth
for what the game is. Do not edit them. Where a design document departs from
them, it says so and says why.

This file holds two things: the owner's design document as he last sent it, and
his playtest feedback and direction, newest first. Where a later passage disagrees with an
earlier one, the later one wins. The first version of the design document, from
2026-12-16, is in this file's git history.

A `[...]` marks a passage the owner set aside on 2026-12-17. He will introduce
it when it is needed. Do not design for it or guess at it.

---

## The three challenges, 2026-12-17

Sent at about 05:30Z on 2026-12-18 (the evening of the 17th where he is), after the
art restart and the first-half fixes reached the site (it served `4ba0ceb` or a
build shortly before it). A passage about build machines came first; it is not
about the game and is not kept here. The bracketed lines mark where he pasted from
his own notes.

A few minutes later he added:

> Essentially I did not get to try, at least for testing. I would like options to just Trigger the attack early and do the attack with some prebuilt park so we have a save park. If I want to test the first-person part then I don't have to build a park every fucking time.
>
> The problem is that it felt like it didn't have a clear sense of direction or objective or gameplay mechanics and it's not a city builder. It's just a bunch of shit. It does look better than the first version but it does just feel like a pile of stuff. For part one right now I did not get to test part two.

The longer note, which came first:

> As I see it there are three challenges here:
> 1. We need the city builder to function as a full game in its own right. And not just function, it has to have Core city builder mechanics. I'm going to make a decision I might want to change later on, which is that the game should be playable quickly. This is actually something where I have some difficulty deciding because I think that there's a lot of advantage in having players really get emotionally invested in their dinoparks and then they get to see them in, shall we say, a whole new light? This is going to require more build capacity to add more customization options and I'm not sure if we should be doing this right now before we have the core gameplay loop. But if players want to name their dinosaurs, we should let them do that. If they want to paint their pen, even if they want to paint their dinosaurs, we can have genetics research for dinosaur coloring!
>
> So when you think about it, city builders like Pharaoh and Zeus, what they did is they introduced mechanics incrementally. Different game levels also had different challenges and gimmicks and they let you start from scratch to rebuild regularly.
>
> So kind of a good base would be something where it's a bit of a logistics challenge. Like you have to fit, I don't know, with Rollercoaster Tycoon: it's like, how do you fit all the rides and the paths together? How do you build a ride where a bunch of stuff has already been made?
>
> I guess Rollercoaster Tycoon is a bit different from Pharaoh, where it's like, okay, how do you build a city block? You have food houses that require resources so it could be like, okay, you have to. Dinosaurs need keeper access. Somebody has to feed them and take their shit out but also you have to provide sort of an entertaining Dinosaur experience to your guests. I found the mechanic with paths confusing as designed. Maybe it's not quite the right concept. I don't know what the best core challenge for a dinosaur zoo is (Dino Park Tycoon). It was just paying for your dinos to be fed, building housing, and really just trying to get the money together to build a parking lot as soon as possible (because that brought people in more than anything else). Factorio is like, "Okay you have all this logistics. How does it fit? How does your coal and your copper get into your integrated circuit factories and how does that go to your rocket? How do you manage it while being efficient because every conveyor belt costs money and time?
>
> [pasted from his notes:]
>
> So it could be theming, where you want to subdivide it in a way: every dinosaur experience or little area has multiple dinosaurs with the same vibe together. You have your chill. You could have your vibes be like Jurassic period, Jurassic, Triassic, Cretaceous, or maybe some subperiods. I need to actually learn paleontology, or biggest dinosaurs, smallest dinosaurs.
>
> You give people a lot of different themes that they can stack and then they have to build. They get to decide which themes they want to go for and how they're going to spread them out. Can you have one dino do double duty in two areas, that kind of thing? I don't know.
>
> Maybe another concept I was playing with is regulations, especially around security: giving an excuse to not be totally caught pants flapping in the wind but not present it as "Oh this is going to be the big twist." Just be like, "Yeah the government has required that every dinosaur park operator must do blah blah blah," and you now have to satisfy this condition with the minimum amount of spend and disruption.
>
> [end of the pasted notes]
>
> But I don't know. You can do research on what makes a good city builder or good sim game because this does need to play as a perfectly good self-contained experience.
>
> 2. We need the survival horror aspect to land. The game itself absolutely must be build from the player's park, but we want to make it a bit more consistent. So if the player made very good decisions we make it a little bit harder on them. If they made very bad decisions, we make it a little bit easier on them. So if they Built their whole park in mind so that from every point you can just very easily get to the exit. We're going to make it so that in order to exit they have to do certain things in the park and they have to go around the park. The no grouping up thing is mostly mechanical. It's to explain that you don't see the security team unless they're taking a hit for you. And why you play as a first person going around the park to fix shit. Basically it needs to play as a good survival horror shooter even if I just make some prebuilt park.
>
> 3. We need the conversion to land as well. I'm kind of going into this in part two But they are running around their own park so this does, in fact, inform a lot of the design decisions for both sides of the equation. Essentially we want to give the players the option to shoot themselves in the foot. Something I'm thinking is that some security is presented as something that the government has forced upon them and they have to follow the letter of the law. The letter of the law includes things like I don't know, a manned security station within 500 m of every main path And then it gives you a few ways to kind of cheat the system a bit. So you put everything in some super out-of-the-way place because it may have a negative impact on desirability or you put them all together as much as possible.
>
> one example might be you're required to have three Heavy weapons that are specifically made to stop a dinosaur per large predator. Now the problem is you have to distribute those to your security stations. Making a security station compliant as a heavy weapon storage is expensive so if you're trying to survive you want those all over the place. You want them distributed. The security stations have to be distributed but normal gamer instinct to try and optimize the game means they'll put all of them in a single station because then you only have to pay the extra armory cost once.
>
> And conversion does mean building the level that is the player's park. They are playing in the park that they themselves made.
>
> This is kind of going back to the attack after IPO. I get the default. I want it to come as a surprise. I want it to be something where they're planning a new bit for their park or they're deep into the weeds in the game and suddenly they're forced into first-person, just straight survival mode. The obvious advantage of the default are that their park has to be built up to a certain level first so it's actually interesting and they've gotten invested in it. I'm also kind of thinking of something where after you survive the attack, you have the option to continue playing as a citybuilder. Ideally they're kind of at the point of the game where they've figured out their stuff. They're still tweaking things but now it's just: you built your roller coasters and you're done. Now you just wait for an hour until the timer hits and you can score the park and move on. It's just starting to turn, or even a little bit before that. They're thinking, "Oh no I have to make my new ice zone because it's going to be based on the Ice Age and they're bringing back mammoths and shit." Then bam, dinosaurs attack and suddenly your world gets turned upside down and he just has to survive. But we want to time it and the timing should also be that if they do a good job with security then it almost becomes harder because the dinosaurs will wait.
>
> Art and game are much improved. I'm kind of rethinking the whole dinosaur experience because it makes building the walkways just fucking confusing. I don't know. Just cook on it and when you're ready give me an updated build.

---

## Playtest feedback, 2026-12-17

After playing the hosted build at commit `11b303a`:

> The problem is that being forced to play, being forced to manually build initial stuff for the park, is not very exciting. I have to click to put down a visitor center. Okay why? There's way too much text.
>
> The thing where it says somebody is being dropped from the rota, it's like, "Okay I don't know who these people are. I presume they're hired security guards."
>
> I went into a bit more depth with my notes but the point of the perspective switch from isometric 2D to 3D is that it comes as a complete surprise.

> As a person you don't really exist in the game world until breakout. I went and did some updating of my design document and added a few things about the planned transition scenario. Basically your first experience of the 3D world.

Later the same day, on the visuals:

> yeah the visuals are not Astra 6.3 ultra quality unfortunately. They're kind of janky Though this is pretty easy to fix, you really maybe just start the visual stuff from scratch. It should feel visually kind of like almost 2D isometric, like a Pharaoh or Zeus, the city builders. You can zoom in and zoom out but the city builder aspect should be bright. I don't know. Pharaoh is a good example because it's not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors and then when you go to the sort of low-poly (because it's from the same era of gaming, PS1 stuff), but when you do the lowish-poly first-person shooter segments, that is all fucked-up textures and kind of disturbing. When I say that I know that you're going to interpret fucked-up textures way too goddamn literally. The point is that you go from this sort of bright almost cartoony vision of what's going on to basically horror.

---

## The design document, as sent 2026-12-17

Dinopark game

Premise: you have to build a dinosaur park, then you have to escape from rampaging dinos. in first person

Tradeoffs preventing players who know the twist from immediately optimizing the heck out of it.

Probably like an IPO mechanic where you’re incentivized to build the most dangerous park you can survive.

Like safety as a mechanic exists in park builder, if you’re way too fast and loose the dinos will breach but it’s contained and expensive, like you control the security team from your forward command console.

And with the big breach your console is no longer a safe haven. Like the game pushes you to take more personal risk; some risks you can only see when your character gets into the pens himself. The game says it’s risky but it isn’t; your phase 2 becomes harder based on your level of risk tolerance.

Like if you’re a big coward and build in a bolt hole this is great until you have a good enough park that it goes public and now the dinosaurs are eating guests.

Life system w/ private security. You have a detail and they go first. Like half 2 starts with an escape sequence; you’re not escaping the island you are in your command bunker and your biggest, angriest dinosaur has just clawed its way in you have to get to like some kind of strongpoint. Here you’re controlling your character; your detail will jump in and take what would be a lethal hit.

I want something like alien, except instead of getting hit and reloading your squad simply appear and takes out the threat, usually at the cost of their own life. If you’ve done cowboy moves the squad will be spread out and you have to find your extra lives. There’s an initial cull but, like, once you get your squad they are your lives they don’t die offscreen.

Yeah then you get to decide contain vs escape; only if you did well at the first part.

This is the part I’m not sure of, how do you turn somebody’s park into a level. Like they should experience as much of the park as possible; they took the time to build it after all.

Like how do I present design choices that are creative and fun?

Each exhibit is an “experience”

Maybe something where security stations cover some area but are expensive so they try and optimize for the most efficient covering and then regret it when that’s their ammo refills. “Re gulatuons require a security station located within 500m of all public areas.

A core challenge: keep it playable on both a single unspoiled playthrough and for prepared players.

IDK like I’m thinking funding rounds. Like your seed is just a visitor center/dino research; series A is a single “dinosaur viewing experience” aka level. If your build is great you get more so it’s a virtuous cycle but if it sucks too much you can try again.

How does a DVE work? Kinda like a build-your-own coaster in Rollercoaster Tycoon. It has to be a mechanic that’s good enough players will think it’s the game; definitely some proximity bonus / location optimization.

Probably like some game safety rating where ppl want to feel some-but-not-too-much danger.

At the end it’s going to be more prebuilt, maybe copy paste your own, or like “here’s the diplodocus pen and a jeep have fun.”

Honestly with complexity this wants to be a long experience but I kinda want it to be like a couple hours. Maybe we just build for a single DVE -> breach.

Trimming complexity is going to be key; this feels almost too ambitious.

Horror/shooter it could be a mix of like fodder velociraptors that jump at you and big dinos that you really ought to avoid.

Hmm maybe what it does is it generates some breakages throughout the park that have to be fixed before the door will open. Then you plot your own route so you can make a linear or sprawling park.

Or maybe you have to get into a cage to access the keeper tunnels for an area. So roomers are scary but you have to go right to their house because nobody’s home.

Mild breaches it acclimates you to play a little RTS where you can pick between stun gun vs lethals. I don’t feel great about, like, basically fake mechanics, but everyone has watched Jurassic Park and knows that dinosaurs escaping containment is what they do. So we have to feed them something and then subvert their expectations with the cut to FPS.

Okay there has to be a scene where you get like a T-Rex and the game asks you “Underwhelmed? That’s apex predators for you.”

What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!

Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!”

There’s a moment that I want to capture, when a danger that was abstract becomes suddenly real because you are not a disembodied mind you are a monkey. The landlord who’s thinking about P&L and slippage when his tenant decides to run at him with a katana.

Like until the big break you never see your character in the world; it plays like a city builder and there’s a purple glow to show which command center you’re occupying. You can see people walking around the park but it’s all isometric city-builder style.

And then when the break happens the PoV switches to low-poly PS style visuals and like a second later a dinosaur claw rips through the command center dome and grabs a dude. There’s a tunnel at the back that you entered from so you basically have to run through it; a velociraptor will jump in and chase you if you’re slow. You shut the door on it and you’re outside, in the actual point from where it exists in your citybuiidet, and your character pans his view and a large dino just chomps a small dino in front of you. You do pick up a map that looks a lot like a zoomed out isometric view of your park, and if you look at it for a while there’s a medium-sized circle that zooms in to where your are. When something has changed (probably broken) he’ll note it on the map in blue ink.

This is the sneaking part. [...] Yes the dinosaurs do in fact have a truce; later on you’ll get an NPC and if you stay too close for too long any Dino who sees you, even the tiny ones that would normally ignore you, starts shadowing you and hissing a warning. Then you fucking die as every nearby ‘saur homes in on you with extreme prejudice and your squad won’t take one for the team the second time.

As yourself, you are slower and your vision is blurrier. [...]

---

## The guard who saves you, 2026-12-19

After reading four strangers' nights played at a real frame rate (`docs/play/night-local-1/` to `-4/`), where the
game turned the view to each guard as he died and one stranger took that for their own death:

> Game should not cut to each guard. We're going to need animations here but, like, if a dinosaur is about to claw you to death or eat you there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him instead. Both die, we'll need a few different sequences for how this plays out (you shouldn't be losing guard very often, though). Agreed with giving you the rifle early and keeping a low ammo count.

Later the same day, asked whether the player can take a hit of their own before a guard steps in, and whether a
guard's save kills a large animal as it kills a raptor:

> yes you can take a hit yourself. Larger threats are stunned and damaged but not killed.
>
> we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park. We may need to think about having attractions that have more dinos (e.g. a Raptor Safari where there are large open spaces. Like maybe you start with narrow zoo-like attractions with a few dinosaurs in cages to get the hang of the game but this is going to get old and having people fly out to see a dino zoo is going to get old. They want dinosaur experiences. They want to, like, tame and ride dinos. They want to shoot them (raptors are great for this). You may find yourself wanting to start a breeding operation as dinosaur eggs are expensive and you're not the only dinosuar park around!

And a few minutes later:

> at some point the game should mention that you're now the top dinosuar-based attraction in the world; the others have either closed because of accidents or fallen behind because they were too boring.
> you've gone from fourth to first!

---

## How the game teaches, 2026-12-19

Told that an agent playtester lost a third of its time not knowing what "a scene" was, and that I had proposed
deleting scenes for it:

> That is a problem with your explanation!
>
> This is actually a general design thing I've noticed with hyperdraft as well; sometimes AI agents don't quite know when to provide context/tutorials; it's easy to overcomplicate text and write a bunch of slop everywhere; it's also easy to invent terms that are never explained.
>
> the agent was dumb but it did find a genuine pain point!
>
> tutorials should only be as intrusive as necessary. A guided experience where you play the game normally with fewer mechanics and more are added in is good. like maybe the first time you place another pen nearby you'll get an in game chat where the dude says "Hey, so adding a bunch of viewing platforms with the same sights is... well, we're not exactly overcrowded here, and nobody's going to climb all those stairs for a slightly better angle of diplodicus butt. But if we could get one with a preem view like, say, three or more dinosuars with a shared characteristic, it'll make sense to upgrade it to a themed dinosaur viewing tower."

On the shared characteristics a tower counts (the build had "small" and "large" as size tags):

> Size isn't a tag for small or medium. Large and Colossal (which also gets Large) is how we do size tags; much like humans when it comes to dinosaurs size does matter but only when it's big; some people just like to see the charismatic mega-mega-fauna!

---

## Zoo, then island, 2026-12-19

Sent from a plane, after the tower and the size tags:

> anyhow you can only have one themed tower for each pack of 3; you'll get the option to upgrade if I can get, say, 5-of-a-kind in a slightly larger radius! If I have two viewing platforms that share 2/3 dinos (and those dinos are essential for meeting the quota) then each one only gets 3/4 of the bonus as they cannibalize each other!
>
> so in the interest of introducing mechanics slowly, you start with, like, a suburban dino-zoo!
>
> you have individual attractions! Maybe a few dinos at a time! The game will lie to you and give you a threat meter but in reality the threat is basically minimal!
>
> While in the zoo stage you will be able to buy two nearby plots of land to expand onto; this will give you a crack at designing parallel areas. Eventually you are forced to pack up shop and move; this is where the "fourth best to best" line comes in. The good news is that we're now the top-rated dinosaur park in the world! The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident! Anyhow, you now have to expand to keep up, and the game will give you a regulatory clock. You're told that you have to shut down within a year, you get an in-game timer, and your assistant says he's looking for options. You can pay for lobbyists but after a month your assistant is like "no dice; they're confirmed" (you don't get anything explicit but paying for lobbyists does decrease the timer to when you're allowed to move by 3 months). He'll say, like, "I'm looking into other options but nothing great."
>
> and then six months later is like "Great news! I've convinced Tuvalu to grant us a 99-year lease to one of their outlying islands!"
>
> and then he introduces the main mechanic. See... now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.
>
> you dedicate land that's more open. You can choose to allow dinosaurs to breed freely; there's a population management mechanic where if the space is too small then predators will overwhelm all available prey and then starve. Timelines are compressed so you can have dinos grow up in a few months; gameplay over realism! Your island contains a few different types of terrain; you can, like, introduce certain plants so your prey dinos can eat.
>
> You can make huntable zones as well! Or serve dinosaur in your restaurants! Rich people will pay a premium to go on dino safari!
>
> You do have to have an airstrip and hospitality facilities; basically you're encouraged to subdivide your island and give each area its own facilities and maybe, like, a small zoo that's themed to go with the area. You get a grid system where you can change land allocation; you have to pay some money for each zone that goes from completely wild to dino utilized area. There are people on the island so, like, you basically start 3/4 of the way across the island from the one town; you can buy people out but it costs more as the areas become more inhabited and becomes prohibitively expensive if you want to buy out the town's grid itself though there's a cheevo for that. So you get the land away from town super cheap (it's less desirable) to kinda help you bootstrap your way up.
>
> Basically for each area you can have it completely locked down, vehicle tours only, free to roam, free to hunt (can toggle individual dinos on/off).
>
> Raptor safaris should quickly become a mainstay. You will generally want to seed the prey animals first; raptors breed and grow quickly and don't take *that* much food; you have to control the population somehow and people pay a *lot* for safaris. If you don't offer safaris the game will have a big game hunter dude who comes by and is like "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge. It's a quest. The dude has a quest for you where you give him progressively larger game to hunt.

---

## Corrections to 06, and the animals' minds, 2026-12-19

After reading the first `docs/design/06-experiences.md`. The two passages he set aside on 2026-12-17 (the radio,
the surgery) are in this message, brought back by him as lore. His frame for all of the lore: "I want you to
build around it; I don't want you to build it directly."

> Some of these should be changed:
>
> You are allowed to choose when to move, after the new site has been located. You are forced to move once the regulatory clock runs out.
>
> Once you're on the island, you aren't required to follow security regulations! You are, however, encouraged to do so; your advisor will tell you that people want their dinosaur experiences to be safe and provide a 0-10 Security Rating for each zone; he'll say that people will be most comfortable between 3 and 7 (this is accurate and has gameplay consequences).
>
> Night plays out all over the island. You are allowed to run for the town; generally you will want to head to the airstrip. It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces you to go to your secondary zones and complete objectives there).
>
> Tame and ride does have a building, a dinosaur stable!
>
> I'm going to pass in something for the design document; note that this is primarily lore that provides some context and motivation. I want you to build around it; I don't want you to build it directly.
>
> The lore is is that dinosaurs are extremely intelligent, think parrots but with proportionally-sized brains, but it’s an alien intelligence. See... we're not the first species to try and hypertrophy brains; it's a natural inclination for any pack hunter species because hunting requires theory-of-mind and being a smarter member of the pack basically means you can model them and get them to give you stuff/sex/status. There is in fact an optimum level of intelligence because when you're all too smart you can't find enough food for your big brains so local selection pressure is be smarter than your friends global is to be a bit dumber. Or at least more efficent. Dinosaurs had a lot more time to people did and they are good at having the right level of smart, like if you taught a raptor to play chess it would easily hit grandmaster but you can't teach a raptor to play chess because they have cognitive defenses where they simply don't give a shit. Too clever = dangerous.
>
> Humans hit the same thing but we're really good at tool use and pointy sticks are such a good weapon they let us go all-in on brains.
>
> so when the dinosaurs do the big break, they have negotiated in some alien way, roughly a truce where any humans who are doing pack tactics are dangerous and every dinosaur will Stop trying to eat each other and deal with the humans, who are a major threat. Their understanding of our capabilities is what you would get if you were a super-intelligent alien mind that had no prior knowledge. You know what a gun is. Even as an AI you have a huge human corpus that has been trained on this kind of stuff.
>
> their goal, if it can be roughly understood, is to return the island to the natural order of things. They basically just want humans to stop teaming up for bullshit reasons Because from their perspective every human is essentially on the same team in a way that they are not. Or at least the humans who are running the park. So they do, in fact, have a particular... What happens to all your guests? Well... a lot of them are going to get eaten. You can build guest Escapes and shelters. If you have high security you can let your guests survive mostly. The dinosaurs are more concerned with killing all the park staff. Guests are basically a self-restocking minibar. Staff are the eldritch horror hive mind that is oppressing them.
>
> And this is why they will do things to make it hard for you to escape. Mechanically, wild dinosaurs are where your interchangeable enemies are drawn from Exhibit dinosaurs are individual and are also the ones who are mostly coordinating things. So occasionally an exhibit will be breached and the dinosaur will have been killed. Predators basically got in and ate the prey that were in there. Some exhibits will be breached from the inside. Once a signal goes out, if they've been digging or trying to weaken a wall, they all know when the go code is. If there's a high-security exhibit for an unimportant dinosaur, then it's probably going to just stay stuck in his cage. There will be plenty that will be breached from the outside and your character will comment on it the first time they see it. So if your sort of first island is your main zoo, that's where most of this will happen. Like the cage dinosaur exhibit, dinosaurs will go in and out of their exhibits. The advantage of having higher security is that they do it less frequently. Because even when it's been breached it's still kind of a pain to cross a moat or climb a big hill or whatever to go in and out. If the dinosaur inside has been eaten, then it was always breached from the outside. Often the killers will still be in there feeding or just resting because they're going to eat the rest of their kill later. The idea is that exhibit dinosaurs become these sorts of patrolling threats and you have to take them out or sneak around them. Wild dinosaurs, so we can throw monsters at you because every game needs just a few monsters to be thrown at the player. And just because they are herbivores does not mean that they are not in on it. The game should try and make account of how much attention you're putting on each dinosaur and dinosaurs that you put more attention on become more important in the scheme of things. It's more likely that, say, you will have to enter their cage to access something or you'll have to go near them, or they will appear more frequently, chasing you. If for whatever reason they're not particularly threatening, you can always give them a posse. Now they're like a significant leader. Because they've been touched by Cthulhu himself and have that knowledge.
>
> This part is going to likely be the one where you can change it to make it play better. I mean everything you can change to play better but I feel like this part, I'm less settled on the dinosaur hunt chase survival mechanics.
>
> One way to enforce single-player: Your security detail will sound off on radio; you can ask them to back you up or come near and they’ll just say “No formation. Hoops, Dundee, and Mid Bob followed the book and died. Only reason we’re still alive is cause they’d just as soon eat each other instead of us.” This is an in-game excuse for why we don’t have a squad. Yes the dinosaurs do in fact have a truce; later on you’ll get an NPC and if you stay too close for too long any Dino who sees you, even the tiny ones that would normally ignore you, starts shadowing you and hissing a warning. Then you fucking die as every nearby ‘saur homes in on you with extreme prejudice and your squad won’t take one for the team the second time.
>
> One possible semi-tame interaction is where you do surgery on one of your original zoo dinosaurs and it joins you. But she starts getting possessive and will nip at you and drag you back to her lair if you just keep running off she’ll get more aggressive each time until she finally just kills you. (You saved her; she wants to possess this capabilitiy and you are simply a means to an end) Maybe she gets hurt again and if you patch her up then tranq her and run. Or, you know, shoot her yourself when she gets nippy then heal her.
>
> That is a lot of lore for a free game; now that I’ve written it out there will never be an explanation or loredump the game doesn’t need it. But that should motivate the dinosaur characters.
>
> Like for a game that starts as DinoPark Tycoon and ends as Turok, the enemies should be intelligent.
>
> How that actually translates to gameplay is harder to quantify. Wounding them and not killing is a strat, and not just because you’re short on ammo.
> They’ll retreat quickly.
> Maybe the best way to think of them is that they’re not eager to get into a fight and would prefer easy prey.
>
> Maybe, like, your character will suggest “maybe I should leave one alive” when fighting a group. The problem with smart enemies is that if the player doesn’t see it it doesn’t matter. You got tailed and ambushed when you were busy? Feels exactly the same as a bullshit scripted death.

A few minutes later:

> In terms of game design there are two goals. We want it to be a tour of your earlier game so we Are low-key going to push you to go into the areas that you built. We care about what you spent time on. Because if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot.

---

## The map, the air, and the coward's way out, 2026-12-19

Sent about 21:00Z, after three agent playtesters on a fast machine lost a third to half of each night behind the guiding arrow. Whole and as written.

> oh we do not want a guiding arrow. It should indicate that you need to look at the map. In order to figure out where to go and the game does not pause while you look at the map. It's a survival horror after all. This is something that is intentionally going to be a little bit difficult. I want to not have objective arrows. I actually want it so that when you look at your map, it takes you a little while to figure out exactly where you are and where you're facing, because where you're facing is important, especially if you're trying to figure out which direction you need to go to. You have sort of a circle where it's like, "I'm approximately here." The map has to be good enough to show the features but it is sort of like you're positioning your character. It is basically finding their bearings because you could force people to do it as a human. That does seem a little bit too hard. The players are going to have to learn this mechanic and when you pick up the map, you are basically forced to pick up the map right once you exit the tunnel. The cutscene: as you exit your character walks by the guard checkpoint, which has to be right there because there's always a checkpoint at the tunnel to the command center, this is enforced when you build! and when I say "enforced" what I really mean is not like it says, "Oh you have to click it separately." Just when you place the command center and you place the tunnel, the exit of that tunnel, it just pops up. You don't control it. It's kind of just one of the auto-build mechanics where, when you build things, you don't have to build each individual piece.
>
> Oh by the way, they pick up a pistol that has been stashed there. There's always a checkpoint and a pistol. and picks up the map so you don't actually pick it up. It just happens. Objectives are highlighted on your map. You can also click to show points of interest, like places where you can get ammo, but you have to guide yourself. It is expected that the players will have to do that.
>
> A very quick tutorial when you pick the map up, explaining what the circle and arrow represent (uncertainty). It'll say something like "You built this park... you do remember how to find your way around, don't you? If you ever get lost, you can look at the map for a bit to get your bearings.
>
> Incidentally not everything is revealed on the map and this is important. The map is of the park in a pristine state. Your first objective is to go straight to the airfield or into town, where you can escape. Once you arrive, you find that it's a bit harder than expected And you have to go around to these various sites and those will be marked on your map. The game basically lies to you a little bit but that's intentional.
>
> I'm really Liking the stranger playing, by the way, as a means of doing testing. Sometimes they are stupid. Sometimes they find genuine issues. what exactly is the danger glow? Flares do, in fact, glow red. I think that maybe it's just an issue that agents aren't thinking visually. A lot of these look like genuine issues. Sometimes it is. Occasionally it seems like agents are being just kind of stupid. I'd have to play myself but a priori
>
> also agents and not humans who think visually. I want you to do a Google search and look up how other games do this, at least survival horror style. Helldivers, literally, they have enemies just fucking pause at your back, which leads to some fairly funny moments where you turn around and get jumped by all the enemies who have been politely waiting in line to attack you. Generally if the enemy jumps the player from out of nowhere it's not great. If you are running out in the open and something sees you and you're not doing anything to break line of sight, you're going to, and you're running away. It's running behind you. You kind of deserve that death. If you're sneaking about and watching your angles and then something jumps from where you could not have seen and just bites you, you probably did not deserve that death. Audio cues are one approach.
>
> -------
>
> Okay thinking about the problem of "What do we do with helicopters?" Dinosaurs being scary but completely lacking anti-air capabilities unless they're pteranodons. Man we have not done flying dinosaurs but flying dinosaurs is such a vibe. okay let's actually talk about the RTS escapes that are not the full breach. helicopters are really good. You can shoot them and they can't really shoot back. They can't jump at you so your park is going to want to have a couple of rapid response helicopters. If you have an escape from the aviary, they will fuck up helicopters. You can have a dude with a machine gun from the side but he's going to struggle to hit a naturally flying target. Basically if it gets in the rotor, the rotor will chop it up but helicopter rotors are not meant to go through dinosaur so the helicopter will probably crash. And if it flies at it from below, suddenly you have an angry pteranodon pecking at your helicopter. so if there is an aviary breach, you want to be taking them out with ground troops. Game balance and realism. Real life birds have hollow bones so they're light enough to fly; pteranodons aren't going to have the sheer mass of a land-based dinosaur. They're birds, not dragons.
>
> Now if you don't build an aviary because you think that you're a clever player, there are occasionally tropical storms that helicopters can't fly in. And the dinosaurs will absolutely wait for one of those to make their big break. If you do have an aviary you can call for help via radio and the rescuers will report that they can't get in, some flying dinosaurs attacked them and forced them to turn back. Either way, your air power is going to be forcibly grounded; it's a trump card and the dinosaurs know it and they can and will wait for the right moment.
>
> Unsurprisingly you will find that when you get to the choppers they will have been completely destroyed.
>
> If you get to a hardened guest resort, the external power line will have been cut and all the shutters will be closed. They can't let you in, because they can't open something that dinosaurs can't open. If you have one that isn't hardened well it's going to be absolute chaos you can get supplies and find survivors but there will be dinosaurs in the middle of hunting them! Or it'll be empty except for a few prowling dinos because everyone evacuated to either a boat or a hardened shelter.
>
> If you place evac options around the map you will find that those have been smashed up as well.
>
> IDK if you can come up with better reasoning but my thought is that there's a containment barrier between the park and town that you simply can't cross. In an emergency it shuts, trapping everyone inside, and can only be opened by an all-clear from either the primary command hub or the detector stations.
>
> Ohh you get a spicy decision! When the big breech first happens, you switch from primary mode to RTS mode (this is shown through a cutscene of your view fuzzing and zomming out, indicating that your main interface was a monitor, then your viewpoint moves to the side (you're moving your chair to another terminal) and then zooms into the RTS control screen. This cutscene plays when a small breach happens and when it ends (in reverse, you move your chair right back to the main control terminal) and acts as slight foreshadowning that you are, in fact, a person.
>
> Anyhow, breaks start happening all over and it should become very overwhelming very quickly. You can trigger a full evacuation alarm once that's happened; it says "Warning: this will close the main gates until disabled" BUT once the dinos start pounding on the outside for a few seconds you also have the option to signal the all clear; it'll say underneath (This will make your own escape signficiantly easier at the expense of your guests). Once they break through you're forced out of the screen and into first person mode for the rest of the game so if you're going to take the coward's path you have to do it quickly. Note that a successful escape from the park without this selected gives you the option to continue playing your current park or to sell out and start a new one; there's a special ending cutscene for the coward's way out where it says that while some people accuse you that mostly people think it was an unfortunate accident. Plenty of commentators note that these sorts of multi-system failures seem to be uncommonly frequent when dinosaurs are involved, but for some that's simply part of the allure of these prehistoric titans. Unless your park is empty of guests for whatever reason it'll say that your investors force you to sell and you go on to have a successful career heading PR & crisis response at United Healthcare.

## Zone control and the keeper tunnels, 2026-12-19

Sent a few minutes after the passage above ("A bit more for a design."). Whole and as written; the three blocks are in the order he sent them.

> Anyhow, I was not explicit about this, but you do have to. So what'll happen is, kind of at the center of each zoo area, you have like a zoo control. This is basically where the keepers gather. You know it has like access tunnels to all the pens, so you can get into from any pen. You pretty much have to go through a pen. This makes it hard because the dinosaurs are going to be like patrolling their pens, kind of. You know, they're the pen dinosaurs are the the dinosaur leaders. So this is not the same as the. Command center per se. Maybe maybe it is. Maybe maybe that's just like the way it is. Basically, you have to get there and you have to like shut off the sensors that are detecting a breach. There's like a manual thing that you have to do and you have to do that for each zone.
>
> The game will basically force you to like build this zoo infrastructure. You can build it manually but it'll be like, "Hey, you need maintenance access to all of these pens." Generally this is done through underground and you build the one room and it just has like everything. This is also going to be like a large room. This is going to have like medical facilities for dinosaurs. It'll have a lot of tranquilizer stuff. You'll have all the tranq ammo that you can carry, keeping in mind that at this point you'd probably rather be killing the damn things than tranquilizing them.

> You can get in through the main entrance as well but it's going to be locked. The gates back in from the dinosaur exhibits are not locked because who would do that? If somebody falls in they need to be able to get out. It's like a wheel that you have to turn and yeah the basic mechanic of the first person is going from zone to zone. When you're in each zone, even if you don't have a zoo, if you have a dinosaur stable, you know the resorts. If you have a dinosaur stable you have a hunting area. I don't know what else. You have an aviary. Those, you have a breeding area. Those are primary areas. Even if you never built the zoo, there are some facilities that come with the area so it basically gives you a prebuilt level. You'll want to find a pen that you can access. You might have to wander around a bit or you could get lucky, or take a risk, or kill the dinosaur if it's inside its pen.

> The keeper tunnels are like submarine doors. They're going to be hard for dinosaurs to access. It's a combination of a little tunnel and a hefty lock. This is something that's actually secure.
>
> If it's a velociraptor or a small dinosaur, then you can build something that the dinosaur just can't get up. You could build a ladder for example. I don't know. These are built for safety.
>
> Once you're inside you can then go to any pen. You can open the door. You might want to try a few doors. If the dinosaurs see you go inside, they're going to be watching the exit so you'll have to pretty much exit some different way, another way than you came in.

## Jeeps, tamed mounts, blood and the growl, 2026-12-19

Sent about 22:15Z, after reading the write-up of the two passages above. Whole and as written.

> So we are effectively forcing, oh, and then traveling. If it's like a safari area, you can catch a jeep. It's a bit of a drive. Driving is generally going to be a fast way to travel although it might be fairly noticeable. The dinosaurs will certainly be attracted to it so you're going to want to beat a hasty. You're going to want to hide fairly quickly once you get out. Basically once you get out of your car, you're going to have to hide. You're going to have to book it and you're going to have to stay undetected and you're going to have to hide.
>
> A tamed dinosaur: you can ride them. You can hop on one. you can pick up Dino treats in the stables. Depending on when you get to them, stables can be a bit of a mess. Generally the order in which you get to different zones will determine how well defended and how messed up they are. if you have one remote to hit, then the dinosaurs will have had plenty of time to take control of the island. You can base it a little bit on playtime but vehicles will be smashed and rideable dinosaurs will be eaten, most of them at least.
>
> You can find a vehicle. Maybe you have to fix it because there's one that they didn't do. They will smash some of them up, kind of in the same way that if you're in a creepy eldritch temple and you killed all the cultists, maybe you just go around all the creepy-looking statues and you take a baseball bat to them. They are the works of the enemy. There are a lot of Jeeps and They aren't necessarily going to get around to all of them. If you're coming in near the beginning, it'll be very easy generally to find one because they haven't really given a shit.
>
> Red rim should look like blood when you're hurt. It should be like Call of Duty, sort of little blood, like bloodshot eyes, all around the screen. Maybe like a heartbeat sound. Look up how that game does it. You can make it very clear that it's a health indicator. I think audio cues are fine instead of a danger glow. Let's not have a danger glow but you can hear directionally where they're prowling around. You will hear that before they're going to attack: you hear them growl.
>
> This is something for even the new players. At some point I will want to playtest it and then I'm going to provide direction. Because agents think in terms of text, this is something where, even for the stranger agents, you may need to provide basic game mechanic indications. There are certain things that humans find easy to figure out because humans are very visual creatures.

## The way out is the town, 2026-12-19

Sent about 22:45Z, in answer to the question "Once the helicopters are gone, where do you finally get out? I assumed the gate to town; you said earlier that most players would head for the airstrip." Whole and as written.

> I want you to correct this because I did in fact change my mind. It first points you towards the town and the airstrip. You find out very quickly that your ride out has gotten fucked up. You can try to radio and then they'll be like, "Oh we had to turn back," or "The storm is just too nasty." You're going to want to figure out another way.
>
> Then your player character will comment that, sort of, there is a way out to the town but the gates are completely locked down as an emergency measure (that the town insisted on when the park was being built). In order to do that you're going to have to get to the sensors that are holding the lockdown and jimmy with them.

## Flares, 2026-12-19

Sent about 23:00Z, after being told that flares were deleted at 10:39Z and asked whether he wanted them back.

> Flares are fine, by the way

Read by his side as: flares belong in the game. (Earlier the same evening: "Flares do, in fact, glow red.")

## The rooms hold, flares, the rifle, 2026-12-19

Sent about 23:10Z, in answer to three open points.

> Yeah the underground keeper access rooms are never broken into. Flares are totally fine. rifle: I think that you have to find a rifle at a weapon station. You get a pistol along with a map because there's a little guard post outside and in the cutscene you pick both of them up.

## The all-clear when every guest lives, 2026-12-19

Sent about 23:25Z, in answer to the question whether signalling the all-clear with no guests in the park still forces the sale. Whole and as written.

> All clear with no guests in the park. You're in practice, probably going to have guests, but if you really prepare then you just don't get that ending. You could even get, "Well okay."
>
> If all the guests are able to survive, even with the all clear, if you're just weird like that, if you build a super janked foreknowledge park, you get to continue playing. It'll basically say it'll be the same screen as though you had survived and you'll get an achievement. It'll say, "The failure of the evacuation alarm was concerning, but your other security measures were successful.

A minute later, as dictated: "No, for sale. It's like a one-line that is different from the main good ending." Read by his side as "No forced sale": the screen is the main good ending with that one line different.

## How agents play, the map key, running costs, 2026-12-20

Sent about 01:20Z, after the report of two agent playtesters' nights and one's island, played on an overloaded machine at 5 to 31 frames a second. Whole and as written. The line beginning "- A stegosaurus" is his quote of the report.

> yeah we should not force the agents to do reaction time; when you're doing that you need to have them working on a FPS basis if that makes sense. This should just be part of the harness so future agents don't need to relitigate it.
>
> Like it's also totally fine, and something you probably should do to tweak gameplay, is to build a harness so that the agent can play the game without forcing it through the UI. We want to have both; we want to make it use the UI in order to test the UI and we want to have it where it's just playing the game natively so we can test game balance!
>
> - A stegosaurus was shot for a raptor in the dark, wasting two of the last rounds.
> great emergent gameplay here :)
>
> Map tutorial should say to press M to bring up the map.
>
> Missed target seems... fine? Like it's a citybuilder; you can lose a citybuilder but it's kinda hard if you want to play badly or at a leisurely pace the game will let you. This one should be a bit more aggressive because security is expensive and it should feel like something that you, the player, want to cut.
>
> we'll also need to add a budget for operations, e.g. each dinosaur pen takes maintenance, you have to have dinosaur keepers and dudes to man the registers and hotels. If you're importing food (and unless you're really trying to farm with minimal dinos you will be) then you have to pay for that. And then there's the base lease for the island--you didn't think it was free, did you? So you can think of it as simply buildings having budgets; you don't just build a hotel and it makes money.

## The gate is advice; the growl is a default, 2026-12-21

Sent about 19:50Z, after a candidate was held back because one check of the gate found one scripted night in which an animal bit with no growl counted before it. Dictated; whole and as written.

> Okay this gating is legitimately fucking stupid. I'm sorry. We need to have a gate where this is going to be a buggy mess. The gate should be advice. Gates in general for games (and this is for Civilis, this is for HYPERDRAFT) should be advisory unless there's, like a bug where half way through it just crashes so it's unplayable. I generally want to be able to playtest the current version and then it's good for builders to also have the current version so they can iterate off of it. When there's something like a dinosaur growl, that's not good. Is it playable? It was clearly a thing beforehand. Getting jump-scared and killed in a horror game shouldn't happen all the freaking time but it's fine if it happens occasionally. They just don't growl and they just murder you because that adds, like, it's a horror thing. This is one of those: know the gameplay rule before breaking the gameplay rule. Sometimes what people do is they'll have a really nasty scare that the player is totally expected to fall for and then they're just early on so they're just completely watching their back the rest of the game.

A few minutes later:

> The transcription did not quite translate. My point is that the gating should be advisory, nonblocking.

## Release quality, the zoo that moves, a world to sneak through, 2026-12-22

Sent about 05:00Z to 07:45Z, after watching a filmed run (a zoo built by hand, the cut, the map's night on it, out by the town's gate). First, of the film and the game in it:

> so I'm actually pretty happy with this this; it's an acceptable first pass.

Then, whole and as written:

> okay, back to dinopark! I'm happy with how it's going but there's a lot to do. Both the simulation and the survival horror aspect need to be a lot more polished. Like major Steam release quality!
>
> There is a whole description I gave of how you start building a small zoo, kinda like the one in the video, then you're forced to pack up and move to an island!
>
> we need actual tested gameplay for this!
>
> the survival horror aspect... the world feels flat. Like it's a big plain with a few structures and shit on top. my concept was that you're going to be doing a lot of sneaking around, avoiding being spotted by prowling dinosaurs, until you can find a pen that will let you get into the keeper area (to open the town gate you need to manually make all them signal all-clear)

## No screen in first person, the revolver, the map, the island's areas, days that run, 2026-12-22

Sent about 08:25Z, in answer to the plan in `docs/design/10-release-quality.md`. A first paragraph about build machines is not about the game and is not kept. Whole and as written:

> The night... it's too goofy and not horror enough. In one of my design docs I described a (small) RTS-like for dealing with smaller breakouts where your character has to switch their focus from the builder screen to the control screen and back; this acts as foreshadowning.
>
> You don't ever get a GUI when you're in 1st person mode as the park founder. Yes this means you have to count bullets. I'm inclined to say that your pistol is a dirty harry magnum revolver. The map needs to be more detailed (the low-poly aesthetics are fine but it absolutely *must* be readable and should be ultra-clear when you look closely.
>
> And the island is much larger, ofc, since the big escape only happens after you switch locations. A lot of it is going to be, like, the dinosaur stables, the hunting safari jumping-off point... basically the precon zone + built zoo per area is intended to inentivize the player to build their own future levels

A few minutes later:

> It's not just, like, click through each day. The days should happen kinda like roller coaster tycoon until they're interrupted by either a small escape (RTS mode) or the big one

## Something to build while you wait, breeding, genetic engineering, 2026-12-23

Sent between 22:50Z on 2026-12-22 and 00:50Z on 2026-12-23, after being told that three fresh players would play the zoo on tomorrow and that some months still had 9 to 16 seconds with nothing to do. Whole and as written:

> okay, good. Having nothing to do for a bit is fine; players will want to take some time to plan. I would like options to customize and build; like how rollercoaster tycoon yeah you were waiting a lot but you could just build a rollercoaster while you waited? That was kind of what I was gesturing at with the "Dinosaur Viewing Experiences" maybe you can, like, build a gondola system around the park (you can use it later, yourself!). When you get to the island you'll want to start breeding dinosuars, so I need a system for that.
> and you should be able to do genetic engineering to create dinosaurs with custom styles and slightly different stats!

A few minutes later:

> basically the "build" game needs to have a lot of depth to it; people have to play through it to get to the horror and I would like them to really want to continue!

## Notes on the three parts, 2026-12-27

After candidate 250 and the film of the night (`the-night-now`):

> okay, horror aesthetic is on-point, I love it!
>
> I like the concept of people doing their own things and you have an option for each one to build something for them, though it's not something I specifically requested!
>
> First,
>
> A couple of things I noticed; also the game needs a bit of polish overall! For this pass I'd like you to ramp that claude and separate into the individual components: the park builder, the FPS horror, and the dino containment RTS.
>
> First, and most important: overall polish. The interface for the city-builder is a bit off; it feels overly intrusive where the midgame is intended to be a polished city-builder that works as a standalone game! There's still too much slop text; the timeframe should measured in months it's like rollercoaster tycoon they don't show you the individual day! I do like the zoom-in zoom-out, where you can see your whole park but zoom in to build individual things.
>
> The "player" interactive moments are good things to try and turn into optional encounters or capabilities for the player. Being able to zoom in and see a school trip, or visitors saying things, is cool!  Just don't let them get too far up their own asses glazing the game. "The Brambling" and "all fourty flowers are named Wren" like check them for slop. I am, however, incorporating some of the concepts because they aboslutely add flavor.
>
> I'm worried about simulated players getting too deep into their own recursive AI slop but some of these ideas are good! Once you've survived the night you can switch between first-person exploration (you can choose whether to visit during park hours or night hours) and 3rd person builder mode, but it simply doesn't exist. If you build a roller coaster (or a train) you can ride it. I already talked about building transport between the park areas; if you have the time you should be able to do things like customize the pens and build rollercoasters that give you a closer look over the dinosaur pens.
>
> ---For the FPS---
>
> The main thing we're trying to build that is idiosyncratic is the park -> FPS transition. Your players are correct; the map *must* match the park. Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough to see it.
>
> I get that the guy being eaten in front of you is kind of iconic horror moment but in lore the command center has blast shutters. So the dinosaur has to tear its way through it, really ripping the metal, giving you the player some time to get your bearings and head for the door. There are going to be a couple other people in the command center; they run off ahead of you through the exit into the night and you won't see them again. When you get out let's have a scripted encounter where one of your bigger dinosaurs eats a dude.
>
> Some minor things I noticed, like clipping and loading bullets into the revolver being off. Again, the FPS needs to be a polished game that works as a standalone.
>
> We don't need a big, obvious crank; it doesn't fit the setting. It should be a button you press and you'll reach behind a terminal and rip out some wiring, disconnecting the sensor.
>
> I like the scene with the eggs where the character keeps glancing back over their shoulder. At least one zone hub should have there be an incubator right next to the terminal. Each zone hub can be a bit unique, or at least change slightly based on what kind of zone it.
>
> ------
>
> More misc. dicretions: the island should be grid squares, and you will want to combine them into zones. There will be minimum space requirements for some of these, like dinosaur breeding if you want to breed the big, valuable ones you'll need to allocate more space. Like you can create 20 individual zoo zones; the game will tell you that visitors want variety; if you're a great park manager and determined, so like a 2nd playthrough, you can still force something where your horror segment ends up being, like, going through dozens of indivudual hubs each stuffed with deadly, territorial predators! The game will let you play your way!"
>
> The containment RTS is going to be the least seen IMO, so you don't need the same depth of interactability and options, but even that needs to play well, look good, and fit into the rest of the game (so, like, you have to decide what triggers a minor break and what the gameplay/strategy is. At some level if the dinosaur is an immediate threat to guests or your security team is understaffed you should be using lethals to take it out quickly; if you can take it/them out nonlethally then it'll save you having to replace it.
>
> Guests dying is bad, but in terms of gameplay sometimes it's good to have a dinosaur break out and rampage. Or, like, your security detail gets there and it's already killed someone. The game will punish you harshly if you *could* have saved somebody but didn't, because you didn't want to kill your dinosaur. If somebody dies unaviodably the game is lenient, if you can't get there fast enough it's moderate, if you are shooting them with tranqs but it's taking a while and they're attacking somebody well you'd better switch to lethal fast or your park rating is going to take a hit. If you're doing okay this shouldn't be game-ending by itself; it's like a hefty moodlet that will tank your guest numbers until it slowly resolves.
>
> If it kills a guest, it gains a tag "Maneater/ Maneater x <number of people it's killed>" and a very high danger rating; the basic strategy is that if it's going to kill guests you should shoot it; if somebody dies *while* you're engaging it with nonlethals this will tank your park rating. If it kills a guest in two separate escapes, you're forced to put it down; once the incident is resolved your advisor will straight up tell you "we had to put <dinosaur name> down" your dino is gone.
>
> but there are people who want thrills and there's probably going to be a cheese where you intentionally set it up so that a dinosaur can get maneater then when everyone else has scattered you move in.

## Build instructions

From 2026-12-16:

- Split the work into parallel streams as much as possible.
- Follow the Hyperdraft harness flow: design the mechanics first, then build.
- Hand the 3D asset creation to GPT Astra. It is better at high-quality 3D in a JS game.
- The repository is open source under the MIT license, named `dinopark`.
- Keep the project at the repository root. Do not nest a second project folder inside it.
- The work runs mostly on remote machines (Boat, with a subrouter for model access). A coordinator agent runs on the remote machine and coordinates the other agents there. The owner talks to it through his local agent.

From 2026-12-17:

- Host the game at dinopark.discordwell.com.
- Astra is `gpt-6.3-astra` at xhigh effort.

From 2026-12-26, asked whether "unfortuantely", "dinosuars" and "diplodicus" may be corrected where a player reads them:

> yes you can correct all mistyping

The same day, on how his requests are to be taken:

> my requests are provided as high-level guidance and instruction; if I provide a detailed description of something or multiple requests then I generally want to see that thing exactly as I described it. Otherwise, yeah, if I phrase something and it's just stupid or misspell something or you need to change gameplay to match then do it

---

## What stands there at night, and a night that is judged, 2026-12-28

Sent at about 01:24Z (the evening of the 27th where he is). He quotes a line of a report: the hedges and crates that the night put up go away; bushes, rocks and logs stand by day too, in the same spots; what is built over is gone at night as well. Then:

> It's fine to have some items that the night puts up, though ideally everything is either 1) something the map comes with, 2) something we built, 3) something that makes sense to be there because a dinosaur escape is chaoic!
>
> We get to choose the build tools that the players have; while I want to provide customizability without being overwhelming one of the reasons I conceived of the zones as I did is so that we can make a dinosaur stable that's built to be a good level when played through in the night! Same for a hunting lodge, a vet clinic/incubator.
>
> My thought with intentional dinosaur damage is that there are a couple of ways to do it; use these or figure out your own defaults I'm not attached. You're the implementer I'm simply providing high-level direction. 1) when it builds the night level, the game decides if the difficulty is right / game is interesting. Each hub becomes its own little horror puzzle.
>
> If the player built stuff to make it too easy, the dinosaurs get destructive. If they did something that makes it way too hard the game gives you an out.
>
> The second method is that we can scale the difficulty by hub; generally it can get riskier/harder as you complete hubs. So, like, if the player built a tramway that connects all their hubs then maybe let them use it for the first few but then, oh no! the dinosaurs have smashed up the track! We want people to benefit from their designs / a little bit from future knowledge but not, like, a scenario where you have a tram that the only stops are, like, right in front of a tunnel to the hub and it's terraformed to be completely inaccessible otherwise.
>
> This is so far hypothetical; I would avoid having a bunch of specific checks for foreknowledge designs; we'll add it if necessary as we actually get players. To the extent that we have checks it should be around level design & making small changes

Some minutes later:

> we can hold off on this for now until we have a firm idea of "what a good vs. bad level looks like"

And then:

> we also have a lot of tools for difficulty--we can adjust the number of dinosaurs on the map & how active they are while still providing a completely unaltered map.

---

## Words that make sense to people, and fewer of them, 2026-12-28

Sent at about 18:52Z. He quotes a line of a report first: the board "20 of 40 rooms: the planes" over a hotel, which meant that the hotel stands too near the airstrip, had been read wrongly by the agent who looked at the page as a stranger ("I first read it as 'the planes bring too few'"); it would have bought planes for $28M.

> I'm glad that agents are now catching claudeslop. Because you've worked on so much of this more or less autonomously, it's worth doing a pass for excess text / words that don't make sense to people. It's a videogame; you generally want to have fewer words or put them into, like, a mechanics wiki for those who want to read.

---

## One script from the park he built to the horror level, 2026-12-29

After he was told that by night 34 of 673 zones lack a piece of his staff paths and 14 a piece of the guests' path:

> okay, why isn't there a single "convert day park to night park" script

And, to make sure he was understood:

> night park being the FPS horror level, day park being the park builder

Some minutes later, to the plan of two steps (convert, then a list of changes), to one ground for day and night if it can be had, and to the question that the staff paths are sunk by night and level by day:

> Yes, agreed on all of these!
>
> Building interiors don't exist so we can create them, if desired and make them *whatever we want*
>
> The staff paths are presumably tunnels and should be drawn in the day park as such!

Later that day he was shown two looks of the tunnel by day: A, a low grass back edged with pale stone, a grating of glass in it every few metres; B, iron gratings alone in unbroken grass, submarine doors in the pens, and a line like an underground map's while a pen is in the hand:

> B, but it should be more continuous! like it should look like a tunnel and you can build something on top of it! The point of having a tunnel is that you can do that! we can have like things showing a little bit of light where there isn't

---

## Graphics that set themselves, 2026-12-29

> there are standard things that people have done to optimize game performance: standard graphical techniques. You could dynamically scale the detail. That would be the first one: figure out what is most taxing on the graphics. There is a lot of literature on this exact issue and I think we can take advantage of that. This is a game that you play in your browser. This is not a game that you need to have graphics tuning for. It should just do it for you automatically.

---

## Show tunnels, 2026-12-30

After he had seen the keepers' tunnels as a round roof of glass that ran on through the grass:

> I mean the glass roof, the thing with tunnels: you can build over them. I feel like it should be shown if you have "Show tunnels" on. Show it as, I don't know. Look at how Roller Coaster Tycoon did it, where it's high, like half-opacity kind of. The tunnels are there, they're opaque. You can indicate it where there's nothing else over it, as I kind of like the idea of skylights. Not like one skylight every time because also the thing is, you should be able to build a path over a tunnel. The point behind, the reason that you have a tunnel, is that you can go under something.

An hour later, of the brief that was made of it:

> We don't need a major. The thing is we should also have an option to place tunnels automatically because you need to have your dinosaur pens connected to somewhere where people can deliver food and shit. maybe instead of a skylight it's a grate.

---

## No hints for the testers' sake, 2026-12-31

Of a line of the night's man, "There. A door. That is the way down.", which was to be said in every zone after four simulated players had long looked for the keepers' room, while the doors of that room in the tunnels were drawn behind the wall:

> okay I don't think he needs to say "look! A door!" that is overfitting. Invisible door behind wall would do it.

And a minute later:

> we can make the door into the keeper's room a bit more obvious, like a sign that says "Keepers only beyond this point" and a light. Or just a subtle light over the door; that's what games usually do!

---

## Names from high up, 2027-01-01

Asked whether, from over the whole island, every zone should show its name on a small plate or only the one under the mouse:

> for names, they should be toggleable
