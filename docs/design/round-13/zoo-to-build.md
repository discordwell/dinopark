# The zoo with something to build

Behind `?day=run` (`home/zoo-to-build`, 2026-12-23; rulings R308 and R309; the order is section 7 of
[11](../11-something-to-build.md)). It joins the gondola ([gondola.md](gondola.md)) and the garden ([scenery.md](scenery.md)) in
the zoo that runs ([one-day.md](one-day.md)), and settles when each thing comes and how long the zoo lasts. The owner: "people
have to play through it to get to the horror and I would like them to really want to continue!", and "Having nothing to do for a
bit is fine; players will want to take some time to plan."

## 1. The post waits (R308)

Before, whoever met an ask had the next letter at dawn: the better he played the sooner his zoo was closed. The asks were met on
days 2, 4 and 6, and the notice of closure came on day 7, 10.8 minutes in, when the statue was two days old. That was too
soon for anybody who likes building.

- **A party's money comes with the next dawn, as before. Its successor's letter lies on the strip, sealed.** It asks for nothing
  and no days are counted until the player opens it. An envelope on the calendar shows the morning it opens itself, three days
  on. The assistant, once: "Another letter. It asks for nothing until you open it, so take your time."
- **After the zoo's last ask, two mornings bring no letter.** The strip says so, and what the best day so far was; the assistant
  says "Nobody wants anything today. Build what you like." The money of the last ask is there, and everything there is to lay.
- **Then the Ministry's letter, sealed like the others**, waits one day (four, till a player who knew every rule had found that waiting for it was the best and the dullest he could do; R373). It holds the good news, the bad news and the year.
- What a letter brings (the keepers and their lanes, the hunters, Rides) comes as it is opened, not before.

So a player in a hurry clicks once a letter and loses nothing, and one who likes his zoo has it for as long as he says:

| Minutes of the clock at the first speed (median of 24 seeds; pauses not counted) | the notice | gone |
|---|---|---|
| Before | 10.8 | 20 to 27 |
| Opens each letter as it comes | 14 to 16 | 24 to 25 (31 for one who stays longer) |
| Lets each letter lie | 32.4 | 42 (49) |

The year itself is as it was: the island is named in month 5 at the soonest and he may stay till month 12, which is 21 minutes.
`node tools/play/pace.ts` prints this, and what comes on which day.

## 2. One new thing a morning (R309)

The garden's kinds came by letter, five with the second and four with the third, beside the keepers, the lanes, the yard, the
gondola and an animal: nobody can meet ten things in one morning. Now the first animal brings seven (flowers, hedge, trees, bench,
pool, shade, post), and each dawn after it one more: lamp, rack, fountain, stall, wall, roof, statue, arch, topiary. Three of
them wait until something calls for them and let the next go first:

| | waits for |
|---|---|
| the rack | keepers to fill it (the second letter) |
| the wall | guests who mind the works (the third) |
| the roof | a gondola from which works are seen |

The tab wears a dot and the tile the word *New* until it has been seen, and the assistant says once what it is and does here:
"There is a mason in town. He would do us a statue of Bramble." So for ten or eleven mornings there is something that was not
there the day before, whatever the letters do. On the island everything is there from the start.

The whole order, as a player meets it:

| When | What |
|---|---|
| the first animal | the Garden tab |
| the first evening's morning, and each after it | one kind more |
| the second letter, a quarter of the way into its day | the gondola, by the assistant, once there is money for a station |
| a pen people turn back from | the gondola again, for that pen, by name |
| the third letter | the hedge that is ringed, the first time guests see the works; the gondola's open chairs |
| two days without a letter | nothing asked; the best day to beat |
| the closing year | a list of what goes with him; by turns, a pen that is still plain and an animal without a statue |
| the last card | a photograph of all of it, and all that comes along |

## 3. What works on what

- **A piece in hand says what it does to a gondola.** "From The High Line: View +0.3", or in red when a tree would hide an animal
  from a low cabin. A statue, a fountain, an arch, a topiary beast or a garden in reach of the cable adds, a roof over a lane or
  a yard under it gives back what that took away, and a hedge there does nothing: a cabin sees over it.
- **A roof hides what is under it from every cabin.** While one is in hand every square of works that riders look down on is
  gold, over all the open lines, and goes as it is covered. By lines of sight alone a cabin had looked in under the roof's edge
  wherever the cable sagged, so that three roofs over the three squares seen gave nothing. In a scripted zoo seven squares
  ($2.1M) took one line from View 5.7 to 6.5, and four another from 4.1 to 4.6.
