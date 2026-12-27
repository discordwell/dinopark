# 11. Something to build: rides, scenery, breeding and genes

Written 2026-12-23 by the session the owner talks to, from his words of that day in
[`../owner-notes.md`](../owner-notes.md) ("Something to build while you wait, breeding, genetic engineering"). Read those
first. Lines marked **his** are not a builder's to change; everything else is this session's, reversible, and every number
is a *guess* until a tool or a player has tried it. Rulings R286 to R295, and R324 to R326 for the coaster.

## 1. What it is for

**His:** "basically the 'build' game needs to have a lot of depth to it; people have to play through it to get to the horror
and I would like them to really want to continue!"

**His:** "Having nothing to do for a bit is fine; players will want to take some time to plan. I would like options to
customize and build; like how rollercoaster tycoon yeah you were waiting a lot but you could just build a rollercoaster while
you waited?"

So a quiet minute is not a fault, and it is not filled with offers, letters or a nagging assistant (R286). In any quiet
minute the player has three things within reach, and picks one or none:

| | In the zoo | On the island as well |
|---|---|---|
| **Something to lay**, piece by piece, never quite finished | the gondola | a second and third line, other rides from the same kit |
| **Something to make his own** | hedges, gardens, statues of his animals, the pens' own look | a breed of his own |
| **Something coming that he chose** | a test ride, a line's first day | eggs under the lamp, the laboratory's work |

**What he builds for pleasure is what he crosses in the dark** (R287). Every new thing has a use by day that belongs to the
day, and a use at night that is found and never announced. No line, tooltip, picture or sound of the day hints at the second
use. A thing whose night side is only bad teaches people not to build it, so each helps and harms.

## 2. The gondola (R288)

**His:** "maybe you can, like, build a gondola system around the park (you can use it later, yourself!)"

The park's one idea is that a pen has a front for guests and a back for keepers. From a cabin one sees both. So the puzzle is
to thread a line over a park that is already full, with towers only on free squares, so that riders pass many different
animals and few keeper yards.

Built (R296 to R298): [`round-13/gondola.md`](round-13/gondola.md); over the island's areas too (R310,
[`round-13/isle-of-breeds.md`](round-13/isle-of-breeds.md)), where the herds on open ground are among what a ride shows.

**Laying it.** Tab *Rides*, *Gondola*. Click by a path to stand a station (2 by 2, its door on the path, or on one that lays
itself); then towers, each on one free square (trees go, a ridge or water is allowed; never a pen, a path or a lane); then
another station, or the first again to close a ring. The cable crosses anything but a tall house from low. A span reaches at
most eight squares, enough to clear the largest pen; over a herd's range on the island twelve, from one high tower to another, hanging low in the middle (R383). The hand shows the hanging cable, what this span sees, what it spoils and
the price before the click; squares in reach are lit; right click takes the last tower back. Pointed further than a cable
reaches, the hand sets the towers between itself, and the player drags them. **It is chalk until it is built**: a line half
drawn is kept and costs nothing, and one that has arrived stays drawn until "Build it" on its card, with its price, is pressed; nothing else pays for
it (2026-12-24: a player had bought a coaster of $43M by a click to look at his drawing). Until it opens a change is at cost, later any
tower is moved for a small fee, a line is sold for half, and the last thing done is undone whole for a few seconds.

**Rides that meet** (R405, 2026-12-27). A cable goes over another line's cabins or under them, never through them, nor through its towers and stations; so with a coaster's track, its glass and its station's roof. It turns
at a tower as far as a cabin can, not back on itself. The hand says which ride is in the way. A line laid before that stays as it is and may be changed. `src/core/frontback/lineAct.ts`, `overhead.ts`.

**Two heights**, chosen at each tower. *Low* passes close: two squares to each side, more thrill, and it cannot cross a
house. *High* crosses anything, sees five squares to each side, and sees every yard and lane that the ground had hidden.

**Three numbers and no more:**

- **View**, 0 to 10. Each different animal, herd (on the island its pack and the chase between them besides, R383), water, wood, rock, statue and garden counts once; a second of a kind counts
  half; keeper works below take some away; more than five squares with nothing new is dull and takes some away; ending on the
  best sight adds a little.
- **Thrill**, 0 to 10. Low over a hunter, a long high span, an open chair. It is a taste, not a score: families stop at about
  4 and the bold start at about 5, so one line cannot please everybody.
