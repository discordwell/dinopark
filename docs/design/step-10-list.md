# What step 10 deletes

07's step 10 flips `ISLAND_REPLACES_ROUNDS_4_TO_6` in `src/game/main.ts`. Rounds 4 to 6 are the licence (the Ministry,
`ROUNDS[3]`), the headline (the Tourist Board, `ROUNDS[4]`) and the IPO (the underwriters, `ROUNDS[5]`). The list
was written by the builder lane on 2026-12-19 at lane/builder, from greps of `src` and `tools`. Three marks are used:

- **goes**: delete it when the switch flips.
- **moves first**: the island must carry it before the switch flips.
- **stays**: the three test parks or the night still read it (07: "the night as built stays playable at every step").

## Screens

1. **The licence's round in the builder.** It goes.
   - The Ministry's letter and its `LETTER_NOTE` (`fbWords.ts` `LETTER.ministry`; `fbScreen.ts`; `shown.ts`).
   - The Act's sections s4, s7, s9, s11 and s14 on the letter, their stamps, `SHUT_LINE`, `SHUT_TICKET`,
     `WEAPONS_TICKET`, `NO_STATION_SPOT`, `ARMOURY_WHERE` and `ARMOURY_WORD` (`fbWords.ts`; `fbView.ts`
     `shutOf` and its ticket; `frontback/rules.ts` `readPark` sections; `frontback/view.ts` "counts nothing while the Act
     is breached").
   - The station, control room and shelter on the palette (`FB_BUILDING.station/control/shelter.round: 3`), the reach
     wash (blue or red paths) and the s.14 ring (`fbScene.ts`, `fbScreen.ts`), and certifying an armoury (`ARMOURY`,
     `actions.ts` `certify`).
   - Open question, not the lane's to settle: 07 §17 item 1 says a player who waits at the zoo builds under the Act.
     The closure year as built takes every tool away, so nothing of the Act can be reached there. If the closure year
     gets its tools back, the Act's screens move to the closure year rather than going.
2. **The headline's round in the builder.** It goes.
   - The Tourist Board's letter (`LETTER.tourism`).
   - The T. rex on the zoo's palette (`FB_SPECIES.tyrannosaurus.round: 4`) and s.9's electric-fence rule on it.
   - The `underwhelmed` beat in the zoo (`fbView.ts` `ownerMoment`, `fbScreen.ts` `ownerBeatSeconds`). It moves first:
     see the owner's words below.
3. **The IPO's round in the builder.** It goes.
   - The underwriters' letter (`LETTER.underwriters`) and the largest parcel (`ROUNDS[5].maxX`, `BRIDGE.columns` past
     round 3).
   - The Ice Age on the zoo's site: `ICE_AGE_LETTER`, `ICE_AGE_PART`, the survey stakes, `STAKE_NO_ROOM`,
     `projectOpens`, `onLastDay`, and the cut at part N on an `FbPark` (`frontback/iceAge.ts`, `fbFlow.ts`).
   - The mammoths landed (`LANDED_CARD`, `HERD_NAME`, `MAMMOTHS`, the steppe in `fbScene.ts`).
   - The open park after the bell (`OPEN_STRIP`, `OPEN_FIRST`, `OPEN_RUN_LEFT`, `OPEN_DAY`) and the last card ("The
     float is done", `LAST_CARD`, `LAST_NIGHT`, the row of seals). 07 deletes the open park at step 11. Once the switch
     flips, the plain address no longer reaches it.
4. **The night on the player's own zoo, and its morning after on the zoo.** These leave the plain address.
   - `main.ts` path: the builder, `nightOf`, `createApp` and `flowMorning`.
   - The saves `dinopark.builder` (fbSaving's run) and `dinopark.run`.
   - `MORNING_LINE`, `MEND_NOW`, `MENDS_IN`, `MENDED_NOW`, `MEND_BOWL`, `MEND_PATH`, `BROKEN_LABEL`, `LOST_LINE` and
     `LOST_AT_CUT`, with the hammer, the wreath and the flag.
   - These stay for the test door's three parks (`?park=…&attack=…`, then N). `morning.ts` `morningAfter(FbPark)`,
     `nightReportOf` and `cut.ts` stay with them.
5. **`main.ts` itself.** The six rounds' branch goes. The switch goes with it, together with
   `src/game/app/plainAddress.test.ts`'s two lines that hold it false. `?day=island` becomes the plain address, and
   the test page's "The zoo, the move, the island" row goes.

## Words

- In `src/core/view/fbWords.ts`, these go:
  - the letters `LETTER.ministry`, `LETTER.tourism` and `LETTER.underwriters`;
  - `SHUT_LINE`, `SHUT_TICKET`, `WEAPONS_TICKET`, `NO_STATION_SPOT`, `ARMOURY_WHERE` and `ARMOURY_WORD`;
  - `ICE_AGE_LETTER`, `ICE_AGE_PART` and `STAKE_NO_ROOM`;
  - `OPEN_STRIP`, `OPEN_FIRST`, `OPEN_RUN_LEFT`, `OPEN_DAY`, `HERD_NAME`, `LANDED_CARD`, `LAST_CARD` and `LAST_NIGHT`.
- The morning words in item 4 stay for the test door. `THE_MORNING_AFTER` and `AFTER_THE_BELL` also stay: they are
  `whereBuilt`'s Continue line for a saved morning.
- In `src/core/data/words.ts` `COINED`, the rounds 3 to 5 entries go: float, certify, act, ice-age, tame, reach,
  shelter-ring, section-stamp, plot, wreath and seals-row.
  - bell and mend stay, because the island has a bell and a morning.
  - hammer stays with the test door's morning.
  - Each removed entry's words leave `WORDS_JUDGED` only once no other line on a screen uses them. `tools/words.test.ts`
    will say which.
- In `SECTIONS` (`src/core/data/frontBack.ts`), s4, s9, s11 and s14 go with the Act. s7's text goes with them, but
  `REGULATION.sentence` stays (see the owner's words below).

## Tests

These go with the rounds:

- `src/core/view/fbView.test.ts`:
  - "the palette at the licence and the headline";
  - "s.11 shut with the weapons out of reach";
  - "s.9 in the tyrannosaur's letter";
  - "the Ice Age's part in hand";
  - "says where the armoury is certified";
  - the Act's shut cases (lines 450 to 470);
  - "counts s.11's weapons on the large predator's ghost";
  - the two "Underwhelmed?" cases, which move to the island's T. rex.
- `src/core/view/fbFlow.test.ts`:
  - "ends at the click that stakes the part";
  - "the IPO's number met before its bell";
  - "stakes the rest of the Ice Age in the open park and lands the mammoths";
  - "after a cut at the bell, the morning is the last card".
  - The rest of "the morning after (round fourteen)" stays for the test door's morning.
- `src/core/frontback/frontback.test.ts`: "the Act (04 6)", except its s.7 sentence check, which moves to the night's
  regulation sign. Also "the headline and the advisor agree" (core rule 31).
- `src/core/frontback/view.test.ts`: "counts nothing while the Act is breached".
- `src/core/frontback/iceAge.test.ts`: whatever plays the project in the IPO round. `referenceParks.ts` still reads
  `nextPart` and `stakeCorners` for the test door's B, so those parts and their tests stay.
- `src/game/builder/fbScene.test.ts`: "the stake on the plan" and "the mammoths landed, as art/mammoth draws them".
- `src/core/view/fbSounds.test.ts`: "sounds the Ice Age staked, an armoury certified…" and "sounds the mammoths once".
- `src/core/view/fbWords.test.ts`: the Ice Age stake words, the Act's breached-day words, and the IPO's "2 more
  columns".
- `src/core/island/fromRounds.test.ts` stays: it proves that a save made in rounds 4 to 6 opens at the lease.
- `src/core/testing/referenceParks.test.ts` "checks each saved park against the one the rounds build today, while
  they still can". Its comparison half goes, because the rounds that built the parks go. The saved parks stay.

## Tools

- These play the six rounds to the cut and go, or are rewritten onto the island day:
  - `tools/save-check.ts`, parts 1, 3 and 3b. They become the island day's joints, which
    `tools/first-half-check.ts --island` drives today.
  - `tools/first-half-check.ts`'s plain-address run (`ICE_AGE_LETTER`, `MORNING_LINE`, `LAST_CARD`). Its `--island`
    run becomes the default.
  - `tools/play-node.ts` batch ("the game as the site plays it").
  - The rounds' measurement tools: `tools/core-table.ts`, `core-zoo.ts`, `core-project.ts`, `core-nights.ts`,
    `core-mend.ts`, `core-morning.ts`, `morning-bell.ts`, `core-land-reserve.ts` and `scripted-ends.ts`.
- These stay, because they read the saved test parks:
  - `tools/test-door-proof.ts`, `reference-parks.ts`, `cut-freeze.ts`, `morning-frames.ts` and the `night-*` and
    `pack-*` tools.
  - `tools/core-cut.ts`, `core-owned.ts` and `reference-parks-save.ts`. Each of these three needs a check that it
    does not rebuild a park through `parkAtRound` past round 3.
- `tools/tower-check.ts` stays (Series B, round 3).

## Must move to the island before the switch flips

1. **A save made in rounds 4 to 6** (07 step 10's last sentence). Moved in round 24: with no island-day run of its
   own, the island day reads the six rounds' run (`src/game/app/fromSixRounds.ts` on core's `islandAtTheLease`). A run
   in rounds 4 to 6 opens on the island's landing at the lease with the zoo it holds, and the landing says the owner's
   resorts line. A run in rounds 1 to 3 plays on where it stands. A run at or past the cut is left to the six rounds.
   The test page copies the save; the plain address, once switched, moves it.
2. **The island's own night and morning.** Joined in round 24: the cut (`IslandStart.onCut`), on `?day=island` and
   on `?island=1`, passes the screen to the night over the island with no card and no line, as the zoo's breach does
   (R185, round 25; `ISLAND_CUT.card` in moveWords.ts puts round 24's card back). The night's card names where each man
   fell by the island's places. The morning opens on a card that says what ended the day (the Ice Age's last part, or
   the investors' date), that it is the morning after, how the night ended, who fell and the animals lost, then the
   island on its morning (`IslandStart.morning`). `?island=1&nonight=1` (the checks') stops on the day's last frame
   with "The day is over." The stand-ins that remain (each asked of its lane in round 25, step 5):
   - The level is the 2×2 block round the landing (core's `islandNight`), not 07 section 11's built zones and their
     ring. Waits for gameplay's round twenty-two (the site's size in the level).
   - The way out is 05's helicopter pad at the shelter, and the card says so. The plane is in the level's data only
     (`BreachLevel.plane`). Waits for gameplay (the plane's blockers) and look (the plane drawn). The run for the town
     is not in the night. Waits for gameplay.
   - The night adds the zoo's regulation stations the block lacks (`cutAt`'s `supplyPark`). Waits for gameplay and core.
   - The night opens in 05's dome, which stands as the island's control room in the landing zone.
3. **The T. rex and the `underwhelmed` beat** on the island's screen (07 step 10, "the T. rex").
4. **The station regulation sign** (s.7) in the night as built. It stays as is, and nothing has to move.

## The owner's worded details in this area, and where each lives after step 10

- **`REGULATION.sentence`** ("Regulations require a security station located within 500m of all public areas.",
  2026-12-16, `src/core/data/regulation.ts`).
  - Today it shows as s.7 in the licence's letter (`SECTIONS.s7`, `frontBack.ts` line 218, its own dated comment).
  - It also shows on the night's station sign (`src/assets/props/regulation.ts`) and in the brochure's lettering.
  - After step 10 it lives in `regulation.ts` and on the night's sign. `SECTIONS.s7`'s comment goes with the Act.
- **`OWNER_LINES.underwhelmed`** ("“Underwhelmed? That’s apex predators for you.”", 2026-12-17,
  `src/core/data/advisor.ts`).
  - Today it is said when the zoo's first T. rex arrives.
  - After step 10 it lives in the same table, said by the island's screen when the island's first T. rex lands. It
    moves first.
- **The Ice Age's quote** ("…they're deep into the weeds in the game and suddenly they're forced into first-person",
  `ICE_AGE`'s comment, `frontBack.ts` line 292).
  - It moves to the island's Ice Age on a high zone (`ISLAND_ICE` in `src/core/data/island.ts`).
  - `ICE_AGE` stays only as far as the test door's B reads it.
- **`GROUND_NAMES`** ("a Raptor Safari where there are large open spaces", 2026-12-19, `frontBack.ts` line 368). It
  stays with `LATE_PARK` on the saved test parks, and the island's safari zones read their own table.
- **The two plots, the tower, the size words and the threat meter's lie** (2026-12-19, `frontBack.ts` lines 25, 86,
  119 and 256; `threat.ts`). All four belong to rounds 1 to 3 and stay.
- **The move's lines** (`src/core/data/theMove.ts`, `src/game/move/moveWords.ts`, 2026-12-19). They stay.
- **The test door** ("Trigger the attack early", 2026-12-18, `testDoor.ts`, `testing/cut.ts`). It stays.