- **An animal is looked at where its own things are.** A rack, a pool, a shade tree or a post within a square of a low cable adds
  0.3 to the View, once a pen, and the ride says it: "Best: low over Bramble at its rack." On the screen the animal trots there
  when the keepers come, and the cabins pass over it.
- **A way that lays itself goes round the garden.** With the second letter the lab's lanes had gone through a flower bed laid the
  day before, by nobody's click. A square with something of the player's on it now counts as $0.6M more when a way is chosen;
  the price said and paid is the way's own.
- **A row drawn along the paving stands beside it**, each piece at the nearer side that takes it. Lamps drawn along a walk had
  been one lamp.
- **A gondola that is full says so** in its own words ("The High Line is full: it wants more cabins"), where it said there was no
  room to see it.
- **The assistant's "That should do" is measured against the day**, too: past noon, when what the pens promise will not come, he
  says how many will have come by tonight, and what keeps the rest away.

## 4. The last card

The move's card had a print of a map with a medal on it, over a picture of the zoo made again without the gondola and the garden:
at the moment of leaving, what the player had built for its own sake was gone. Now the card is a photograph of the whole of it as
it stands, taken from the running zoo; the zoo as he saw it last stands behind; and it says "16 days. 22,123 people came, 3,567 of
them on the best one. And 16 animals go with us:", then their names and the money.

## 5. What each is worth

`node tools/play/lines.ts 24 101`: in every scripted zoo at every noon from the second letter on, with neither line nor garden in it.

| 24 seeds, four builders; medians | guests a day | $M | days until it has paid |
|---|---|---|---|
| second letter: the best animal | 84 | 9.0 | 6.8 |
| a good line; a careless one | 83; 69 | 8.2; 7.8 | 8.0; 12.2 |
| all of a garden there is yet (a fountain, beds, a bench) | 7 | 1.4 | 15 |
| third letter: the best animal | 120 | 11.5 | 6.8 |
| a good line; a careless one | 139; 77 | 8.6; 8.3 | 4.1; 10.0 |
| the whole garden | 37 | 4.3 | 4.7 |
| hedges, where works are seen | 45 | 0.3 | 0.4 |

A good line pays better than the best animal in 432 of 724. Alone none of them carries a zoo: $60M in animals brings 570 guests a
day more, in lines 77, in hedges and a garden (all there is to lay) 143.

Whole zoos, `--whole`, 16 seeds; guests a day over days 7 to 9, which every zoo has before the notice:

| | neither | a garden | a good line a letter | both | a careless line a letter |
|---|---|---|---|---|---|
| follower | 1,082 | 1,078 | 1,183 | 1,180 | 1,123 |
| optimiser | 1,060 | 1,179 | 1,267 | 1,319 | 1,146 |
| careful | 995 | 1,130 | 1,097 | 1,231 | 1,028 |

So each is worth building, both together are worth more than either to two of the three, and a line drawn without looking is
worth a third to a half of a good one. The follower's garden shows only later (his best day is 2,039 with it and 1,864 without).
Over the whole zoo a garden brings home as much as none or up to $34M more, and lines $4M to $35M less, since what is built stays
and only the cabins go along: a line is built for the guests and the ride, not for the boat.

**Money.** The three who open their letters leave with $137M, $131M and $42M (they left with $121M, $114M and $16M); those who let
them lie leave with $225M, $242M and $143M, because two of the three stop buying when the land is full. The island was set with
the first of these numbers ([one-isle.md](one-isle.md)), so a patient miser lands richer than it was made for.

## 6. Played

One whole zoo by hand (seed 31), from the first morning to the island's first card, as somebody who likes building: the first ask
met on day 1, the second on day 5, the third on day 8, two escapes, two lines, a garden, a fountain, a statue of Bramble and an
arch, moved in month 5 with seven animals. Three more were opened half way to look at one thing. What it changed is in sections 3
and 4, and besides: the evening of a met ask no longer says "Now let them come"; a row of blossom kept the hedge from being named;
the closure's last card lay under the sound buttons in a window 800 pixels high; two shade trees had one name; the tabs ran out of
the panel by two pixels; the money over a stall was drawn over what the hand said.

## 7. Mended after three fresh players (R327 to R329)

`home/zoo-mend`, 2026-12-23, from [zoo-1](../../play/zoo-1/README.md) to [zoo-3](../../play/zoo-3/README.md): all three would have
gone on tomorrow, and this is what had annoyed them.

