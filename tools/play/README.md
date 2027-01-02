# Playing the game natively

These tools play the game's rules with no browser and no picture: you read text and send named actions over HTTP.
They test balance (rounds, minutes, money, men lost) and say nothing about whether a picture reads. For that, play
the page through `tools/proof/hand.ts`.

**What they cannot tell you.** An account drawn from these tools claims none of this:

- **Nothing is heard.** A sound's side (left, right, ahead, behind) and near or far are named in words; its loudness,
  its voice and whether it stands out of the mix are not. "I heard it coming" from a transcript says only that the
  rules made a sound there.
- **Nothing is seen.** What the look names in view follows the rules' line of sight and the tool's own table of how
  far each thing shows at night (`SIGHT` in `perceive.ts`), not a picture. Whether a shape reads in the dark, a colour,
  a lamp's glare: none of it is here.
- **No aiming.** `turn&deg=` faces a bearing to the degree in one tick and `fire` shoots along it. Hits and rounds
  say what the rules give a perfect aim, not how hard aiming is with a hand.
- **No clock pressure.** The clock stops between acts. Nothing about timing, reaction or a bite you could not see
  coming comes from these tools; the reaction is a number the tool sets.
- The batch's scripted players (`--policy=firstTimer` and the rest) read the whole state, not the look: no row of
  theirs is what a person would do.

Both ways of playing are kept (the owner, 2026-12-20): through the screen and its controls, which tests those, and
straight on the rules, which tests the balance.

## The zoo that runs

`node tools/play/running.ts` plays whole zoos with the scripted builders and prints when each ask is met, what comes in and how
long nothing is worth doing. `node tools/play/escapes.ts` plays them at a person's pace and hurried, and prints which small
escapes come before the move, how far apart, and whether THREAT had named the animal that got out.
`node tools/play/unrest.ts` prints when each small break comes, of what kind, how many months lie between two, and how long THREAT had named
that animal before it went, for one who buys no fence, one for whom THREAT says goes any day now, or one for every pen; `node
tools/play/lanes.ts` how many views the lanes that lay themselves spoil, and what they cut of the garden; `node tools/play/evenings.ts` what a night by lamplight brings; `node tools/play/goodbyes.ts` what the town's last day costs and brings, and what is left for the island; `node tools/areas/offers.ts` what the island brings a player on
each of its first days, and `node tools/areas/firstDays.ts` its first ten days of money.
`node tools/play/scenery.ts` plays each zoo with no scenery, with hedges and a garden where they do something, and with the
same things strewn about, and prints what that brings in guests and money.
`node tools/play/pace.ts` plays whole zoos by one who opens each letter as it comes and one who lets it lie, and prints when the
closing notice comes, when he leaves, what the garden has by which day and what is in the purse each noon.
`node tools/play/lines.ts` sets a good player's gondola, a careless one's, a garden and hedges against the best animal the same
money buys, in every scripted zoo at every noon; `--whole` plays the zoos to the boat with neither, each and both, `--alone`
spends everything on one of them. `node tools/play/coasters.ts` sets a good player's coaster and a careless one's against as much
money in animals on the first day one can be laid, and `--whole` plays the zoos to the boat with none, each. `node
tools/play/frameCost.ts '<query>'` prints what a frame of that zoo costs, with its coasters and with them sold. `node tools/play/runningEye.ts <dir> '<query>' step:8 near:0 shot:riders` looks at that zoo without a
window: it steps, clicks, drags and shoots in the order given (`near:` brings the view to a cabin with people in it).

`node tools/play/refused.ts zoo wise` tries every press the cards can send on scripted zoos (`isle sensible`: islands) and prints what each refusal says; `node tools/play/presses.ts OUT '<query>'`
opens the cards on the page with an empty purse and prints what each grey button says. `node tools/play/orders.ts zoo wise` draws rides as the hand does and counts those whose own check says yes and which the rules refuse: it should
be none. `node tools/play/noRoom.ts wise` prints what had no ground on our land and since when. `node tools/play/steady.ts OUT '<query>'` rests a pointer on the cards' buttons and prints how far they move from under it, and how far
the map slides as each card opens.