- **Riders an hour**, from cabins and length.

**The test ride.** Before it opens, an empty cabin goes round, and a window follows it from outside, the cabin always in the
picture (never the view from a seat: R31, and nothing before the break may hint at first person). Each sight pops as it
counts, works flash a crossed eye. A strip draws the ride as a line with a mark for each sight, grey where it is dull, red
where it is spoiled; a click on a mark goes there. It ends with the three numbers, the change since the last test, and one
sentence: "Best: low over the water at Rook's. Worst: the keeper yard after the third tower." That sentence is the invitation to
change it. It is free, it can be skipped, and the marks change live while a tower is dragged.

**What it earns.** It draws guests like an animal does (about 20 a day for each point of View). It also carries people: squares
ridden cost the legs nothing, so a pen that was "too far to walk to" gets its crowd. The player sets the fare: good value at
half its worth, refused above twice, free always taken. A cabin's look is worth less than standing at the rail, so the line
never replaces platforms.

**His own.** The line has a name; cabins, towers and lamps have colours; it has a tune. Colour changes no number and none is
shown for it. Three animals of a sort under one line offer a theme, as the viewing tower does. Riders say in their thoughts
what they saw, by the animals' names. The best View it ever had stands on its station's board.

**What starts the next one.** Thoughts such as "Too tame for me"; sights another line already sells count half; a changed line
is news for some days; and cabins of other kinds, which come one at a time from letters and wishes and change what counts:
open chairs (thrill, shut in rain), closed cabins (run in rain, families), a glass floor (what is straight below counts as
close, yards too). Chairs come with the third letter and glass on the island; it does not rain yet.

**When.** In the zoo, with the second letter, at about $8M for a first short line (station $3M, tower $0.5M low and $1M high,
cable $0.1M a square). When the zoo closes, the ground stays; the cabins, colours, name and tune come along in a crate, and the
first line on the island opens with them.

**Not now.** No breakdowns, inspections or staffing.

**A second kind of ride** waited until fresh players had been seen changing a line after its test unasked. They were (2026-12-23,
candidate 98): the first two on the finished zoo each drew two lines no letter asked for; one changed theirs four times (a rack
under the cable, more cabins, a longer way, roofs over the lanes), the other went from cabins to open chairs because the card
said "Too much for families, too tame for the bold". The second also stood on day 6 with $38M, then $54M, "and nothing I
wanted". So the next is the largest, and it comes at that hour: the coaster (section 2b). After it, only if players ask for more:
a glass tunnel under a pen; boats on the river.

## 2b. The coaster (R324 to R326)

**His:** "like how rollercoaster tycoon yeah you were waiting a lot but you could just build a rollercoaster while you waited?"

A coaster anybody has built before is hills and curves. This one is laid among living animals, and **they answer the train**. That
is the one idea; everything below serves it. So the best coaster is not the highest one. It is the one that runs low for four
squares along Karen's long fence with Karen beside it.

Built (2026-12-23), in the zoo and over the island's areas: [`round-13/coaster.md`](round-13/coaster.md). Where playing it showed something
better than this section first said, the lines below say what is built.