- **Money (R327).** The lab's first lanes are paid out of the letter that brings the keepers, and the letter says how much. The next
  bill stands under the clock with its hour; so does a loan that is wanted back, and the fee of a day late (`billRows`).
- **The assistant (R328).** What he says in passing is asked again at every frame it stands (`src/game/running/voice.ts`): THREAT's
  line changes its name when a fence is bought, and says whose turn it would be then. Who goes next is said aloud once, with what
  would hold it, and counts as said only when it has stood to be read (R332): 72 of 77 escapes in 24 scripted zoos are told of so, half of
  them two minutes ahead, and the other five were behind electric fences already. The dial pointed at says the same. What the purse alone brings (an animal, land, a
  tower) is said once and not again for three days (`src/core/view/voice.ts`). "More room" is said only when no animal fits.
- **The themed tower** (called a viewing tower since 2026-12-24: nobody had understood the other name) is spoken of only while some ground makes one, with whose platform, what it sees and what is missing, and
  that ground lit, and only where the pen and its tower together bring more guests than there are (`src/core/view/towerSays.ts`). A pen he says to turn stays turned that way in the hand.
- **The hand shows where.** A gold square is the best place for the animal in hand that keepers reach, with a mark at the window's
  edge while it is out of sight, which is pressed to go there; where there is none, "Another keeper yard first." Hedges are drawn on to
  their gold spots, from high up as well, and the gold shows through a platform's roof. What the hand says keeps off the gold. A lamp
  shows which squares of the walk are dark. A fountain says what stands between it and the walk.
- **What is said before the click is what comes after it.** A gondola in the hand is read in the park as the click would leave it: 7
  of 32 had read otherwise, by up to 1.6. A new one waits on its card for *Build it* however much money there is.
- **The closing year is packing (R329).** One list (`src/core/frontback/packing.ts`) is what the strip, the card and the crates read.
  A pen's look goes up free with its animal's first pen on the island, and its statues are stood up there for nothing. From the second
  month *Shut the gate and pack* is there. Before the island is named the months till then go by in crates, with nothing earned, and
  the owner's lines are read on cards after; the lobbyists still bring it three months nearer. Each month one person asks about one
  animal: a rancher, two who got engaged at its rail and want its sign, a film crew, the museum for its statue, a school class, people
  with tents, a small zoo with a lonely one. The buses, which were about no animal, are gone. Whoever asks for the animal itself, its sign
  or its statue waits for a yes or a no for as long as he is here, on a small button by the purse; the others go with their month, and it is
  said (2026-12-27, D339: day-7 "wanted to give it", and the museum had gone).
- **On the control screen** the lab's men walk up to an animal asleep and rope it. They had stood at a dart's reach till it woke, in 14 of
  15 scripted escapes.

Scripted zoos, seeds 101 to 124, before and after (`tools/play/running.ts --leaves`):

| | follower | optimiser | careful |
|---|---|---|---|
| Asks met on day (median) | 2, 4, 6; the same | 2, 4, 6; the same | 2, 4, 8; 2, 4, 7 |
| Minutes to the notice | 14.4; the same | 14.4; the same | 18.0; 16.2 |
| Left in month | 5; the same | 9; the same | 5; the same |
| $M in all, animals at their price | 255; 254 | 313; 298 | 212; 210 |
| Escapes a zoo; guests hurt in one | 3, 2.7; 3, 2.2 | 5, 3.3; 5, 3.5 | 4, 2.4; 3, 2.2 |

What is less at the end is the buses' month and the animals a second buyer asks for.

The last head measures the same.

From a fourth fresh player, handed a zoo on its ninth day, and from the whole zoo played by hand twice: a station that is refused says what is in
its way and shows the nearest ground that takes one; *List* puts away an open card instead of opening unseen beside it; the view follows the
ground and no longer slides when a line comes under the calendar; "The way round to Juniper is 31 squares" shows that way when it is pointed at;
what a gondola or a coaster costs by the day is said in the hand, on its card and in the bill; the control screen's crews and its alarm say what
they do when pointed at; on a day the talk of the hurt keeps people away he says so in the morning, and of a missed ask that it was missed.

One who leaves in the second month may do so before his second escape (R284 brought two before the island was named).

## 8. Not done, or not known

- No fresh player has met the mended zoo, or left before the island was named.
- The scripted players lay no roofs and set no racks under a cable, so what those add over a whole zoo is not measured.
- In the closing year the money still grows once the land is full; what is left to want is for the crossing (R329).
- The photograph is taken in the light of the hour the button is pressed, which is often dawn.
- The island has no Rides tab yet; the crate with the cabins arrives and waits.