`node tools/play/wise/zoo.ts all` plays whole zoos by one who knows every rule and wants one thing only (one kind of animal, only rides, nothing beyond
the ask, letters left lying, no lobbyists, each fence): a line of JSON a game, to be set seed by seed against `wise`. `node tools/play/wise/choices.ts` takes one zoo
at the hour a card or a button comes and goes on with it both ways, nothing else touched: what each side of the decision gives, without the noise of two games.
`node tools/play/wise/asks.ts isle sensible,rich,firstTimer` prints what each letter asks beside what is here as it is opened, when it is met and how many never are, and what those who want something else pay and cost; `zoo wise` does it for the zoo's.
`node tools/play/wise/further.ts play` plays each zoo with the money of an ask that was met before its day taken, and with its party asked to come and look (R406), and `table` says how often that was right, for whom and for which wish.
`node tools/play/wise/isle.ts all` does the same for whole islands, beside `sensible` (`--still`: his choices cost him no time; one standard error of 24 islands is a twentieth of the takings, so take 48).
`node tools/play/wise/worth.ts saver,calm --still` plays islands and writes down what lies in the purse by the day, how often it is more than he knows what to do with, from when on the town could be bought, and what each kind of letter paid;
`worth.ts table BEFORE AFTER` sets two such files side by side (R419).
`node tools/areas/wants.ts zoo careful 1` (`isle squares 1`, `kept DIR`) counts at the end of each month every single thing he could do with his money: what it brings, whether it is worth doing, whether it is new to him, and where the page
tells him of it; `people` plays zoo and island by players with an eye like a person's, and `met` says which of the game's things they have met. Its head lists the steps for many games and for the same months by other rules.
Each of them plays with other numbers for one run by `--set=WEIGHT.hard.months=6,LAB.nudgeM=1` (`tools/areas/numbers.ts`). `board.ts` finds an island with an order board to look at.

## The night

```sh
node tools/play/night.ts compact [seed] [port] [--reaction-ms=250] [--out=dir]   # or sprawling, exposed
```

It starts at the door, as the test door's `attack=door` does (`--fight=wound` and `--way=map` add its switches).
The clock moves only when you act.

**The goal.** Each job marked on the shelter's door (a relay restored by holding E at its lever, say) fills
a socket. When the sockets are full the door opens: walk in. Under
`--way=map` the shelter never opens; the way out is the town's gate.

`--night=one` with `--way=map` is the night with no screen (R237, R238): the verbs `aim` and `hip` raise and lower the gun, `open` and `shut`
hold and let go the cylinder, `swap` changes guns, and use works only what the hand has gone out to. `batch.ts` takes it too.

- `op=look`: what you perceive now.
- `op=act&do=<verbs>&ms=<n>` (or `ticks=`, 30 a second): steps exactly that long (default 1 s), then looks.
- `op=map`: the held map as a grid with its key. Raise it first (`do=raise`).
- `op=state`: the whole truth as JSON, for an analyst, never a player.
- `op=end`: the summary; `op=close` also stops the server.

A look gives the clock, the keys you hold and how far you moved; your hands, hurt, detail and the shelter's
sockets; the screen's words and red marks; what is in view; and what you heard, with its side and near or far.
Each thing in view has a clock hour (12 ahead, 3 right), degrees left or right of the sight, and metres. An animal lit or close is named; farther off in the dark it is a dark shape, or only its eyes.
Sight follows the rules' line of sight and each thing's height: a fence or a rail hides nothing, a wall or a trunk
hides what stands lower than it at that distance. A building in view says which side its door is on and whether it
faces you. Nothing behind you or behind a wall is named.

