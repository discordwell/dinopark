# Owner's notes

These are the owner's own words from 2026-12-16, kept verbatim. They are the
source of truth for what the game is. Do not edit them. Where a design document
departs from them, it says so and says why.

---

**Dinopark game**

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

---

## Build instructions from the same day

- Split the work into parallel streams as much as possible.
- Follow the Hyperdraft harness flow: design the mechanics first, then build.
- Hand the 3D asset creation to GPT Astra. It is better at high-quality 3D in a JS game.
- The repository is open source under the MIT license, named `dinopark`.
- Keep the project at the repository root. Do not nest a second project folder inside it.
- The work runs mostly on remote machines (Boat, with a subrouter for model access). A coordinator agent runs on the remote machine and coordinates the other agents there. The owner talks to it through his local agent.
