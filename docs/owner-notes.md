# Owner's notes

These are the owner's own words, kept verbatim. They are the source of truth
for what the game is. Do not edit them. Where a design document departs from
them, it says so and says why.

This file holds two things: the owner's design document as he last sent it, and
his playtest feedback, newest first. Where a later passage disagrees with an
earlier one, the later one wins. The first version of the design document, from
2026-12-16, is in this file's git history.

A `[...]` marks a passage the owner set aside on 2026-12-17. He will introduce
it when it is needed. Do not design for it or guess at it.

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