"In your way within 10 m" lists what stops a walk ahead in the frame (the rules' colliders, the nearest piece of
each): its name, whether you see past it (a fence, glass, water's edge), its bearing and how wide it spans, as
`water (it stops you: nobody wades in), 12 o'clock, 1 deg left, 7 m, from 41 deg left to 39 deg right`. The map's
`~` is water, and all of it stops you.

The red marks are the page's own: a glow on an edge is an animal coming for you from outside the frame; a claw on
the border is a blow on its way from there, with one to three slashes as it nears. The look and the map read the
core's view and the page's readings of it (`src/core/view/screenMarks.ts`), never the rules' state.

Verbs, joined with commas to do them at once (`do=stop,fire`):

- `walk`, `run`, `sneak` with `dir=` a clock hour or `forward`, `back`, `left`, `right`, held until another verb
  changes it. A run lasts 6 s, then goes at a walk; each second not running gives one back.
- `turn&deg=` turns right (left when negative) from where you face, all in one tick. Aim by the look's degrees.
  `tilt&up=` looks up.
- `stop` lets go of every key but the map; `use` holds E, standing; `fire`; `raise`, `lower` (the map); `wait`.

An act takes effect a reaction after the look it answers; until then what you held stays held. The reaction is
250 ms rounded to whole ticks, so 8 ticks (267 ms). It is the tool's choice (`REACTION_MS` in `nightPlay.ts`);
`--reaction-ms` changes it.

Each session writes `transcript.jsonl`, a line for each look and act, and at the end `summary.json` and
`summary.txt`: the ending and minutes; rounds, hits and dry clicks; each blow that landed (you hurt, you died, or a
man took it) with what was seen and heard in the two seconds before; each man lost and whether he was in view; the
longest stretch with no animal within 40 m; minutes with the map up; minutes with no round in either gun; jobs done; and under
`--way=map` the minute the first objective turned (the airfield's wrecks found or the town's gate found shut) and the minute
of the lockdown's moment (`lie` in the JSON). The same acts on the same park and seed give the same summary.

## Many nights at once

```sh
node tools/play/batch.ts --policy=firstTimer --places=compact,exposed --seeds=1-10 [--jobs=4] [--out=dir] [--json]
```

One policy across places and seeds, a night to a process, four at once by default, then a table: a row a night
(ending, minutes, rounds fired, hits, men lost, blows landed, deaths, minutes with no round in either gun and the
longest such stretch, jobs done) and each place's totals. `--way=map` plays the map's night; `--racks=empty` empties
every rack from the door, so the player runs dry on the rounds it starts with and walks on unarmed. `--policy` is a
scripted night player (`skilled`, `firstTimer`, `screen`, `frightened`, `backTurner`, `slow`, `finisher`,
`holder`), which keeps its own reaction; `stand`, which waits; or a module path whose default export takes each
look (`LookData` and its `text`) and returns an act's words (`do=walk&dir=12&ms=2000`) or null to end: that one
sees only what you would. A night still on at `--minutes` (45) is stopped and its row says so. `--out` keeps
each night's transcript under `<dir>/<place>-<seed>`.

## A lost player, and what a night sounds like

```sh
node tools/play/quiet.ts --policy=lost --places=compact,sprawling,exposed --seeds=1-10 [--minutes=25] [--quiet=0] [--json]
node tools/play/quiet.ts --policy=replay:<shots/played.json> --places=compact --seeds=- --minutes=40
```

The scripted first-timer walks the short way and is out in about 14 minutes, so its nights do not show a quiet that a
lost person meets. `lost` (`lost.ts`) is that same player, but after half its readings of the map it takes the way it
faces wrong, as three agent playtesters did (`notes/play/night-step-41` to `-43`). `replay:` walks the path of a step-mode
night's own record (`op=played`), at the person's pace, fighting as the first-timer does.

Each night is heard through the game's sound engine with no sound made. A row gives the longest stretch with no animal
heard; by five minutes, the share of seconds with an animal heard, with a hunting one heard, and with one within 40 m;
each blow with the rounds in hand, whether its striker growled first and whether it was of a pair the quiet sent (R215);
men lost, deaths, jobs. Seconds inside a station are left out of a silent stretch. `--quiet=0` plays with R215 off.

What it cannot tell you: a sound counted as heard is over the tool's own line of loudness, not proved to stand out of the
rain. And the scripted players leave when an animal searches near them (R87), which a person does not know to do, so the
`lost` and first-timer rows show fewer blows from a searching pair than a person takes; the replays do not leave.

## The night's big one

```sh
node tools/play/bigOne.ts --policy=firstTimer --places=compact,sprawling,exposed,built --seeds=1-10 [--json]
```

What a player gets of the opening's animal through the map's night (R219 to R221), in three parts of it: before the second
sensor, from it to the last, and after the last. A part's line says on how many nights it was heard (and its feet or voice
near, not its far call alone), stood in view, charged and struck, and how its charges ended. The policies are `quiet.ts`'s.
`node tools/big-one-parks.ts` says which large animals the scripted builders' parks have at the cut.

