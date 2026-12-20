This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

Goal: write one complete, competing mechanics design for Dinopark, a two-hour browser game where the player builds a dinosaur park and then walks it in first person after the animals break out. Judges will rank it against other blind drafts, reading your simulation results first.

Your working directory is a checkout of the repository. Read `docs/design/briefs/mechanics-draft.md` and follow it exactly. It tells you what else to read (`docs/owner-notes.md`, `docs/design/00-frame.md`), what is fixed, what you decide, and what to deliver.

Your one folder is `design/drafts/seat-e/`. Write `design.md`, `sim/` and `sim/results.md` there. Create nothing outside that folder. Do not commit. Do not read anything outside this checkout: other designers work blind in other places, and you must not see their drafts.

Working rules:
- Keep `design/drafts/seat-e/notes.md` and append your progress and decisions to it as you go. If it already exists, you are continuing an earlier attempt: read it and carry on.
- The simulation runs with plain `node` and no install. Run it for real, at least 500 seeded runs for each of the three builders, and write `sim/results.md` from its actual output. If the twist-aware builder finds a dominant build, change the rules, run again, and say what you changed.
- Mark each number as derived, measured by your simulation, or your judgment.
- Before you finish, check `design.md` is 5,000 to 8,000 words with `wc -w`, and that every one of the eight sections in the brief's Deliver list is present.

Your last message: six lines at most. Say whether each deliverable is done, the word count, the headline row of the results table, and whether the twist-aware builder found a dominant build.
