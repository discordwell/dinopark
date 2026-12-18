# Round eleven: Astra's pens on the plan

Eight frames at 1440x900, each before and after. `-before` is lane/builder 2127555b (main 95e8d4ce
with art/day-pens merged but not placed: its habitats show, its animals, plaques and decks do not);
`-after` is lane/builder e5a64eed. Taken with `.audit/drive/frames12.sh before|after` from the same
saved states (careful seed 1 at Series A's middle; the same park's second operating day; the
thrill-seeker's at Series A's middle) and the same pointer moves, the pointer resting at the top
right.

| Frame | What it shows |
|---|---|
| 01-series-a-opening | Series A, four pens, the view as the game opens it |
| 02-series-a-far | The same, two wheel notches out |
| 03-series-a-near | The same, three notches in |
| 04-day-two-opening | The second operating day running, the view as the console opens it |
| 05-day-two-far | The same, two notches out |
| 06-day-two-near | The same, back and three notches in (the day had ended by then: no guests) |
| 07-thrill-opening | The thrill-seeker's park (a tyrannosaur behind glass) at the opening view |
| 08-thrill-near | The same, three notches in |

## What changed (packet "Inside the fence")

- **Animals at their display size by day** (`penDisplay` in place of the old `grown`): from about 1.5 to
  24 times life size by species as the view widens, never past the fence, in profile along the
  long sections, one walking cadence per species whatever the zoom, and the far zoom's simplified
  variant 81 at 135 m half-height and beyond. Before, the stegosaurus in 01 is a purple sliver
  and the dilophosaurus a fleck; after, both read as animals at every zoom. The night keeps true
  scale: it never comes through the plan.
- **The painted plaque in place of the floating names, and the closed-eye pennant in place of the
  red glyph** (`penPlaque`): each gate carries the species in profile and its two-digit number,
  and a gold pennant hangs under it while no viewing point sees the animal (pens 02, 03 and 04 in
  01-after; none on demo day, none on the paper map). The species names that rode over each
  animal and the red crossed eye in the pen's corner are gone.
- **Deck food by diet**: a deck facing a plant-eater holds browse, one facing a hunter a haunch.
- **Guests at the deck's rail** (`deckPlace`): while the day runs, up to four of the guests stopped
  beside a deck stand on it.
- **Moving shadows by variant**: the animals' shadow pass is rebuilt when an animal turns to its far
  variant or a gate's plaque changes.

Seen while taking these, and fixed in b0d2c7ae: the day's number "$15 of the year's takings" (04,
05) now reads "$15.2M of the year's takings".
