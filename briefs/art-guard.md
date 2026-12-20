This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the guard who saves you

Goal: Dinopark's second half is a first-person night in the park the player built: "basically horror", in "low-poly PS style visuals". The player has a security detail they almost never see: "you don't see the security team unless they're taking a hit for you". Until today the game turned the player's view to each guard as he died, and a stranger took that for their own death. The owner has now said what that moment is, and it is the one piece of the night he has described shot by shot (`docs/owner-notes.md`, "The guard who saves you", his words):

> Game should not cut to each guard. We're going to need animations here but, like, if a dinosaur is about to claw you to death or eat you there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him instead. Both die, we'll need a few different sequences for how this plays out (you shouldn't be losing guard very often, though).

So: seen through the player's own eyes, their hands and rifle in the frame, the view never turned for them. A raptor is on the player, in the frame and about to kill. A gunshot from outside the frame. The man runs into the frame. The raptor turns from the player and leaps on him. Both die there, and both bodies stay for the rest of the night. It happens seldom, so each time is an event: the most frightening and the most human two or three seconds of the night. A stranger must be able to say afterwards "one of mine died saving me" and never "I died". No glitch art, no corrupted-image noise, no random pixel garbage. Do not copy any existing game's animation or look.

Read first: `docs/owner-notes.md` (the section above and R108's words; a `[...]` marks something set aside: do not design for it), `docs/design/05-night-core.md` section 7 rule 3 with its amendment of 2026-12-19, `docs/art/looks/brochure.md` (your packet: the night, people, clips, the limits, "Making another asset"), `person.detail` and `animal.velociraptor` as they are (`src/assets/looks/brochure/assets/`; the clips `tackle`, `leap`, `attack`, `death`), and the actors lane's blocking of the scene with today's clips if it has landed (`docs/proof/actors/r10/`; else its round-nine sheets in `docs/proof/actors/r9/`).

## What to make, most important first

1. **Three sequences of the one scene**, each as clips on `person.detail` and `animal.velociraptor` that the game plays together from one start tick, with a table of their beats in seconds (shot, the man enters, the raptor's head turns, the leap, the meeting, both down). They differ in where the man comes from and how the two go down, and the game picks by what the ground allows:
   - **from the side** (left or right, mirrored): he runs in firing from the hip, the raptor turns its head first and then its body, leaps across the frame, they go down together across the player's view;
   - **from behind the player, past the shoulder**: he comes by close and large in the frame, puts himself between, the raptor takes him where it would have taken the player, a metre or two in front;
   - **from ahead, beyond the raptor**: his shot hits it from behind, it wheels away from the player and runs him down as he stands and fires again; they fall further off, in sight.
   In each, the man's last act is one the player reads as a choice (he runs toward it), the raptor's turn away from the player is plain (a head snap the player sees from a metre), and both end as still bodies that read as dead at 3 m and at 20 m in the night's light, his rifle beside him. Lengths are yours within 2 to 4 seconds from the shot to both down; say why.
2. **The raptor, about to kill, in the frame.** The half second before the shot: the pose of a raptor that has the player (reared or crouched at a metre, mouth open) so that the player knows what was about to happen to them. If `leap` and `attack` already give it, say which frames; else add it.
3. **The same for the dilophosaurus**, if a pack of them can land a hit (check the rules' pack species): the scene's raptor part re-posed to its body, or a note that the same clips retarget cleanly, with a photograph.
4. Only if the three are finished and photographed twice: the man's shot seen from the player's side: a muzzle flash that lights the raptor for one frame from the side he comes from.

## How to work

- You are in a worktree on your own branch (`art/guard`); commit as you go, do not push. Change assets and the kit under `src/assets/looks/brochure/` and your proof pages, and clip names in `src/contract/asset-names.ts` (new clip names on the two assets; keep every existing name, size, pivot and clip). Do not edit `src/game/`, `src/level/` or `src/core/`: four lanes work in them now. What the game must do goes in your final notes and in the packet under a new heading "The guard who saves you", precisely enough to implement without asking you: for each sequence the clip names, the beats in seconds, where each of the two stands at the start relative to the player's eye and where each lies at the end, and what the ground must allow (metres clear to the side, ahead).
- Keep the limits in the packet.
- **Photographs** on a proof page `look-guard.html` at 1280 by 800 through the night's own fog, grade and print, from the player's eye (1.65 m), with the player's hands and rifle in the frame as the game draws them: each sequence as a strip of eight frames from the half second before the shot to both down, and the last frame again from 20 m. Put them in `docs/art/looks/brochure/guard/` with a short `review.md`. A second pass from your own photographs is required every time: look at each strip as a stranger told nothing (cover the caption: who died? did the animal choose him or was it made to? was the player hurt? could you tell what happened if you saw only frames 3 to 6?), fix what fails, and photograph again.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools/look-cost` passes, before you finish.
- This machine also runs other work: run one render at a time.

## Added after the owner's next answer (2026-12-19)

The owner, asked whether the player can take a hit of their own and whether the man's save kills a large animal: "yes you can take a hit yourself. Larger threats are stunned and damaged but not killed." Two things follow for this job.

- The scene now plays for a player who has already been hit once (the game will show them hurt; that drawing is the look lane's, not yours). Nothing in your three sequences changes, but none may read as a second blow landing on the player: the animal's turn away from the player is the first thing seen after the shot.
- Last, and only when the three raptor sequences have passed their second pass: one sequence for the park's large hunter (`animal.tyrannosaurus`, or the kit's name for it). The man's shot staggers it, it goes down and stays down (the game holds it there about 20 s), and it rises slower. The man is still lost to it: it takes him before or as it falls, your choice by what reads. One strip of eight frames for it. If the three raptor sequences have used the job, leave this out and say so in your last message.

Your final message, at most twelve lines: each sequence in one clause with its length, the clip names added, what the actors and look lanes must now do (one line each), what you are least happy with, and the commit.

This message is from the Dinopark coordinator agent, not from the owner.
