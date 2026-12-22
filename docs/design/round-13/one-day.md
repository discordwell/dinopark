# One day: the zoo that runs, and the screen you turn to

Behind `?day=run` (`home/one-day`, 2026-12-22; rulings R268, R269, R270). It joins the running zoo
([round-12/running-days.md](../round-12/running-days.md)) and the control screen
([round-12/control-screen.md](../round-12/control-screen.md)), mends what four fresh players found in the zoo
(`docs/play/whole-1` to `whole-4`), and gives the closing year something to decide.

`&seed=N` picks the site. `&park=compact` (or `sprawling`, `exposed`) opens a test park on the same clock. `&escape=` `first`,
`hunter`, `runner`, `pair`, `rain`, `large` or `two` beside either gives that escape one after another, for looking at it.

The owner: "The days should happen kinda like roller coaster tycoon until they're interrupted by either a small escape (RTS
mode) or the big one", and "your character has to switch their focus from the builder screen to the control screen and
back; this acts as foreshadowning."

## 1. A small escape, from the zoo and back

1. The siren. The view goes to the animal outside its gate, people near it run with a red mark over their heads, the
   assistant says who is out. A second and a half, and the zoo stands still.
2. The chair turns; the escape is played on the control screen, on the player's own park and names.
3. The chair turns back to the builder as it was left. What was in hand is still in hand. The assistant says what became of
   each animal, who was hurt and what it cost.

What it leaves in the zoo is how it was handled:

| It ended | In the zoo after |
|---|---|
| Nobody hurt, no shot fired, every animal home | The bill (the keepers' $0.05M at best). The pen is shut an hour. "Rook is in the papers": 8% more guests, gone in a day |
| Somebody hurt, or an animal shot | The bill. The pen stands broken, its board askew, till its keepers mend it. 5% of all guests stay away for each one hurt, 30% at most, back within two days, and the line under the calendar says why |
| An animal dead or gone | The same, and a new one with another name in its pen |
| The park cleared | It is empty when the chair turns back, and fills again |

**When.** The first comes on the day after the keepers do, at an hour of its own in each zoo, never before two and a half
minutes of play. After that an escape can come once four minutes have been played since the last was over. They are the
player's minutes, not the zoo's clock, so somebody who plays at the fastest speed meets no more of them. From then on each
half hour has a chance, larger the higher THREAT stands.

**Which.** The first is one quiet animal that keepers lead home. Then each kind the zoo has the animals for comes once
before any comes twice, two next in line in either order: a hunter, a runner, a pair, one in the rain (it rains in the
builder too), two at once. No kind follows itself. A zoo with nothing that hunts has the quiet one in the rain and two quiet
ones far apart. The pen is drawn by its own chance to break out, so a hungry animal is twice as likely.

**THREAT.** The owner's meter: "The game will lie to you and give you a threat meter but in reality the threat is basically
minimal!" Four players could not say what it promised. It now reads the pens' real chances added up, and nothing just after
an escape, so it is how near the next one is. A click names the likeliest animal and why ("Likeliest to get out next: Rook.
A hungry one tries the fence."), and an electric fence can be bought on that animal's card. It speaks of the small thing
only. That it is no word about the big one is the lie he asked for.

When an escape is due is asked by the page (`dueEscape`, `src/core/running/escapes.ts`), since no rule knows how long
somebody has played; what comes is written in the log with its result, so the same log still gives the same zoo.

## 2. What is in hand, and what is clicked

- **Under the ground of what is in hand** stand its rules in a few words: the click's price whole and what it brings a day,
  "Keepers can feed it here" or "No keeper gets here: it would go hungry", what its guests would see, whose view it spoils,
  whom a yard feeds, that a second of a kind draws half. Where it cannot go: why, and what would do ("No room for keepers at
  its back. Turn it.").
- **The labels add up.** The prices on the path and the lane were summed over the park as it stood before the click, and were
  off in 419 of 1,842 placements tried, by up to $2.5M (whole-1: "$1.8M" shown, $4.0M gone). They are the rules' own now.
- **The works a platform sees** are crossed out in red on the ground when its pen is clicked, and while the assistant speaks
  of it, as they always were with a pen in hand.
- **An animal clicked is looked at.** A window in its card shows it living in its pen; under it what it is about, who is at
  its rail, what one of them says; its name, its coats. A click on the window takes the view in to it and stays with it; Esc
  brings the view back.
- **It lives.** It grazes, drinks at its pool, rests by its trees, comes over when a crowd stands at its platform and calls to
  them (they wave, and take pictures), runs to its rack when the keepers bring the feed, walks up and down its back fence
  when nobody does, sleeps at night. No rule reads any of it (`src/game/running/life.ts`).

## 3. The closing year

His script stands: the news, the lobbyists, "no dice", "nothing great", the island six months later. Each month's dawn now
brings one offer, open till the month is out:

| Offer | What it asks |
|---|---|
| DinoTopia sells an animal at half its price | Is there room, and will it earn what it costs before we go? |
| A ranch pays half as much again as it cost for the animal the player has done most with | Money, or the one with the name and the coat |
| A film crew wants one platform for the month, $2M | Its guests now, for 40% more to see the star after |
| Buses from the city, $2M | A third more guests, and THREAT up with them |

Once the island is named: go now, stay while 15% fewer come each month, or tell the town goodbye: 60% more that month and 35%
fewer each month after it. It can be said once, in a month of the player's choosing.

**Care is worth more than waiting.** An animal nobody feeds costs $0.4M a day for the vet, what a missed ask had been lent is
wanted back, and the letter after a missed ask brings 30% of its money (it was 50%).

## 4. Measured

MEASURES

## 5. Played by hand

HAND

## 6. What went

- `?desk=1`, the response screen's prototype: its screen, its rules (`src/core/desk`), its words and its tool.
- `?desk=2`, the control screen from the day by the button, and what `day.ts`, `fbFlow.ts` and `fbGame.ts` carried for both.
- `TakesEscape` (`src/game/running/escape.ts`): one screen takes an escape, so nothing stands between.
- The siren's card in the running zoo. The plain address keeps it until the running day takes its place.
- `routePriceM`, which priced a route a second time and wrongly.

## 7. Not done, or not known

NOTDONE
