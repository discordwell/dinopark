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
- **Then the Ministry's letter, sealed like the others**, waits four days. It holds the good news, the bad news and the year.
- What a letter brings (the keepers and their lanes, the hunters, Rides) comes as it is opened, not before.

So a player in a hurry clicks once a letter and loses nothing, and one who likes his zoo has it for as long as he says:

| Minutes of the clock at the first speed (median of 24 seeds; pauses not counted) | the notice | gone |
|---|---|---|
| Before | 10.8 | 20 to 27 |
| Opens each letter as it comes | 14.4 | 24 (31 for one who stays two months more) |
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
| the closing year's second month | a statue of the one he cared for most, if he has none |
| the last card | a photograph of all of it |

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
| a good line; a careless one | 83; 69 | 8.2; 7.7 | 8.0; 12.3 |
| all of a garden there is yet (a fountain, beds, a bench) | 7 | 1.4 | 15 |
| third letter: the best animal | 120 | 11.6 | 7.0 |
| a good line; a careless one | 138; 76 | 8.6; 8.3 | 4.1; 10.6 |
| the whole garden | 37 | 4.3 | 4.7 |
| hedges, where works are seen | 46 | 0.3 | 0.4 |

A good line pays better than the best animal in 434 of 726. Alone none of them carries a zoo: $60M in animals brings 570 guests a
day more, in lines 77, in hedges and a garden (all there is to lay) 143.

Whole zoos, `--whole`, 16 seeds; guests a day over days 7 to 9, which every zoo has before the notice:

| | neither | a garden | a good line a letter | both | a careless line a letter |
|---|---|---|---|---|---|
| follower | 1,060 | 1,092 | 1,183 | 1,187 | 1,118 |
| optimiser | 1,060 | 1,179 | 1,253 | 1,319 | 1,146 |
| careful | 995 | 1,130 | 1,097 | 1,220 | 1,028 |

So each is worth building, both together are worth more than either, and a line drawn without looking is worth a third of a good
one. Over the whole zoo a garden brings home $2M to $36M more than none, and lines $2M more to $23M less, since what is built
stays and only the cabins go along.

**Money.** The three who open their letters leave with $137M, $115M and $44M (they left with $121M, $114M and $16M); those who let
them lie leave with $225M, $256M and $138M, because two of the three stop buying when the land is full. The island was set with
the first of these numbers ([one-isle.md](one-isle.md)), so a patient miser lands richer than it was made for.
