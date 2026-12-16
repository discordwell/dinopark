# Owner ledger

Every sentence of [`../owner-notes.md`](../owner-notes.md) that asks for
something, as a numbered row. Judges, the referee and later reviews check a
design or a build against these rows one by one. Each row gets one of four
verdicts: **answered** (where), **partly** (what is missing), **contradicted**
(how), or **read another way** (which way, and why that reading is
defensible).

The quotes are verbatim. The "Holds it" column names the rule, test or check
that keeps the row true. It is filled in as the design and the build land.

## The game

| Row | The owner's words | Holds it |
|---|---|---|
| O1 | "you have to build a dinosaur park, then you have to escape from rampaging dinos. in first person" | |
| O2 | "Tradeoffs preventing players who know the twist from immediately optimizing the heck out of it." | |
| O3 | "Probably like an IPO mechanic where you’re incentivized to build the most dangerous park you can survive." | |
| O4 | "safety as a mechanic exists in park builder, if you’re way too fast and loose the dinos will breach but it’s contained and expensive" | |
| O5 | "you control the security team from your forward command console" | |
| O6 | "with the big breach your console is no longer a safe haven" | |
| O7 | "the game pushes you to take more personal risk; some risks you can only see when your character gets into the pens himself" | |
| O8 | "The game says it’s risky but it isn’t; your phase 2 becomes harder based on your level of risk tolerance." | |
| O9 | "if you’re a big coward and build in a bolt hole this is great until you have a good enough park that it goes public and now the dinosaurs are eating guests" | |
| O10 | "Life system w/ private security. You have a detail and they go first." | |
| O11 | "half 2 starts with an escape sequence; you’re not escaping the island you are in your command bunker and your biggest, angriest dinosaur has just clawed its way in you have to get to like some kind of strongpoint" | |
| O12 | "Here you’re controlling your character; your detail will jump in and take what would be a lethal hit." | |
| O13 | "something like alien, except instead of getting hit and reloading your squad simply appear and takes out the threat, usually at the cost of their own life" | |
| O14 | "If you’ve done cowboy moves the squad will be spread out and you have to find your extra lives." | |
| O15 | "There’s an initial cull but, like, once you get your squad they are your lives they don’t die offscreen." | |
| O16 | "then you get to decide contain vs escape; only if you did well at the first part" | |
| O17 | "how do you turn somebody’s park into a level. Like they should experience as much of the park as possible; they took the time to build it after all." | |
| O18 | "how do I present design choices that are creative and fun?" | |
| O19 | "Each exhibit is an “experience”" | |
| O20 | "security stations cover some area but are expensive so they try and optimize for the most efficient covering and then regret it when that’s their ammo refills" | |
| O21 | "Regulations require a security station located within 500m of all public areas." (the owner typed "Re gulatuons") | |
| O22 | "keep it playable on both a single unspoiled playthrough and for prepared players" | |
| O23 | "funding rounds. Like your seed is just a visitor center/dino research; series A is a single “dinosaur viewing experience” aka level" | |
| O24 | "If your build is great you get more so it’s a virtuous cycle but if it sucks too much you can try again." | |
| O25 | "How does a DVE work? Kinda like a build-your-own coaster in Rollercoaster Tycoon." | |
| O26 | "It has to be a mechanic that’s good enough players will think it’s the game; definitely some proximity bonus / location optimization." | |
| O27 | "some game safety rating where ppl want to feel some-but-not-too-much danger" | |
| O28 | "At the end it’s going to be more prebuilt, maybe copy paste your own, or like “here’s the diplodocus pen and a jeep have fun.”" (later rounds: out of scope for version 1, the data model must not rule it out) | |
| O29 | "I kinda want it to be like a couple hours. Maybe we just build for a single DVE -> breach." | |
| O30 | "Trimming complexity is going to be key; this feels almost too ambitious." | |
| O31 | "Horror/shooter it could be a mix of like fodder velociraptors that jump at you and big dinos that you really ought to avoid." | |
| O32 | "it generates some breakages throughout the park that have to be fixed before the door will open. Then you plot your own route so you can make a linear or sprawling park." | |
| O33 | "Or maybe you have to get into a cage to access the keeper tunnels for an area. So roomers are scary but you have to go right to their house because nobody’s home." | |
| O34 | "Mild breaches it acclimates you to play a little RTS where you can pick between stun gun vs lethals." | |
| O35 | "I don’t feel great about, like, basically fake mechanics, but everyone has watched Jurassic Park and knows that dinosaurs escaping containment is what they do. So we have to feed them something and then subvert their expectations with the cut to FPS." | |

## The build

| Row | The owner's words | Holds it |
|---|---|---|
| B1 | "Split the work into parallel streams as much as possible." | Lanes in separate worktrees; see `STATUS.md`. |
| B2 | "Follow the Hyperdraft harness flow: design the mechanics first, then build." | Stages 1 and 2 land `docs/design/01-mechanics.md` before any game code. |
| B3 | "Hand the 3D asset creation to GPT Astra. It is better at high-quality 3D in a JS game." | The asset stream runs on Codex with `gpt-6.2-astra`. |
| B4 | "The repository is open source under the MIT license, named `dinopark`." | `LICENSE`. |
| B5 | "Keep the project at the repository root. Do not nest a second project folder inside it." | `package.json` at the root. |
| B6 | "A coordinator agent runs on the remote machine and coordinates the other agents there. The owner talks to it through his local agent." | `STATUS.md` is the page the owner reads. |

## Notes on wording

- O32 and O33 are offered by the owner as alternatives ("Hmm maybe", "Or
  maybe"). A design may take one, the other, or both, and says which.
- O3, O27 and O34 begin with "probably", "some" or "maybe". They are the
  owner's leaning, and a design that departs from one says so and says why.
- O18 is a question. A design answers it by what its builder lets a player
  express.