The scripted players do not hear: they walk on into it, then shoot, run for a station or are bitten. A person who hears it
has more ways out than they use, so their bites read high.

## The one night's hunters

```sh
node tools/play/one-night.ts --policy=sneak --places=compact,sprawling,exposed,built --seeds=1-5 [--jobs=6] [--json]
node tools/play/one-night.ts --one --trace --policy=sneak --places=compact --seeds=2
```

Plays whole nights of `&way=map&night=one` and counts the meetings with the pairs of hunters and how each ended: unnoticed,
looked (it noticed something and let it go), lost (it searched or came, and lost the player), fought, hurt. `sneak` is
`src/core/scripted/sneakBot.ts`, which watches, waits and crosses; `firstTimer` walks upright and strays as one with a paper
map does; `runner` is the first-timer who runs; `stand` (stand.ts) now and again puts a wall at his back, fires into the air and shoots
what comes, his coat full of rounds. The table's last column counts what fell from one place he stood at (within 6 m, no more than 60 s
between two): how many places with one, two, three, four and more, and how many of the third and later fell by the way of an earlier. `--trace` prints each change of what a pair within 60 m knows, with how far
off it was and which way it faced. No row says what a person would do.

`--night=one` works on `night.ts`, `batch.ts` and `quiet.ts` too. To see such a night, `tools/look/night-places.ts --played
sneak --every 20` photographs what the scripted player has before it every so many seconds.

## Seven ways through the night across the island

```sh
ISLES=/tmp/isles node tools/play/ways.ts turns 3 16 120 --trace --states=dist/look-states
```

One night by one way of getting through it, `sneak`, `driver`, `clever`, `run`, `shoot`, `stand` or `turns` (hides till he has the carbine, then shoots whatever hunter he sees), as a line of JSON: minutes, bites, men
lost, how often he began again, rounds found and fired, minutes hurt, and for the hunters how often a pair that knew his gun went about him, was on him from where it lay, or came as ever, and how each hunt ended. `--trace`
says each bite and by whom. Where the feet stand for a minute it says what is round him, and `--states` keeps the state for the page (`?state=look-states/ways-WAY-SEED-n.json`). The islands are played once and kept in `ISLES`.
A bite's line says where he was with the jeep, what the pair knew, how long he had bled and could have dressed it, and what dressings were left on that leg. `--roads=DIR` keeps the night as it stands at the end of
each area, and `--from=DIR/WAY-SEED-LEG.v8` plays only the road that comes after it: ninety roads in some eight minutes on eight cores, where the nights they are of take half an hour.

A row that ends `stuck` is a question. `noWayOut.ts --walked=ROWS` (below) says whether the ground holds him. Where it does not, on the last road, he may only be at his dance with the large one: `sneak` runs back some fifty metres each time she
comes at him, she loses him and goes back to stand before the town's gate, and so on till his half hour is up (night 107:18 of `hasty` with 1.3 times the money, 2026-12-30). That one is his own: from four moments of it who walked on, ran, went
low, ran only as she came or shot at her was at the gate in 21 to 86 seconds, all twenty times. The other four asked that day (204, 217, 221, 228) were the night's fault.

