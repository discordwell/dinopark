# First half, played cold (stranger g), 2026-12-18

## Verdict

1. **Did I know what the game wanted?** Mostly. Of the ten answers, 6 were confident and right (Q1, Q2, Q3, Q5, Q7, Q9), 1 confident and wrong (Q6: I read Juniper's red flag as "unfed"; it was Bramble that was hungry), 3 guesses (Q4 what had just happened at the end of day 1, Q8 the Bramble alarm, Q10 the tunnel). Every wrong or guessed answer came from something that happened without my doing it: a day's end, a track I did not build, an alarm, the change.
2. **The game in one sentence, to a friend:** "You build dinosaur pens for three bosses in turn, each wants a number of guests and one more thing, and then out of nowhere it turns into a first-person horror chase in the dark."
3. **The two kinds of path:** beige dashed = guests, from the gate to a pen's stand at the front, priced by length; red-brown or dark = keepers, from a keeper yard (or the lab) to a pen's gate-house at the back. I learned the beige one from the price tag that appeared when I rotated the first ghost (013) and the keeper one from the keeper-yard ghost (030), with the man's word "lane". The lab's own dark track appeared by itself after day 1 (024) and nothing ever explained it.
4. **A pen's sign:** name, one to three stars, and one want-icon. The teal empty bowl meant hungry; I learned that from the man's sentence, not the icon. The red flag with a slashed eye I misread as "unfed" for a round and later guessed meant "view spoilt", when the investors' strip said "unspoilt view". I never acted on a sign. I acted on the man's sentences and the +N on the ghost.
5. **Decisions that felt like mine:** which way to turn each pen (price tags and stars changed with each turn; the river turn for the diplodocus, 2★ +196, was a real trade, 041), Stun or Lethal, and which dinosaur to buy (the game always named one; I followed it). I never felt near failing: 128/100 and 504/440, money to spare.
6. **Lost and waiting:** L 2 min 45 s (10%): 2 min 15 s trying to pan with the keys (044), 30 s at the start of the tunnel being "CAUGHT" before I pressed anything (070). W about 2 min 30 s (9%): day 1, day 2 before the alarm and after the stun, the cut-scene. The play lasted 28 min. My own time to think between frames counts in the 28 min, so for a quicker person both shares would be larger.
7. **Words:** about 190 read in the whole play. I could have done without the man's first line ("What, you thought we could clone dinosaurs...", 27 words, no instruction), the second "To work" card for each party (it repeats the strip), and "TAKEN". I missed words where there were none: what the red flag means, what happened to Bramble, what "your detail" is.
8. **Three best:** the first pen bursting into a lush habitat with a big triceratops (016); turning the diplodocus pen and seeing stars, guests and two prices change together (038-041); the finished park with the river path, umbrellas and banners (055). **Three worst:** day 1 ending in seconds with the next party's strip already up before the verdict (024); the key-pan throwing the view out to sea (044); the sudden jump to a dark chase and being caught before I touched a key (068, 070).
9. **Five changes, most first:** (1) When a want-icon first appears on a sign, tell me in a word what it is and what fixes it ("View spoilt: guests can see the keeper lane"). (2) Let me see a day end in order: this party's verdict, then the next party's letter, then the strip; never the strip first. (3) Show the lab's track being laid after day 1 and say what it is for, and show a "fed" mark on a fed pen instead of only taking the bowl away. (4) Prepare the change: an alarm that says what happened ("Bramble is pushing the fence"), a sign in the park that something is wrong, and a calm first second in the dark before anything can catch me. (5) A tap of a pan key should move the view a little, not throw it to the edge of the map.
10. **A third round?** Yes, of the builder: the investors' "unspoilt view" goal (1040 guests by day 4) was the first one where the sign and the goal finally met, and the game took it away before I could try. The dark chase I would play again only once I knew why I was in it.

Build: `main` at 428475f9 (the redesigned builder, live since 49afbc7c), `pnpm -s build`, `vite preview`, played through `tools/proof/hand.ts` in a 1280x800 headless Chromium on a machine with no GPU (1.3 to 3.7 frames a second). Before the verdict below was committed I had read only the header comment of `tools/proof/hand.ts`. Nothing else in the repository, no asks file, no earlier report.

Play: 10:30:40 (first screen) to 10:58:50 UTC, 28 minutes. The builder took 26 minutes, two days run. Then the screen changed into a first-person escape, and I played two minutes of that and stopped as the brief says.

## The ten answers

Each: what I was trying to do; how I knew; what I expected the next click to do; whether it did.

- **Q1** (10:30:40, before the first click, 001). Bring 100 guests by day 2. The card's words, "100", "BY DAY 2". "To work" would close the card and let me build. It did.
- **Q2** (10:34:00, after Bramble, 016). Get from 68 to 100. Strip "68 / 100", the man's "A stegosaurus would pull them in", the lit Stegosaurus card. A second pen of about +60 would take me past 100. It did: 128.
- **Q3** (10:35:50, before day 1, 022). Run day 1 and watch guests come. Strip 128/100, the orange button, "That should do. Run the day." Time would pass with guests on the path, then a summary. Half: the day was over in about 30 s, and what came first was the next party's strip, not a summary.
- **Q4** (10:36:30, day 1 over, 024). Work out what just happened. Only before and after: strip changed to a new party, money 6.2 to 41.1, a track I did not build. Expected a summary of day 1. It came (the MET card), after the next party had already been announced.
- **Q5** (10:36:45, first verdict, 025). Read my result: founders' goal met. The MET stamp, 128 / 100. "To work" would take me to the next job, feeding, probably through the new track. It gave me the next party's letter first, then the builder.
- **Q6** (10:37:10, second party's letter, 026). Feed every animal and reach 440 guests by day 3. The card's sentence and "440"; Juniper's red flag, which I read as "Juniper is unfed". I expected to have to connect the track to Juniper. Wrong: the man said Bramble was the hungry one, and the red flag was something else.
- **Q7** (10:34:45, first refusal I had to think about, 019; TAKEN and BACK BLOCKED came earlier on hover and explained themselves). Place the stegosaurus pen. "✕ TOO CLOSE" over the stand, the pen touching Bramble's. Moving one plot away would turn it green. It did.
- **Q8** (10:51:15, first alarm, 058). Deal with Bramble, who I guessed had broken out. The bell, the red edge, "Stun" and "Lethal" with prices; nothing said "escaped". Stun would put Bramble back. It did, as far as I could see. I still do not know what happened or why.
- **Q9** (10:50:00, before the last day I ran, day 2, 055). Pass 440 with everyone fed. Strip 504 / 440, no hungry bowl on any sign, "That should do." Run would end with a MET. It did, through an alarm I did not expect.
- **Q10** (10:58:50, last screen, 073). Run down a tunnel and shut a door before "the pack" catches me, and keep my "detail" of six alive. Only the captions and the "x/6 ALIVE" counter. I do not know who these six are, why I am in a tunnel, or what my park has to do with it. Holding Shift+W would bring me to the door again. I stopped there.

## Timeline

Times are the wall clock of each frame file (`date -u -r NNN.jpg`). Frames named here are in this folder.

| time | frame | what I saw / did | what I took it to mean (later: right or wrong) |
|---|---|---|---|
| 10:30:40 | 001 | Card "The lab's founders / Bring guests to see our animals." people icon **100**, calendar "BY DAY **2**", button "To work ▸". Island, gate "CALDERA RESERVE", a LAB / HATCHERY in a glowing purple hexagon, a small round portrait of a man in glasses at the bottom. | 100 guests by day 2. Purple = mine/selected. Man = advisor. (Right; I never learned what the purple hexagon is for.) |
| | | **Q1** below | |
| 10:31:10 | 003 | Card shrinks to the **strip at the top**: badge, sentence, "0 / 100", "BY DAY 2". Left: Gallimimus $6.0M, Stegosaurus $8.0M, Triceratops $10.0M (Triceratops lit yellow). Right: "$25.0M", "Run the day 1". Man: "What, you thought we could clone dinosaurs with zero idea of what we're doing? ..." | Strip = my goal and progress (right). Yellow card = the game's suggestion (right: the man later names the lit one each time). The man's first line is flavour; tells me nothing to do. |
| 10:31:43 | | Hover a dino card: yellow border, no tooltip. Hover the map: nothing. | No way to learn what a dino gives before picking it. |
| 10:32:16 | | Click Triceratops: camera flies to a meadow of big diamond **plots tinted yellow and teal**; a new card under the list with a pen icon and "R". | Plots = where pens go; the two tints mean something I never learned. R = rotate (right). |
| 10:32:29 | 009 | Ghost pen 3x3, white fence, a red-striped **stand** at the corner by the gate, a yellow-black **gate-house** at the far corner. Sign over the stand: one gold star of three, person icon "+68". | +68 guests, 1-star pen (right). |
| 10:32:43 | 010 | On the plaza: brown ghost, "✕ TAKEN". | Clear. |
| 10:32:55 | 011 | Further NE: "✕ BACK BLOCKED". | The gate-house is the pen's back; it hit the cliff (right). |
| 10:33:09-43 | 013, 015 | R four times. +68 and 1 star in every turn. Stand far from gate: a beige dashed **guest path** appears with "$1.8M". Stand by the gate: no tag. | First path: beige = guests, priced by length (right). |
| | | **Decision**: stand by the gate (free) over far stand (+$1.8M) for the same +68. The tag showed it mattered. | |
| 10:33:58 | 016 | Placed. The pen blooms: lush grass, trees, pond, a big triceratops. "68 / 100", $15.0M. **Pen sign**: dino badge, name "BRAMBLE", 1 star, a small teal bowl. Man: "Guests want more. A stegosaurus would pull them in." | Bowl = food (right: it meant hungry). Best moment 1. |
| | | **Q2** below | |
| 10:34:15 | | Hover the sign and the bowl: nothing. | |
| 10:34:41 | 019 | Stegosaurus ghost next to Bramble: "✕ TOO CLOSE". | **Q7** below. |
| 10:35:01-17 | 021 | One plot further: 1 star "+60", path "$1.8M"; R: path "$0.8M". | **Decision**: the $0.8M turn. |
| 10:35:34 | 022 | Placed "JUNIPER". "**128 / 100**", $6.2M; Stego and Tri greyed. Kiosks and umbrellas appear along the path. "Run the day 1" turns orange. Man: "That should do. Run the day." | |
| | | **Q3** below | |
| 10:35:56 | 023 | Run the day 1. Button greys, man falls silent, a few guests on the path. | **W** begins. |
| 10:36:24 | 024 | Day over, and everything changed while I watched for 8 s: strip "The Animal Welfare Board / Keep every animal fed. / **173 / 440** / BY DAY 3", $41.1M, a **dark brown track with yellow-black edges** now runs from the lab round to both pens' back gates (I did not build it), Juniper 2 stars with a **red flag with a slash** on its sign. | Red slash = Juniper unfed (**wrong**). Track: no idea. 173/440: no idea. **Q4** below. |
| 10:36:41 | 025 | Verdict card: founders, "128 / 100", green stamp **MET**, "To work ▸". The strip had already moved on to the next party before this. | **Q5** below. |
| 10:37:08 | 026 | Letter: "The Animal Welfare Board / Keep every animal fed. / 440 / BY DAY 3". | **Q6** below. |
| 10:37:27 | 027 | List grows: Diplodocus $16.0M, Keeper yard $6.0M (lit). Man: "**Bramble is hungry. Put a keeper yard on its lane.**" | Contradicts my reading: Bramble has the teal bowl, Juniper the red flag. Leaned in (crop027-signs.png): bowl = hungry. "Lane" = the dark track, I guessed (right). |
| 10:38:05-37 | 029, 030 | Keeper yard ghost: warehouse, silo, truck. Wrong turn: "✕ DOOR BLOCKED". R: "+51", a thin yellow line from silo into Bramble's pen, a red-brown dashed **lane** to Bramble's back gate, "$0.6M". | Second kind of path: keepers, back of pen, from a yard (right). Fed = +51 guests (right). Here I understood the two paths. |
| 10:38:58 | 031 | Placed. "224 / 440", $34.5M. Bramble 2 stars; its bowl is replaced by the **same red flag** as Juniper. Leaned in (crop031-signs.png): an **eye with a slash**. Man: "Guests want more. A diplodocus would pull them in." | Red flag is not hunger. I could not read it until the investors' strip at 10:54 ("unspoilt view"). |
| 10:39:36 | | Hover the red flag: nothing. Escape drops the selected yard (good). | Click that did nothing: hover. |
| 10:40:06 | 033 | Click Bramble's sign: card "BRAMBLE", 2 of 3 stars, "✥ $1.0M", ×. | Move the pen for $1M (never tried). Nothing about the flag. |
| 10:40:37-41:42 | 035-037 | Diplodocus 4x4 ghost: "✕ TAKEN" three times with nothing visible in the way. | Guessed it touched the dark track; one plot away it went green (right, I think). |
| 10:42:08-43:30 | 038-041 | Four turns at one spot: SE by the woods 2★ +196, path $5.8M, lane $0.4M; SW 1★ +112, $4.2M + $2.1M; NW 1★ +112, $3.6M + $0.9M; NE by the river 2★ +196, $5.6M + $0.1M. | **Decision**: the river turn. The best moment of real choice. Best moment 2. |
| 10:44:07 | 042 | Placed "TANSY". "420 / 440", $12.8M. Path along the river with umbrellas, banners. The lab's track reached Tansy by itself. Man: "...A gallimimus would pull them in." Tansy's sign is off-screen. | |
| 10:44:43-46:26 | 044 | **L**: arrow keys do nothing; holding D or A throws the view to the map's edge (sea) or past the gate; a tap does nothing. | Could not look at my own pen. |
| 10:46:57 | 049 | Mouse drag pans smoothly. **L ends** (2 min 15 s). | |
| 10:48:03 | 051 | Tansy: 2 stars, red flag, no bowl. | All fed, I believed (right, by the verdict). |
| 10:48:39-49:28 | 054 | Gallimimus: "✕ BACK BLOCKED", R: 2★ "+84", stand on the existing path. | **Decision**: Gallimimus ($6M, as the man says) over a second Stegosaurus ($8M). |
| 10:49:59 | 055 | Placed "ROOK". "**504 / 440**", $6.5M. Man: "That should do. Run the day." | Best-looking frame of the park. **Q9** below. |
| 10:50:10 | 056 | Run the day 2. **W** begins. | |
| 10:51:13 | 058 | A red-edged card: bell, triceratops icon, "**Bramble**", "**Stun -$1.7M**", "**Lethal -$4.0M**". Nothing says what happened. | **Q8** below. |
| 10:52:43 | 061 | Dragged to Bramble: the card follows it, its pen gone **brown and bare** with the plot grid showing, Bramble at the west fence, a crowd at its stand. | |
| 10:53:58 | 063 | **Decision**: Stun. Card gone, pen green, Bramble back in the middle. Money unchanged at $6.5M. | Nothing says it is over or why it happened. |
| 10:54:37 | 064 | Day 2 over: strip "**The investors / Give guests an unspoilt view.** / 624 / 1040 / BY DAY 4", $45.5M. ROOK now **3 stars and its red flag gone**. | Red slashed eye = view spoilt (I think; never confirmed). |
| 10:56:01 | 067 | Verdict: Welfare Board, "504 / 440", **MET**. | The verdict shows only guests; nothing about feeding. |
| 10:56:47 | 068 | Clicked "To work ▸". **The screen changed**: dark pixel art, a huge striped clawed dinosaur over a control room, a man in a teal uniform and yellow cap knocked sideways, "YOUR DETAIL 5/6 ALIVE" with six portraits, the first crossed out, "OKAFOR" in red. | No words about what happened. |
| 10:57:05 | 069 | First person: grey round room, red "EXIT" over a white tunnel, two small lights deep inside, a red triangle at my feet. "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN." | |
| 10:57:16 | 070 | Red tint, "CAUGHT. BACK AT THE EXIT SIGN". I had pressed nothing. | **L** (the first 30 s here: I did not know why I was caught). |
| 10:57:53 | 071 | Shift+W 6 s: grey corridor, "SAFETY" poster with a cartoon dino. First sounds of the session: "pack.chitter ... ahead". | |
| 10:58:25 | 072 | Shift+W 10 s: teal-and-yellow corridor, "STAFF" door with a red wheel, "HOLD E TO SHUT THE DOOR.", "4/6 ALIVE". | Another one died; I never saw who. |
| 10:58:46 | 073 | Held E 5 s: back at the EXIT sign, no "caught" text this time. Stopped. | **Q10** below. |

Clicks and keys that did nothing: hover on a dino card (no tooltip), hover on a pen sign and its icon, arrow keys, a single tap of A or D, hover on Stun. I expected an explanation from each hover and a small pan from each key.

Sound: `op=heard` reported nothing for the whole builder (26 minutes, two days, an alarm). The first sounds were the chitter in the tunnel.

Frame rate (`curl -s 'localhost:47971/?op=fps'`): 1.40 at the first screen, 2.94 during day 1, 1.29 during day 2, 3.70 at the change, 2.73 at the end.

## Findings, in the order met

1. **No way to learn what a dinosaur gives before buying it** (003). Hovering a card shows only a border. The +N on the ghost is the first number about it.
2. **The plots are tinted yellow and teal, and nothing says why** (008). I never learned the difference.
3. **The ghost is clear and good** (009-015): stand, gate-house, stars, +N, refusal words (TAKEN, BACK BLOCKED, TOO CLOSE, DOOR BLOCKED), price tags on paths that change with each turn. Every refusal explained itself except "TAKEN" on open grass (035-037), where I could not see what was in the way.
4. **The pen sign's want-icons are not explained anywhere** (016, 024, 031). The teal bowl (hungry) I learned from the man; the red flag with a slashed eye I misread for a whole round, and it looks like an alarm (red) while the hungry bowl looks calm (teal). Hovering or clicking the sign says nothing about it (033).
5. **The man's first line is flavour, not help** (003). His later lines ("A stegosaurus would pull them in", "Put a keeper yard on its lane", "That should do. Run the day.") are the best guide in the game; I followed every one.
6. **A day is over before I see it** (023-024). About 30 s of a few guests walking, then everything has changed at once: new party, money +$35M, a track I did not build, a new icon on a sign.
7. **The next party's strip appears before the current party's verdict** (024 then 025; 064 then 067). I saw the new target before I learned I had met the old one.
8. **The lab lays its own keeper track after day 1 and reaches new pens by itself** (024, 042). Nothing says it happened or what it does, and it made me unsure whether I needed keeper yards at all.
9. **"Keep every animal fed" is judged by a guest count** (026, 067). The verdict card shows "504 / 440 MET" and nothing about feeding. I never knew whether I was being judged on food.
10. **Keyboard panning throws the view to the edge of the map** (043-048) at this frame rate; arrows do nothing. Mouse drag works well (049).
11. **The alarm says nothing about what happened** (058). A bell, the animal's name, "Stun -$1.7M" and "Lethal -$4.0M". The pen turned brown and bare (061). After Stun everything is back to normal and the money did not change (063). I do not know what I prevented or caused.
12. **A pen's red flag can go away on its own** (064): Rook went to 3 stars and lost its flag after day 2 with nothing done by me.
13. **The change comes with no warning and no explanation** (068). A third party's goal is on the strip, I click "To work", and I am in a dark pixel-art scene with "YOUR DETAIL 5/6 ALIVE" and a dead man named Okafor I never met.
14. **Caught before I could act** (069-070): 11 s after the caption "HOLD SHIFT AND W TO RUN" appeared, at under 4 frames a second, I was "CAUGHT. BACK AT THE EXIT SIGN".
15. **The builder is silent** (`op=heard` empty for 26 minutes, two days and an alarm). The first sounds were the chitter in the tunnel.
16. **A second member of the detail died off-screen** (072): "4/6 ALIVE" while I ran, with no sign of who or how.

## After reading: 04 and the owner's words (step 3)

Read after the verdict was committed (bad03fcc): `docs/owner-notes.md` in full and sections 1 to 6 of `docs/design/04-builder-core.md`. Nothing else.

### What 04 says the player understands or decides in the first two rounds (Seed, Series A)

| 04 says | Did I? |
|---|---|
| §1 Every pen has a front for guests and a back for keepers. | **Did**, by the first ghost (009, 011): the stand and the gate-house, BACK BLOCKED. |
| §1 The park is worth most when guests never see the back. | **Did not** in my two rounds. I guessed it from the investors' strip ("unspoilt view") at 10:54, after the last day I ran. |
| §2 One sentence always on screen from a named party, one number, one deadline. | **Did**: the strip was the clearest thing in the game. |
| §2 The number is guests *a day*; there is no second meter. | **Opposite**: I read "Keep every animal fed. 440" as two goals, feeding and 440 guests, and was never sure which one the verdict judged. I took the number as guests in total, not a day. |
| §3 The sign's one icon is "the one thing it lacks next"; "every pen is telling the player what to do for it". | **Opposite** for the crossed eye: red, on a flag, it read as an alarm and I took it for "unfed" (024, Q6). **Did not** for the bowl: I learned "hungry" from the man's sentence, not the icon. I never acted on a sign. |
| §3.1 Turn the pen before placing; no pen touches another. | **Did** (R, TOO CLOSE). |
| §3.2 Placing lays both ends by itself, drawn with price before the click; a path is never wrong, only long. | **Did**, fully. Picking the turn by the price tags was my most frequent decision. |
| §3.3 One star = Seen: the front is joined to the guest path. | **Did not**: I took one star as the pen's quality, not as "joined". |
| §3.4 Two stars = Kept: the back joined by lane to a yard within reach; the lab is the first yard; an unkept animal shows an empty bowl and breaks out twice as often. | **Half.** I saw Bramble go to 2 stars with its keeper yard (031). I did **not** know the lab is a yard: its track appeared after day 1 and was a mystery (024). For the diplodocus (038-041) I read its 2 stars as coming from the river view: **opposite**, it was the lane's reach. I never tied the breakout to hunger (Bramble was fed when it broke out). |
| §3.5 Three stars = Unspoilt: the sign shows a crossed eye and the hand draws a red line to what spoils it. | **Did not** (Series B, not reached, but the crossed eye was on my signs from day 1). I never saw a red line in the hand. |
| §3.8 The hand shows a gold line to what the pen would see. | **Did not see it** on any pen ghost. The one line I saw was a yellow line from the keeper yard's silo into Bramble's pen (030), which I read as "feeds this one". |
| §3.9 Anything moves for $1M; the game never refuses a click without showing why. | Saw "✥ $1.0M" on the sign card (033), guessed "move", never used it. Every refusal said why, except "TAKEN" on open grass (035-037). |
| §3.10 A day's breakouts cost money by the walk of the nearest team. | **Did not**: "Stun -$1.7M" and money did not visibly change (063). No station existed. |
| §4 "Turn a pen until its front finds a path and its back finds a lane, and keep the lane out of the guests' sight." | Nobody told me this sentence. I did the first two by minimising price tags; the third I did not know. |
| §5 Each round opens a parcel of fresh ground and adds one thing. | Seed's pens and path, and Series A's keeper yards: **did**, each when the list grew and the man named it. I did not notice parcels as a round thing; plots just appeared where I was sent. |
| §5 A missed deadline gives a bridge; nothing ends the game before the cut. | Not met: I passed both. The cut came after round 2, not after the six rounds in §5's table. |
| §6 The Dinosaur Parks Act, stamped letters. | Not reached (round 4). I never saw the regulation sentence. |

### The owner's sentences about the first half, and whether this build answers them

| His words | Answered? |
|---|---|
| "it didn't have a clear sense of direction or objective" | **Yes.** The strip with party, sentence, number and day, and the man's one-line suggestions, gave me a direction at every builder moment. |
| "...or gameplay mechanics" | **Mostly.** Place, turn, price, feed: clear. Stars and the sign's icons: not clear in two rounds. |
| "it's not a city builder. It's just a bunch of shit." / "it does just feel like a pile of stuff" | **Mostly.** Every pen was one decision with a visible price and payoff. What still felt like stuff arriving by itself: the lab's track, kiosks and umbrellas, a flag vanishing from Rook. |
| "I found the mechanic with paths confusing as designed." / "it makes building the walkways just fucking confusing" | **Yes.** I never drew a path. The two kinds were clear by the keeper yard (030). The one confusing path was the one I did not lay. |
| "being forced to manually build initial stuff for the park, is not very exciting. I have to click to put down a visitor center. Okay why?" | **Yes.** Gate and lab are there; my first click bought a triceratops. |
| "There's way too much text." | **Yes.** About 190 words in 28 minutes. One of the lines I said I could do without, "What, you thought we could clone dinosaurs...", is his own line from the design document; as a first line it reads as flavour, and it would land better later. |
| "somebody is being dropped from the rota ... I don't know who these people are" | **No.** "YOUR DETAIL 5/6 ALIVE" and "OKAFOR" crossed out are the first time I saw any of them. A second died off-screen (072). |
| "the point of the perspective switch ... is that it comes as a complete surprise" | **Yes**, completely (068). |
| "suddenly they're forced into first-person ... they're planning a new bit for their park" | **Yes**: I was planning views for the investors when it came. But it came at 26 minutes, after two rounds, and before I had felt invested in more than four pens. |
| "As a person you don't really exist in the game world until breakout" / "a purple glow to show which command center you're occupying" | **Yes**, I never saw myself. I saw the purple glow from the first screen and never learned what it meant. |
| "a happy fun place to live in with lots of bright colors" | **Yes** in the builder (016, 042, 055). |
| "Dinosaurs need keeper access. Somebody has to feed them" | **Yes**: the keeper yard and its lane are the round-2 mechanic, and the clearest one. |
| "you have to provide sort of an entertaining Dinosaur experience to your guests" | **Partly**: the stars and +N on the ghost; I never knew what made a pen entertaining. |
| "every conveyor belt costs money" | **Yes**: every path and lane has its price on the ghost. |
| "if players want to name their dinosaurs, we should let them do that" | **Maybe**: the name sits in a box on the sign card (033); I did not try typing. |
| "Mild breaches ... pick between stun gun vs lethals" | **Yes** in form (058), but with no word on what happened, it felt like the "fake mechanic" he says he doesn't feel great about. |
| Theming and "one dino do double duty"; regulations | Not reached in two rounds. |
| "the game should be playable quickly" | **Yes**: 26 minutes to the change. |