**Laying it, piece by piece.** A station stands by a path, as a gondola's does. From the end of the track the squares the next piece
can end on are ringed: ahead, a gentle curve or a tight one to either side. Pointing shows the piece, two keys (E and Q) and two buttons set the
height he wishes the track at (the wheel is the view's, as everywhere: R439), to which it climbs or falls as steeply as a train may, a click lays it, right click takes the last one back.
Pressed and pulled, the track lays itself along behind the pointer. There is no list of parts to choose from. **Every piece
answers at once**: a ghost of the train runs over what has just been laid at the speed it would have, and the chalk is coloured
by that speed. Height becomes speed and friction eats it. Where the train would not get over a rise the hand puts a chain under
it and says what that costs, so nothing is refused for physics. Posts stand on free ground at most six squares apart; a track may
run low along a fence, cross any pen, path or lane above their heads, and go through a wood. When the end is near enough,
*Bring it home* proposes the rest: the plainest way, so that there is something to better. Like a line it is **chalk until it
is built** by the button that names its price, kept half drawn, free to rub out, paid whole; afterwards pieces are taken out of the middle and laid anew at a small fee.

**How each kind answers**, once for a ride, when the train passes close (one square off its fence; two where something of its own stands there):

| | |
|---|---|
| raptor, dilophosaurus | runs along its fence beside the train, as far as the track follows the fence; the longer the race, the better |
| tyrannosaurus | comes to the fence and roars as the train goes by; low and slow past it is the best there is |
| triceratops | lowers its head and charges beside it, then stops dead at the corner |
| stegosaurus | turns its tail to it and swings |
| diplodocus, brachiosaurus | lifts its neck and looks in at the riders, for a track at the height of its head |
| gallimimus | the whole run of it goes along |
| pteranodon | flies beside the train to the end of its net |
| any other | looks up and calls |

An animal answers only if it stands near enough, so a rack or a pool by the fence brings it there, a long pen makes a long race, and
who is asleep or hungry does not come. The hand says it before the click: "Karen will run beside this: Thrill +1.4".

**The same three numbers.** *Thrill*: drops, speed, a rise that lifts one out of the seat, and most of all the animals that answer.
A tight curve taken too fast is rough and takes some away (marked, with its cure: slower or wider). Above 9 only a few dare.
*View*: as from a cabin, but what goes by fast counts half. *Riders an hour*. The strip, the marks, the test ride seen from outside,
the one sentence and the fare are the gondola's own.

**What it costs him besides money.** The animals that answer are stirred up, and a stirred one tries its fence sooner. The hand says so,
THREAT shows it, and a better fence or a stretch farther off mends it. It is his to choose: the thing that makes the ride great is
the thing that gets out.

**His own.** The front car wears **the head of one of his animals, by name, in its colours**. Timber or steel, colours, name, tune. At the
best mark a camera takes the riders' **photograph**, hands up, the animal behind them; it hangs on the ride's card, and he can move
the camera.

**When.** On the first morning on which nobody wants anything, or once $30M lies about with every kind bought that can be, whichever is first; the
assistant says it once. About $30M to $40M for a first good one (station and train $8M, track $0.6M a square and $0.1M more for each step of
height, chain $0.6M a square, a further train $2.5M). It earns, for the same money, about what the best animals still to be had do in a good
player's hand and half of that in a careless one's (measured: `tools/play/coasters.ts`).

**It is not lost at the move** (R325). The second player minded leaving the pens, because they were what he had painted. So the coaster's
**drawing** goes along: the train, the name, the colours, and the whole track on paper. On the island the drawing can be set down and
turned anywhere, at half its price; what does not fit there is marked, and he draws on from it. A drawing can be made of any ride
at any time, so he keeps his good ones. And the Ministry's letter never comes until the newest ride has been open for two days.

**At night** (R326; not a word of this by day). The track stands as he built it, with a stair up the first climb to the highest place in
the park. **What ran beside the train by day runs beside it by night**: he taught them that. Let off its brake, the empty train goes
round once, loud and lit, and every hunter that answered it goes along. He is somewhere else meanwhile. Built (R344 to R347):
[`round-13/coaster-night.md`](round-13/coaster-night.md).

**From its front seat** (R405, built 2026-12-27; not a word of this before the night). Once he has lived through the night he may sit in it himself, by daylight and by the evening's lamps: [the ruling](03-rulings-from-the-owner.md).
From then on he may look out of a pen's hatch too, and a pen in his hand shows where its hatch, its keepers' gate and its animal's bed will stand by night (R429, there as well).

**On the island** (R358, built 2026-12-24). It counts there for what the island counts: those who want to come, for whom its seats are never too few; the rooms that look out on it; a far place that is known for it, so that
fewer turn back at the road. His own, brought over on paper or in pieces, draws a quarter more than one built there: they rode it at home, and say so. The hand says each of these before the click, and why where hardly
anybody would come.

**Through the pen** (R351, built 2026-12-24). A glass tunnel takes a coaster or a gondola through a pen, a pool or a herd's pasture, up to six squares, one to a home. What lives there comes to the glass,
each kind in its own way, and one that has had enough of it turns its back until it has had peace. It is dear, it stirs them, and it is not the best answer for every ride. By night it
stands there, the straight way through a pen that is otherwise a way round, and the glass holds for a time: [`round-15/tunnel.md`](round-15/tunnel.md).

## 3. Scenery with a use (R289)

**His,** 2026-12-18: "If they want to paint their pen, even if they want to paint their dinosaurs, we can have genetics research for
dinosaur coloring!"

Pieces stand on spots of six metres inside a square (sixteen to a square), turned as the player likes, placed one by one or
drawn in a row. What is in the hand stays there until Escape or another choice, whatever it is (R376). They cost little, sell for all they cost on the day they are laid and half later, and never block a guest or a keeper.
Built (R299 to R301): [`round-13/scenery.md`](round-13/scenery.md); the kinds come one a morning (R309,
[`round-13/zoo-to-build.md`](round-13/zoo-to-build.md)).

**Hiding.** Guests lose a star where they can see the works, and nobody could do anything about it but move the pen. Now a hedge,
a tree row or a painted wall between the platform and the lane hides it, and a planted roof over a yard is the only thing that
hides it from a high cabin. It is worked out from real lines of sight, not from a radius, so clutter wins nothing. On the island
the same hedge hides one animal from another: a mother no hunter looks at lays (R310).

**Resting.** A bench, a garden (four beds by one stretch of walk) or a stall gives legs back, so guests see one more pen before they go home.

**Children** (R439). A swing, a see-saw and a sandpit do nothing for the numbers. Whoever comes past with a child stops there once, and one sees it from close by.

**Being seen.** A fountain, an arch, a garden, a topiary beast and **a statue of one of his own animals**, by name, in its colours. Each
kind counts once for a walk or a ride.

**The statue of a moment** (R349, built 2026-12-24). Of an animal something has happened to the mason asks which moment: *the day Sentry got out*, *running
beside The Runaway Bramble*, *just hatched*, *on the posters*. The statue is held in it, with what makes it known from over the walk (the broken fence, a stretch
of rail, the shell, the poster), and two lines are cut under the name. While it is in hand the square where it happened is ringed in gold; set within 32 m of
that, people go up to it and stop, each once. What has happened is written on the animal (`FbPen.had`) and goes where it goes, so a statue of one who lives in
another area can stand on the spot. Of an animal nothing has happened to he asks nothing. There is no list, no count, and never a word that one is missing.

**Inside the pen.** A feed rack, a pool, a shade tree, a scratching post: where it stands is where the animal stands, so the
player brings his animal to the rail, or under the cable at feeding time. This is the strongest of them: he directs the show. The fourth time it was "a chore, no longer a
choice" (day-3): who has set all four at two rails by hand finds a button on the next animal's card that sets what is missing at its rail in one act, for its price, each
where that animal uses it in sight of the guests and looking as he had the last one look (R376, `src/core/frontback/furnish.ts`). They are pieces like any other afterwards.

**The pen's own look.** Fence, ground, planting and sign have styles and colours. Free or nearly, and no number changes.

**And the walk to it** (R350, built 2026-12-24). One more choice under the pen's own: the platform's roof, the paving, the lamps and the stands before the pen
wear what it wears. The cloth and the posts are the fence's, the boards the sign's, the plants the planting's, and what *lies* on everything is the ground's:
snow in banks with icicles, terracotta, dunes, grass, blossom. It costs $0.4M once and pays nothing. It is seen while the button is pointed at, and taken back
with it. Under it each of the four pieces can be chosen by hand, and stays as chosen; so does a lamp, a stall or a bench he laid himself in a colour other than
the one it comes in. The walk is a pen's as far as five squares from its rail, where no other pen's rail is nearer (`src/core/frontback/corners.ts`); at a
border the stones of both lie among each other, and two pens that look over one square have each its own side of it. The first one to come into a corner
in new clothes says what he sees ("There are icicles on the roof!"). It goes along to the island with the pen's look.

**A plate with his own words** (R362, built 2026-12-24). A bench, a statue, a fountain, an arch, a clipped hedge or a tree of his takes a line he writes himself, free. Whoever sits down there or stops to look reads
it out; from near it is read on the ground. It is what there is to make in an afternoon in which nobody asks for anything and nothing can be paid for.

**Lamps.** Guests stay later where the walk is lit.

At night all of it stands where he put it: a hedge to crawl along, a statue a hunter looks behind, a fountain that covers steps,
a lit walk that is worse to cross.

## 4. Breeding (R290, R291)

**His:** "When you get to the island you'll want to start breeding dinosuars, so I need a system for that."

**One rule for every trait, and nothing hidden.** An animal has two copies of each, one from each parent. *One copy shows a
little, two show fully.* So a carrier is known by looking: a striped tail tip is one copy of stripes; two tail tips give one
egg in four striped all over. A plan two generations long fits in the head. This is the hatchery's rule for coats (R278: the
body from one parent, the back from the other), made general.