```sh
node tools/play/nights.ts play before.txt --islands=1-96 --keepers=tunnel --jobs=8      # `sneak` on each, a row a night; any other flag goes to ways.ts (--arch=open)
node tools/play/nights.ts compare before.txt after.txt                                   # night by night: out, hurts, minutes, and where and by whom the hurts fell
node tools/play/nights.ts play shoots.txt --islands=1-12 --keepers=tunnel --way=shoot     # another of the seven ways; `unloaded`: minutes with no live round in either gun, `leftLying`: loose rounds he went by
node tools/play/nights.ts play both.txt --islands=1263-1274 --builders=sensible,rich --way=sneak,clever,shoot,turns   # each island as both builders have it, by four players
node tools/play/nights.ts zones before.txt after.txt                                     # by the zones in the order he comes to them: shots, bites, men, deaths, minutes, rounds left, and in how many nothing came near him
node tools/play/tunnelNight.ts out.json --seed=4 [--from=mouth --mouth=0]                    # a night with many tunnels to play by hand, from its beginning or from an arch
```

What a change does to the hurts and the minutes: the same islands before it and after it. The same number is always the same island, so rows of two checkouts can be compared. Eight nights take four minutes on eight cores, 96 some 45. The error
of 96 is 0.2 to 0.25 hurts of some 3 a night: a tenth more shows only just.

## What is written for the night and never comes

```sh
ISLES=/tmp/isles node tools/play/neverComes.ts --islands=1263-1265                     # three nights from the control room to the morning, three lists; some minutes
ISLES=/tmp/isles node tools/play/neverComes.ts --islands=1263-1274 --keep=rows.txt      # twelve, and kept; `--read=rows.txt --all` says them again, with how often each thing came
node tools/play/writtenFor.ts event                                                     # one of the lists, name by name
```

His men were in no night for six days, and no test said so: the tests put them in by hand. This plays whole nights by the real rules and counts everything they can tell, sound, say, do and show as it comes. The lists are read out of the
contracts and the data (`writtenFor.ts`), so nobody has to put a new thing on them. What never came stands under its reason (`neverWhy.ts`): it waits for something rare, it is another night's, or nobody has said why. The last is the one to
look at. It goes with a release as advice: three islands say what has gone altogether, twelve what is seldom. What a laid night must have on each leg is asked by a test as well (`src/core/journey/laidInANight.test.ts`).

## The night by somebody who has never seen it

```sh
pnpm vite build
node tools/play/newcomer.ts open DIR 4891 'areas=1&seed=10&days=18&player=sensible&tunnels=1&cut=landing&journey=1'
node tools/play/newcomer.ts play DIR 4891 --pictures=70 --minutes=90
```

A whole night across an island on the built page, from the control room on, whose clock stands between two moves. The player is a fresh helper with two tools and nothing else: one moves his hands and gives back a picture and,
in words, what he heard; the other is his notebook. After so many pictures the next one goes on from his notes. Where he truly was, every sound by its name and the state at every picture lie beside it, for whoever looks for the places
where he was lost: `read DIR 130 154` sets the two side by side, and `at DIR N OUT.json` makes a `?state=` of picture N. It says nothing of how hard it is to be quick or to aim: he has all the time he wants. Nor of how long one reads the map: a look costs him a second of the night, so the ring round where he may be never closes, and he searches by a place 20 m off and more; `--reads=8` lets each look cost so many seconds. Four nights at once run on eight cores without a graphics card.
A night can begin in its middle: `ISLES=/tmp/isles node tools/play/laterNight.ts GAME.json 1268:18:sensible --done=3` has the scripted one who sneaks play it by the real rules to the gate of his fourth zone (`--done=last`: of the last; `--done=0`: its first moment) and keeps it
with the wounds, rounds and dressings he then has, and `newcomer.ts open DIR 4891 --game=GAME.json --notes=NOTES.md` goes on with it as the page does with a kept game; NOTES is what the first player is told, as if a helper before him had written it. Such a night has all that follows: the later zones, the town, the
card, its button and the next morning (`?state=` and `at` have no later legs), and whoever gets out looks on for ten pictures, the mouse an arrow on the screen: the one who got out stops at the card, for he was asked to get out and no more, and the next goes on and is told so.
`node tools/play/nightSays.ts take SCENES.ts OUT PORT [name ...]` takes pictures of kept nights changed a little, each driven to the moment something is said (the map held up, a board, the red at his edges): two builds by the same eye with `EYE_DIST`.
`nightSays.ts sheet` puts chosen ones on a sheet. `node tools/play/asks.ts OUT.json 'What ...?' a.jpg b.jpg --each=2` puts pictures before fresh readers who are given nothing but the picture and the question, and keeps what they say word for word:
whether a sign is read as what it is meant for is asked there and not guessed.

