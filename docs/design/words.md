# Words and pictures nothing explains

Addendum 16 (5), R144 (3). The table is `src/core/data/words.ts`: 35 first-half rows (15 words, 20 pictures) and 8 night rows. The check is `tools/words.test.ts`. Nine scripted walks (3 players, seeds 1 to 3) play the six rounds, the Ice Age, the night as the test door ends it, the morning, the bell and the open park. The eye (`src/core/view/shown.ts`) reads each frame. Today 21 first-half rows fail: 8 words, 13 pictures. 10 pass. 4 never appear in a walk.

**How I judged.** A word is coined when a stranger could not say what it means here. A picture counts when it stands for a rule. Left out: *keeper yard* (plain, and its line says what it does), *front* (a pen's front, used plainly; the Turn picture shows it), *Stun / Lethal* (plain; the siren's card is counted instead). Every other word on screen is judged plain in `WORDS_JUDGED`, so a new word fails until someone judges it.

## Fails, worst first

1. **scene, its banner, its kinds** (the headline: letter, note, advisor's "a scene of the Cretaceous", banner). Nothing says what a scene is. Stranger I lost 25 min. N never built one; it saw a "GENTLE 3/3" banner only after the night. The banner says GENTLE where the letter says "grazer". *Mend:* drop the word (R144). Say the owner's line as written at the first pen placed near another. The banner becomes the tower. Name the kind plainly: "three meat-eaters".
   The marks (Addendum 17), judged where they show: *hunter* plain; *grazer* half (say "plant-eaters"); *colossal* plain; *large* half (the cut-off is the game's); *Jurassic* and *Cretaceous* no, because no screen gives an animal's period.
2. **the hand's red line and cross** (Series B). Never labelled. Stranger I saw seven on one frame (094) and lost about 15 min. N read them as "lane crosses" until Rook lost a star. *Mend, first red line:* "Red line: those works would spoil the view."
3. **unspoilt, the crossed eye** (Series B). The letter says "unspoilt" first. The eye hangs under the owner's raptor line before "guests see the works". Stranger G read the eye as "unfed". N met the eye's rule only after lifting the pen, and saw the investors stamp MET with three views spoilt. *Mend:* letter "Keep the keepers' works out of guests' sight."; name the eye before the raptor line.
4. **the siren's card** (Series A, first breakout). A bell, a name, Stun, Lethal. G and I never learned what happened or why. *Mend:* "Bramble's out. Stun puts it back. Hungry ones get out more."
5. **gold stars, empty sockets** (Seed, the first hand). "Is fed ★★" comes only in Series A. A new pen never earns its first star later. I: "not sure what the 1 star means". *Mend, first pen:* "Seen ★. Fed and a clear view earn the other two."
6. **columns, the gold wash** (a near miss, Series B on). "2 more columns are ours for the day". Stranger I never found them. *Mend:* "the land washed gold is ours today".
7. **the purple glow** (from Seed). G never learned it. I took it for the lab's land. Any line about who sits there risks the surprise. *Mend:* ask the owner. Otherwise say nothing until the control room stands.
8. **mend, broken, the hammer** (a cut at the bell). The morning goes straight to the last card, so its line never comes. Boards, hammers and "Mended:" go unexplained. *Mend (builder):* say the morning's line on the open park's first frame too.
9. **the last card's row of seals** (IPO). Met or missed only shows on hover. L read them as "stages/patrons". *Mend:* "met" or "missed" under each.
10. **the bell** (IPO: "turn to mend comes after the bell"; the first screen's "After the bell."). *Mend:* "after day 12".
11. **the float** (IPO letter, last card). *Mend:* "Fill the park before the share sale." and "The shares are sold."
12. **lane, the brown lane, in Seed.** The lab's one lane cell is drawn, and its ticket reads LANE HERE a round before "Brown lanes are for keepers". *Mend:* lay it in Series A, or ticket it TAKEN.
13. **the gold line** (Series A, a yard in hand). I read it right. *Mend:* the bowl's line ends "the gold line shows whom it feeds."
14. **the lit ground and the gold square** (Seed). G never learned the two tints. *Mend:* the need's line: "the gold square is a good spot."

## Pass

The works, a certified armoury, the Act, Mammoth ground, the bowl, a station's reach, the control room's ring, the section stamps, the stake and the wreath. Each one's advisor line or letter comes at the moment it first matters. Not shown in any walk: *tame* (not built), *Kept* (the screen says "fed"), the closed eye (no walk leaves a pen unseen) and the round names (first screen only: see holes).

## The night's rows (no first-half screen shows them; checked)

- Introduced: *the relay* (the E keycap on its lever, held), *the flare* (the F keycap) and *the map* (the M keycap).
- Half: *the detail* (the claw takes the first face). G and L still did not know who the six were.
- Not introduced: the map's number (M), *the H* (K, M), *the cull* and "drew the headline home" (L), and NOBODY LEFT's restart (M).

## Holes: text the check cannot see

- The advisor's choice among lines lives in `fbScreen.ts` draw, which needs the DOM. The eye copies its order. `fbScreen`'s own words ("BY DAY", "of") are copied the same way.
- The first screen of a saved run (`main.ts`: "Series A, day 3 … After the bell.").
- Words painted in the art: the gate's CALDERA, LAB, SECURITY, STAFF ONLY, the banner's "3/3".
- Hover-only titles and aria labels. The eye reads tile and seal titles only.
- The plan's pictures come from the core's values, not from `fbScene`'s entities (they need Vite).
- Strings no walk reaches: "none count until the park meets the Act", the closed eye's lines, "is seen ★", "Mark out N more parts", the mammoths' card, a certified station's card, and refusals no scripted click meets (TOO CLOSE, NOT YET, JOIN A STAKE, 8 LETTERS MAX). The check also reads only the tickets at the click's own turn.