**Every animal is somebody from the first day.** Animals bought in the zoo already differ a little, by the seed: a tail tip, a
taller crest, a bigger one. Nothing is said about it. On the island the one he named and painted in his first zoo becomes the
founder of a line: its paint is read as what it was born with as it lands. The young take the colours their parents wear, painted
or born (R303).

| Trait | Seen or heard | Gives | Costs |
|---|---|---|---|
| Size | small, usual, big | big: guests; small: a smaller pen | big: food; small: fewer guests |
| Coat | body and back, one copy each | two colours no other of its kind wears draw like a first | |
| Marking | stripes, spots, a dark back: at the tail, then all over; a mask: round the eyes, then the head | guests | must be seen from nearer |
| Crown | crest, horns, frill, plates or ruff, taller | guests | temper |
| Voice | high to deep | deep: its young and its guests hear it from farther | empties resort rooms near it |
| Temper | stance, pacing | gentle: can be ridden and fed by hand; fierce: a hunter draws more | gentle draws less; fierce tries the fence |
| Build | lean to stout | stout: sells for more | eats more |
| Brood | a pink throat, then a red one | two may be kept from a clutch | the mother eats more |
| Glow | a pale belly, then one that shines at dusk | guests in the evening | fewer before noon; from the laboratory only |

Each about a tenth to a quarter; half of it for one copy, and of its guests three tenths, since people come for what they can see (R311). **His:** "slightly different stats". The card shows five figures with
an arrow against the usual animal of its kind: guests, food, temper, pen, eggs. No percentages, no letters, no word for a gene
that the player has not met.