`node tools/play/newcomerSpent.ts DIR ...` says what a night went on, a line a zone: seconds to the way down, in the room, out to the gate, deaths and what he had in his guns and his coat at each; `--doors DIR 2:` takes one zone and says of every way down to its
room when it was before his eyes before he took one, and from how near; `--account DIR OUT.md` writes down all he said, word for word.

## The doors to the keepers' rooms

```sh
ISLES=/tmp/isles node tools/play/tunnelDoors.ts --islands=1-6 --builders=sensible,rich --rows   # every hall's door in a tunnel: a wall drawn through it or not, whether his hand goes to it, from how far it is seen
ISLES=/tmp/isles node tools/play/waysDownShots.ts OUT --of=round,bars,tunnel --metres=10,30     # pictures of each kind of door that leads there from so many metres, and its sign from four (pnpm vite build first)
ISLES=/tmp/isles tools/play/waysDownSheet.sh ../before before-after.jpg                         # the same places in two checkouts on one sheet
ISLES=/tmp/isles node tools/play/zoneNight.ts OUT.json --isle=sensible:10 --zone=stables        # a night from that zone's gate on, for newcomer.ts: open DIR PORT 'state=look-states/OUT.json', play ... --until=wires --minutes=8
```

Twelve islands take two and a half minutes on seven cores once they are played; playing those of `rich` takes some minutes more, once.

## The park by somebody who has never seen it

```sh
pnpm vite build
node tools/play/newcomerDay.ts open DIR 4901 'seed=11'
node tools/play/newcomerDay.ts play DIR 4901 --pictures=70 --minutes=150
node tools/play/newcomerDay.ts spent DIR
```

The same by day: a new game from its first page on, with the mouse, the keyboard and a notebook, till a year of its calendar is over, three escapes are dealt with, or 150 minutes have gone by (a year took six to eight helpers of 70 pictures and two and a quarter hours,
four games at once on eight cores). `read DIR 40 60` sets his words beside his presses, his money and what the game's own log has of it. Each picture has its game beside it as the page itself keeps it: `from DIR 53 4821` opens it on a page of its own, where a complaint can be
looked up. `spent DIR` says month by month what his time went on and where he decided nothing; `quarters DIR OUT.jpg` has his whole park at the end of each quarter; `account DIR OUT.md` writes down all he
wrote, word for word; `sheet OUT.jpg 'DIR/53=words'` lays chosen pictures side by side. Beside four players keep at most one
page of your own open: each takes a processor and a half. What both tools share is newcomerHelper.ts.

Somebody goes on with a kept park, through the zoo's closing year and onto the island:

```sh
node tools/play/newcomerDay.ts open DIR 4903 '' --game=OTHER/games/0409.json.gz      # said-6.md in DIR is what he is given to read: the notes up to that picture, and not later ones
node tools/play/newcomerDay.ts play DIR 4903 --helper=7 --isle=6                       # till six months of the island are over
```

`--isle=6` ends it there and by nothing else but the minutes. An island's picture takes half a minute and more of a busy machine, against ten to twenty seconds in the zoo: the closing year and half a year of the island took one player 412 pictures and another 767 (2027-01-01).
A helper whose words the model's own safety check refuses begins a new session with the same words and his notes, three times at most; then the words want changing, `--told=FILE`.
Opening a kept game again is not the played page: what the page remembers is gone, and a zoo can have a way it had not.

To the control screen, which a stranger of the day's own meets late or never:

