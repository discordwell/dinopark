# The island screen, round two: open land

Taken by `node tools/island-zone-shots.ts --out=docs/play/island-screen-2` on dinopark-w2 (software rendering), seed 6,
`?island=1&seed=6&headless=1`, 1280x800. The clock is driven by the page's hooks, so each frame is the screen as it
stands at that moment of play, not a mock-up.

## Before section 21

- `00-first-picture`: the first picture (R163 (5)). It is close enough to read the hotel, the plane and the nine pens'
  names. The owner's line is shown, and the wheel is shown in the corner until it is first used.
- `00a-crate-opening`: three crates dropped and opened. Each lid stands open, each pen is named, and the three −$1M
  costs stand one under another.
- `08-letter-met`: the council's letter met. The seal is stamped, "Month 0: 34 of 30. Done." is shown, and the grant
  "+$12M" rises under the cash. It holds for `ISLAND_LOOK.metSeconds`, then:
- `08b-next-letter`: the Tourist Board's letter takes its place. The top bar is never empty.

## Section 21's eight frames, by number

1. `01-the-map`, `01b-not-next-to-ours`, `01c-the-town`: our zones are washed warm and solid-edged, wild zones are
   dashed. The hover says "Scrub $4M", "Ours" or "Town". A zone not touching ours, and the town, are refused with
   their reason.
2. `02a-land-held`, `02-taking-it`: the first click holds the land and pins "Scrub $4M / Click again to buy" where the
   click was (R163 (1)). The second click buys it: −$4M rises, and the switch opens inside the zone's diamond with
   Locked lit and "Tours −$4M +$0M a month" and the rest.
3. `03-stocking`: a dozen gallimimus dropped. Twelve heads are on the sign, the switch's pay changes (Tours
   "+$2.7M a month") and −$12M rises.
4. `04-switch-hover`, `04b-tours-set`, `04c-month-end-chip`: hovering Tours shows "Builds a track / 40 wanted, 40 beds"
   over its button. The top bar's count is dashed at what it would be, and so is the chip's new number. Tours is then
   set: the track is laid. At the month's end the chip shows "Security 2" and the build bar fills: "Station +3 $8M",
   "Fence +2 $4M", "Guest shelter +1 $3M", "Resort $12M".
5. `05a-raptors-dropped`, `05-raptors-too-soon`, `05b-keep-set`: six raptors are dropped too soon. The prey arrow turns
   down, raptor heads turn red, the chip falls to 0, and "Keep off − +" appears with the suggestion "3" beside it.
   The keep is then set at the suggestion: the arrows turn down on both kinds.
6. `06-hunt-hover`, `06b-hunt-set`: Hunt's hover shows guests against beds. With Hunt set, the track stays and the
   switch prices change.
7. `07-two-zones`, `07b-two-zones-far`, `07c-far-signs`: a second zone is taken on the beach and set to Roam. Each
   zone's sign and switch stay inside its own diamond. At far zoom the signs are compact, with the setting's pin.
8. `08c-tourist-board-date`: the Tourist Board's date is missed. The bridge's line "Month 12: 39 of 100. 2 more months,
   and $10M." is shown, and the top bar's date moves to month 14. It never shows a date that has passed.

## A stranger's pass over the frames

Read cold, as someone who has not played: only what the pictures say.

**Which land would I buy next, and why?** Land next to my land. The hover gives every wild zone's price ("Scrub $4M")
and the assistant says "Far from town it's dirt cheap". So I would take a cheap zone next to ours, then a grass or
forest one for the herd, because the field line says land feeds more. Nothing on the map says what a zone would *add*
before I buy it (grass against scrub for the herd, or a coast for the guest escape). I choose by price and by
neighbour only.

**What do the four buttons do, and what does each cost?** Locked, Tours, Roam and Hunt each show their price now and
their pay a month ("Tours −$4M +$2.7M a month"). The lit one shows no price. Hovering one says what it builds ("Builds a
track") and how many guests would come against the beds. Locked is clearly "nothing happens". Roam and Hunt I learn
only from their icons and pay. Hunt reads "+$0M a month" until there is something to shoot, which is the honest
warning.

**How many raptors are in that zone, and is it going well?** The sign counts heads in rows of six: at `05` there are
six raptor heads, three of them red, and the prey row has an arrow pointing down. The chip says Security 0. So no, it
is not going well: the raptors are eating faster than the prey breed, and the red heads are the ones that will starve.
After the keep (`05b`) both arrows point down, and the red is gone a month later (`check:island` part 2, month 3:
9 prey, 3 raptors, 0 red).

**Is 3 a good number?** For the keep, yes: the "3" beside the keep is the suggestion, and the button for it sets the
keep there. For the chip, "Security 0" against the assistant's "People are most comfortable between 3 and 7" says 0
is too low and 2 is a little low. Without that line, a bare number from 0 to 10 would not say which way is good.