**Anywhere, from the first day** (R291). A *nursery* can be built in any area, with a lamp room and a small yard, from the
landing's first morning. Two of a kind that see each other and are fed pair, by the hatchery's own rule. The hatchery is the
large one: three nests, a hall, a yard for six, the laboratory's drawers.

**Three eggs, keep one.** A pair lays three. For a day they lie on the lamp, which shines through the shell: size, marking, crown
and coat are a shadow in it, temper is how hard it rocks. The player clicks the one to keep; the others go to other parks for a
small sum. If he does nothing the nurse keeps the one nearest to what he wants, so it never holds anything up. A generation is
about five days; an animal with two chosen traits takes about 13 days, where one egg at a time took 23.

**The animal he wants** (R292). One page: click its traits and it is drawn as it would be; name it, pin it. Then every egg, mate
and animal for sale that brings it nearer carries a small mark, and the page says the next step in a line: "Bramble with Juniper:
one egg in eight. First a second striped one." Interest in breeding comes from a goal one sets oneself; this is where it is set. It
shows what anybody can see of an animal from the first, and the rest as it is met (R302). What nobody here carries has a way to
be had that is the player's to take: the dealer finds it for the day after, or the laboratory writes it (R304).

**What it is for.** Three things at once, so that no animal is simply best:

- *Orders*, three on a board, no due date, each from somebody with a reason: a children's farm wants something small and gentle;
  a film company wants a big striped hunter with a deep voice. One trait pays about $7M over the animal's price, two $18M, three $36M, half of it
  for a little (R305, R311). One of the three can always be filled from what he has. And once he has drawn an animal, one order, a fourth if need be, is
  always for two or three things it will show: his own wish is somebody else's too, and a brother that shows as much will do (R373). The one he drew, once it is
  there, draws half as many more than a first of its kind; two that lay are looked at together; one that shows something all over that no other of its kind here
  shows is nobody's second.
- *The island's hearts want different animals*: the stables gentle and big, the open range two founders whose coat the whole
  herd wears, the resorts high voices, the hunting lodge fierce with a great crown.
- *Showing off*: three of a kind that share three traits may be given a breed's name, and then each of them, up to four, draws as
  the first of its kind does (R311). The name is on their cards, in what guests say and on the printed map. A wall of portraits in the hall draws the family.