```sh
node tools/play/controlGames.ts zoo 4 follower A.json.gz                               # 45 s before the zoo's first escape; isle and great: see its head
node tools/play/newcomerDay.ts open DIR 4901 '' --game=A.json.gz
node tools/play/newcomerDay.ts play DIR 4901 --escapes=3 --out=3 --told=told.md         # till three escapes are over; while one is out no move is longer than three seconds
node tools/play/newcomerDay.ts escapes DIR                                             # each of them: who, where, every order with its second, what it came to
```

Whoever reads the Threat window fences every hunter and closes for every storm, and then has nothing to do there (2027-01-02): `controlGames.ts case ... --out` begins as the siren goes, among guests. `--skips=12` runs the clock on to the next warning after so many free moves, `--bare` spares an island the pictures from on the way. `node tools/play/readers.ts OUT.md PICTURES...` asks somebody fresh of each picture what it is, what is urgent and where he would click.

What a choice there is worth is asked of the rules and not of players: `node tools/play/worth.ts parks|make|play|hands|late|decides|storm|looks|table DIR` plays sixty escapes by the same few hands, by the best orders a search finds and by the best without one kind of order; `storm` has each of them in a storm, the zone closed for it and open. Under other numbers than the game's: `--set=CLEAR.every=20`.

Ten faults that strangers found there are looked up with the same moves on any build, from the games kept just before them: `node tools/play/controlFaults.ts GAMES OUT --dist=dist`; two such folders on one sheet: `controlFaults.ts sheet OUT.jpg BEFORE AFTER`.

Every complaint is asked of the running game and of the code before it is called a fault, and then given to somebody who did not find it, to be refuted: of 26 looked up on 2027-01-01 seven were a page misread, or the tool's own.

## A whole night on the built page

```sh
pnpm vite build
node tools/play/pageNight.ts --short                                          # before each version goes out: under three minutes
node tools/play/pageNight.ts 1225:18:sensible:cut 1226:14:squares:break 5:9:careful:zoo --jobs=3 --out=DIR
node tools/play/pageNight.ts --islands=1225-1240 --days=14,18,24 --players=sensible,squares --jobs=3 --out=DIR
node tools/play/pageNight.ts again DIR/NIGHT/fault-1.json --shot=x.jpg         # a fault's kept night opened on the page, and his inputs done again
```

A night played by keys and mouse on the page a player gets, by a scripted player who knows the way (`waysPlayer.ts`; his hands and eyes are `pageNightHands.ts`): every zone and road, each keepers' hall with a look at its terminal, the map up
and down, a death, ten minutes in another tab, the page left by a reload in a zone and on a road, the town, the card, and the next morning. It fails on what stops the page or spoils it: an error of the page or of a worker, a line in the console, a
picture that is black or frozen, a step of more than a second, a zone that never comes, memory that grows. A night takes eight to fifteen minutes and some 2.5 GB. A fault is one line with its second, its zone, his last
twenty inputs and a game file from just before it, which "Load from file" on the page of saved games opens as well. `--gone` takes the scripts from the server as the night begins, as a new version does that goes out meanwhile.
`again FILE --zone` plays from where the zone began: a fault that hangs on something the page remembers, as the terminal he had looked at, does not come from the last seconds alone.

`he finds no way on` is a question and no fault of the page: the scripted player stood for seven minutes, and `stands.json` is the night he stood in.

It sees no more than that. Whether a picture is good, a sound right or a fight fair it does not say, and it has a software card: what a real one does is not here.

```sh
node tools/play/leftSame.ts 1226-1229 --every=20                              # a night left and opened again beside the same one that was not: the same to the bit, on every leg
```

## The held map's circle and fan

```sh
node tools/play/bearings.ts --places=compact,sprawling,exposed --seeds=1-4 [--policy=firstTimer]
```

A scripted player's map's nights, read at every raise of the map from the frame's own map (`hud.map`): how far the
circle's middle and the fan's middle line moved against the truth since the last frame of the raise before (by the metres
walked between), and, from each raise, a fork that holds the map up standing for 30 s: how far the circle's middle is from
the true place after 3, 10 and 30 s, and the radius then. Medians, 90th percentiles and the largest.

