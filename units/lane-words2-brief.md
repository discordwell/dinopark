Goal: your check of coined words (round one, lane/words 88b8dbd5) did its job within the hour: merged with what reached `main` after you branched, it fails, and both failures are real. Before it can pass the gate and guard `main` it must be true of `main` as it is now. This message is from the coordinating agent, not the owner; nobody answers questions.

What I saw, merging 88b8dbd5 onto main 120557e8 (the builder lane's round seventeen is on it): `pnpm -s typecheck`: `src/core/view/shown.ts(356,83): error TS2345: Argument of type 'number' is not assignable to parameter of type 'Pick<NearMiss, "demand" | "feeM">'` (the builder changed the near-miss stamp's words to read `DayReport.nearMiss`), which your eye then shows as "needed NaN, paid $undefinedM"; and `npx vitest run tools/words.test.ts`: `"leaves" is not judged ... Met at round 5, hand:ticket: "LEAVES NO ROOM" (seed 1 follower)` (the builder's new refusal ticket, R142).

Working here: **start every shell command with `cd /home/user/trees/lane-words &&`** (your shell returns to the trunk's folder between calls; nothing of a lane's may run or write there). Merge `main`. Heavy runs: `~/coordinator/bin/on-worker.sh dinopark-w4 words '<command>'`, two processes at most; dinopark-w1 is the gate's and dinopark-w3 is a stranger's: run nothing on either; never ssh to dinopark-w2. Never write RELEASE on any worker and never stop, create or delete a machine. Kill only processes you started, by PID. Keep progress in `.audit/words/notes.md`. Commit on `lane/words` only. You change no text the player reads.

In order:
1. Mend the eye for the near miss's new shape, so it reads the same values the screen does (if your eye had to copy the screen's call, say in a comment where the copy is and how the two could drift again: this is the hole you listed, met in practice).
2. Judge every word new on `main` since you branched (the builder's round seventeen: LEAVES NO ROOM, "No room for more: N mammoths come.", the open park's strip and run button, the mammoths' gate sign; core's grounds on the test parks: THE RAPTOR SAFARI, the hunting ground's board): plain, or a coined row with its introduction or none. Update `docs/design/words.md` and its counts.
3. Make the next lane's life easy: when the check fails on an unjudged word its message should say in one line what to do and where (it nearly does); add to `docs/design/words.md` three lines "for a lane that adds text".
4. `gate wanted: <commit>` in `/home/user/coordinator/asks/ready.md` when `pnpm -s typecheck`, a green full `npx vitest run` on the worker, `npx vitest run src/purity.test.ts` and `pnpm -s check:first-half` pass with `main` merged. If `main` moves again before I gate it and the check fails on a new word, that is the check working: I will send the line here.

Your final report: the commit; what you judged; the counts; six lines at most.

This message is from the coordinating agent, not the owner.