Paint stays free, and shows in the young. Orders and samples count what an animal was born with. Nothing dies of age, and nothing is said
about relatives.

## 5. The laboratory (R293)

**His:** "you should be able to do genetic engineering to create dinosaurs with custom styles and slightly different stats!"

Breeding shuffles what the parents have. The laboratory chooses, and adds what neither has.

- **The drawer.** Raise an animal that shows a trait fully and its sample is in the drawer for good, a labelled jar on the wall
  that guests see too. A few jars come only from orders, letters and the cliffs.
- **Nudge.** For one clutch, one trait takes the copy he names.
- **Write.** Put one copy of a trait from the drawer into an egg. The brush's six colours are in it from the first (R304).
- **Borrow.** Another kind's crown, marking or voice: a raptor with a triceratops's frill, a glowing gallimimus.
- **Twin.** A copy of an animal he owns, dear and slow.

It is paid in money and days, which are seen before the click, and never in a dead egg. The owner's line about the laboratory
holds ("They say biology is like throwing darts blindfolded but we know at least something!"): now and then a written egg brings
one more trait than was ordered. It is never a loss, it is always seen in the shell, and it is how some jars are found.

Each trait has its own place on the body, so no two collide.

## 6. The night (R294, R295)

Not a word of this by day.

Built, the gondola and the scenery (R320 to R323): [`round-13/night-uses.md`](round-13/night-uses.md); the coaster (R344 to R347):
[`round-13/coaster-night.md`](round-13/coaster-night.md).

**The gondola.** The line stands as he built it. A station is a deck one climbs to, with room to hide beneath. Its lever sticks, and
the motor is loud. A cabin carries him over the zones at a walking pace, lit and humming, eight metres up; crouched he is
hidden behind its side, standing he sees everything and everything sees him. What hears it walks along below. It may stop once
between towers, dark, swinging, for half a minute, and always goes on by itself. A tower has a ladder down. The danger is at both
ends: the climb to the lever, and what waits where he gets off. It goes only where he built stations and opens nothing: every
all-clear is given on foot.

**The scenery** is cover, light and noise where he put it.

**The corners** (R350). In a dark that takes the colour out of everything, the stones of a corner, the earth beside them and what a coloured lamp lights keep
theirs (`src/game/horror/storm.ts`): *his* snow, *his* red lamps. Nothing says so. No rule of the night reads any of it (`ParkState.corners`), and a zoo without
it has the night it had. A statue of a moment is a body like any other, in the shape of what it shows.

**The animals** are the ones he made (R257). A big one is heard and cannot follow through a door; a small one can. A deep voice
carries farther, to him and to the others. A striped one is hard to see. A calm one takes longer to be sure of him. A glowing one
is the prettiest thing in the zoo, and the one light in the dark that comes nearer. Everything is within a fifth of the kind he
has learned, so what he knows still holds.

## 7. In what order a player meets it

One new thing at a time, each when it first matters, by the assistant in his own voice and once. A letter waits until the
player opens it, and a morning without one is his own (R308); the zoo's rows are as built
([`round-13/zoo-to-build.md`](round-13/zoo-to-build.md)).

| When | What | Why then |
|---|---|---|
| the first animal stands | the Garden tab: flowers, hedges, trees, a bench, a swing, a see-saw, a sandpit; a pool, a shade tree, a post for the pen | the first day has quiet minutes too; nobody is told |
| each morning after | one kind more for the garden: lamps, a rack once there are keepers, a fountain, a stall, a wall, a roof once a gondola shows the works, a statue, an arch, topiary | there is a reason to see tomorrow |
| the first time guests see the works | a hedge, by the assistant | it answers the complaint on the screen |
| the second letter | the gondola | a second pen stands, and money comes in |
| a pen too far to walk to | the line carries people | it answers it |
| the first morning nobody wants anything, or $30M lying about | the coaster (R324) | money without a use, and time |
| the zoo's last ask is met | two days without a letter, and the best day so far to beat | the zoo is at its best, and the news can wait |
| the closing year | a statue of the one he cared for most; at the move, a photograph of all of it | money without a use; and it is goodbye |
| the island's first morning | a nursery; the first clutch differs in size alone | animals come out of their crates |
| the second clutch | a tail tip, and the rule in one sentence | it is there to be seen |
| two at the rail that a hunter looks at | a hedge between them, by the nurse and in the hand | she will not lay in its sight |
| the first order, the first jar | the laboratory's door | there is something to write |
| the first morning, for one who wants it | the *Rides* tab, with the crate of cabins that came along | a line he knows, over new ground |