## The island's day

```sh
node tools/play/island.ts 1 47892 --zoo=follower
```

The day starts at the landing, with a scripted player's zoo. `op=look` says what the island screen shows now, in
its words, in 25 lines or fewer: the month and cash, the top bar, what the month's end left, a line for each zone
of ours (its sign, what is built, its pens, and why a building there earned nothing when the rules know why), the
wild land next to ours, the crates, the animal bar and the build bar. `op=look&zone=<n>` selects a zone of ours
(its switch with each setting's hover, its keep, its build bar) or hovers wild land (its price and what it adds).
`op=act` sends one of the core's island commands (`IslandAct`): the look names the query each button sends, as
`do=set&zone=24&to=Tours`, with the screen's names for its words, and `op=help` lists them all. `do=month` ends
the month.

## Before a larger release

```
node tools/play/noWayOut.ts --islands=1010-1034 --jobs=6 [--states=dir]
node tools/play/noWayOut.ts --islands=2001-2030 --jobs=6 --rest --players=sensible,zookeeper,hasty
ISLES=/tmp/isles node tools/play/noWayOut.ts --walked=rows.txt --jobs=6     # scripted nights (ways.ts' rows), each by its own order of zones
```

asks of many islands, without playing a night, whether there is a place it cannot be ended from: whatever he is sent to is come to on foot, his own body goes through every gate, down and up every
hatch and away from there, and away from wherever he begins again or a jeep leaves him; a line a leg, `BAD` with the place and what stands there. `--rest` asks the areas a scripted night seldom has.
Take islands nobody has asked yet. `finish.ts` asks the ground alone, of a whole zoo's nights too.

```sh
node tools/play/openShut.ts [--islands=sensible:6,rich:1241-1252] [--jobs=6] [--json=FILE]     # with each release, as advice
node tools/play/openShut.ts --night=FILE.json.gz [--r=14] [--lay]                               # a kept night, round where he stands
node tools/play/openShut.ts compare BEFORE.json AFTER.json
node tools/play/openShut.ts draw OUT FILE.json --what='hand' --n=8                              # its longest finds as he sees them
```

looks for where the picture and the ground say two things: he is stood at every place he gets to, above and below, and what is drawn before him is held against what his body, his hand and a round may do there. *Seen open, and he is stopped*; *seen
solid, and he goes through*. What the game means to be so stands in `MEANT` (openShutOf.ts), by kind and with its reason. Since 2027-01-02 it also names a doorway some
hands' breadths too narrow (`narrow`), planks nobody gets on to and a floor drawn over his feet (`floor`), a low opening that holds one who stoops, and a blind place
behind a thing he walks through (`behind`).

## Is what is read so

```
node tools/play/saysTrue.ts [--islands=sensible:6,rich:1241-1252] [--jobs=5] [--json=FILE] [--rows]     # with each release, as advice
node tools/play/saysTrue.ts --night=FILE.json.gz [--lay]                                                # a kept night
node tools/play/saysTrue.ts compare BEFORE.json AFTER.json
```

Every zone and road of an island is laid, and every board, letter over a gate, mark and arrow on the sheets, and tag on a hall's board is asked: does it name what is there, does it point to
it within 20 degrees, is it seen from where it is to be read, and does the way it shows lead there on foot. What it knows of each it takes from what is shown (the letters from the page's own
picture of them) and from where he can walk, never from how it was laid. Three islands take about two minutes with five jobs.

`ISLES=/tmp/isles node tools/play/laysAll.ts --islands=1-60 --keepers=back` asks less and of more islands: whether every zone and road of a night can be laid at all, and names what throws by its place in the code. With `--cut` it
only cuts the zones, some seconds an island. On the page such a leg does not end the night (`src/core/journey/layAnyway.ts`); the console says what was wrong.

`node tools/play/silent.ts <seed> [days] [minutes]` plays the one who hides across an island and lists every stretch of over a minute in which he hears no animal, sees none, comes to nothing and
finds nothing.