## 7b. While he waits (2026-12-23, from two players of candidate 112)

One waited three minutes for his coaster and "looked forward to it"; the other waited forty seconds on the island and found it "a bit
empty"; and in months 3 and 4 of the closing year the first had $65M "and nothing he wanted that would not stay behind". The
difference was not the length. It was whether something of his own was under way. So:

- **While he saves on the island** (`src/core/areas/idle.ts`), after some seconds without a click and once a day at the most, the
  assistant names one small thing of *his*: a ride with a quiet stretch, a pen as pens come, a walk with nothing by it, a coat. A
  click on the line leads there. It is no letter and no wish, and nothing pays for it.
- **In the closing year** the list of what goes along is where he makes more of it: each crate painted, and what stands in a pen goes
  with its animal; DinoTopia's half-price animal straight into a crate, one a month, for which no ground is wanted; a coaster taken
  apart and sent along for a quarter of its worth (`COASTER.shipShare`), to stand there for nothing but its ways, where its drawing
  alone is built at half. *On to next month* passes the rest of a month in three seconds; an animal that gets out stops it.
- **Money that is much asks once** (`src/game/running/twice.ts`): over a tenth of the purse, not under $4M, and not to be had back.
- **Nobody asks for what cannot be found** (`src/core/areas/where.ts`, `src/core/view/needAt.ts`): a wish that nothing on the ground
  lets stand waits behind the first that can be done, and each ask leads to where it is done.

- **A night by lamplight** (2026-12-24, `src/core/running/evening.ts`): in the closing year he puts on a night for the guests, and picks
  who is on the posters, which ride runs late and which night: tonight, next month's or the one after. The longer the posters hang the
  more come, so there is a month to look forward to; an animal that has had its night draws fewer to a second. It is $6M, which next
  month's brings back (`tools/play/evenings.ts`: 29% more people, 8 zoos). Its month has a string of lamps on the strip, the pen is lit at
  dusk with people at its rail, and the last card tells who came. It is a button and one line of the assistant's, no letter.
- **One last day for the town** (R382, `src/core/running/lastDay.ts`): the goodbye, in a month he names, with on it what he pays for: his animals once round his own paths, the last of them alone; rockets; the
  last ride. The way is found for him (`walkWay.ts`: past the most rails, over nothing twice), and the evening is `src/game/running/walkTime.ts`'s, drawn by `walkShow.ts`. It is one line of the assistant's and a button.
- **What the zoo came to is what the island pays for** (R373, `src/core/running/council.ts`). The council's money was the same $24M for everybody, and one who
  knew every rule had no reason to build after the last ask. Now it goes by the zoo's best day, by who came to say goodbye, and by how it looked from every
  rail: a clean view, things to stop for on the way, a pen in a look of its own, a ride, a night by lamplight. The assistant says so in the second month, beside
  his "nothing great"; from then on each forenoon he names the sum as it stands and the one thing that is missing, and the last card says what it was for.
- **What he gave turns up** (R373, `src/core/areas/given.ts`). Whoever he sold, lent or gave something to in that year writes, comes or sends something on the
  island, one every other morning from the third day; what they send hangs in the hotel's hall, and those who come say why at the animal's rail. It is no pay.
  The film's star is talked of for two days, and the museum sends the statue back in gold; the rest is only good to know. The heart's button that cost
  money still does.

## 7c. How fast the island brings new things (2026-12-24)

Two players, the same island. The first landed with ten crates and $127M and said "new things came so fast that I hardly watched my
animals"; the second with a small purse, and found days 3 to 5 "a bit empty". What each day offered, and what each did with it:

| Day | The first (`docs/play/zoo-4`) | The second (`docs/play/breeds-4`) |
|---|---|---|
| 1 | crates, resort, keepers' yard, garden, safety, THREAT, his drawing, larger animals, the other areas, met the first letter and had the second in the same breath, two of a kind, eggs. All six pens, two resorts, a coaster, a tyrannosaurus, the hatchery; nearly all of it in one pause of some 370 steps | crates, a range, garden, THREAT, yard, the first letter met and the second there, the open range. A herd, a gondola nobody asked for |
| 2 | a hotel manager's thanks, a mate, the yard; the first of his own hatched, and at once the animal he would make, the laboratory, the family. He drew one | nothing new. He drew a coaster: "best quiet moment" |
| 3 | the shop's coats, a third resort, planes, the rule of marks, a third letter | planes, a resort too soon; then he saved |
| 4 | orders, an escape, two hatched | saved. A wish for a tower he could not find |
| 5 | (he stopped) | noon: the stables, and a riding loop |

It was not the money. It was that everything which *could* be spoken of was, one thing every thirteen seconds of the screen's own
clock, while the island's stood still. So (`src/core/areas/pace.ts`):

- **One new thing at a time.** The next waits until he has been to look at the last and has had five of the island's hours since, or
  until it has stood for twelve. **None comes while the clock is paused.** Trouble (no beds, nobody fed) is not a new thing and waits
  for nothing; nor does anything he asks for by a click.
- **The next letter comes with the morning** after the last was met, as in the zoo. What it asks is set by what is here that morning, and between two such letters somebody wants
  something else than guests: one of his animals seen in a new way, a rail for a day, a quiet island (R378, [`round-15/asks.md`](round-15/asks.md)).
- **An egg first**, then the animal he would make, then the laboratory.
- What waits falls into the days when he saves, which were the empty ones; the small thing of his own (7b) is offered there as before.

Measured on six islands, eight days (`tools/areas/offers.ts`), new things a day, the middle island: landed rich 3 2 2 1 1 0 0 0 before
and 2 1 2 1 2 1 0 0 now; landed poor 2 2 1 1 0 1 0 1 before and 1 1 2 1 1 0 1 0 now. Whether it is slow enough for a rich player is for
the next stranger to say.

## 8. How we know

Not by how long a gap is. Three fresh players on each part, sixty minutes, told nothing:

- **Building by choice.** In quiet stretches, what did they do? Good: each laid or changed something nobody asked for, at least
  every few minutes, and says why.
- **The test ride.** Each changed the line after it, unasked, at least once. If not, mend the ride before adding any other.
- **A goal of their own.** Asked what they are trying to breed, each has an answer.
- **Wanting to go on.** Stopped at sixty minutes, each says what they would do next, and it is something they started.
- **The night.** Each uses one thing they built, and says so.

The scripted players lay lines, hedges and pairs too, so that money, guests and the hour can be measured over many seeds. A
line, a garden and a breed must each be worth building, and none may be the only thing worth building.

## 9. What the code has, and who builds what

Four lanes start side by side and two follow. What five readers found (rides and genes in other games; animals, builder and
night in this code) is with this session, not in the repository.

| Lane | From | Owns | Gives the others first |
|---|---|---|---|
| gondola | main | `src/core/frontback/line.ts`, the act `line`, its hand, drawing, test ride; the palette's tabs | the tabs |
| scenery | main | `src/core/frontback/scenery.ts`, the act `decor`, the pens' look, furniture in pens | `src/core/frontback/hides.ts`: does anything stand between two points at two heights |
| breeding | home/one-isle | `src/core/data/genes.ts`, `src/core/areas/hatchery.ts` and `broods.ts`, nursery, eggs, card, pinned animal, orders, laboratory | `genes.ts`: the record of section 4 |
| bodies | home/one-isle | how traits are drawn by day, on the card, in the egg, on the map; then at night | |
| the zoo with both (built) | gondola, scenery | when each comes, money, letters, scripted players | |
| the island with all of it (built) | breeding, bodies, the zoo with both | what each is worth in an hour, one voice at a time | |
| the night uses it | the joined night | section 6 | |
| the coaster | candidate 98 | section 2b; `src/core/frontback/coaster*.ts`; what a line and a coaster share moves into one reader | |

One act in `src/core/frontback/actions.ts` serves the zoo and every area. The rope and the cabins occupy no square. A line is a
sight like the riding loop (`aboard`), then a carrier of people, then a way to ground no path can reach. Scenery and lines reach
the night through `ParkState`. The traits are one record beside `coat` wherever `coat` goes. How they are drawn, by day and at
night, and how a mixed coat reaches the night and the printed map, is in [round-13/bodies.md](round-13/bodies.md).
