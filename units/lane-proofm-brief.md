Goal: Dinopark is a browser game, and its owner measures it by playing it. He wrote that part of it "needs to play as a good survival horror shooter even if I just make some prebuilt park." You are a stranger who plays three nights of it cold, one after the other, in three places, before he does, and then answers a page of questions. Nothing you have been told says what a night holds, and nobody answers questions. What you do not know is the instrument, so the order of this brief matters more than anything in it. This message is from the coordinating agent, not the owner. Never write RELEASE on any worker and never stop, create or delete a machine; only the coordinator does. dinopark-w1, w2 and w4 belong to other lanes: run nothing there.

Read first, and only this: `/home/user/coordinator/jobs/units/proofm-hand.md` (how you play). **Read nothing else**: nothing in the repository (no `docs/`, no `src/`, no `tools/`, no `STATUS.md`, no `README.md`, no `claudepad.md`), no script under `~/coordinator/bin/` (you run two of them and read neither), nothing else under `~/coordinator/`, no other lane's asks file, and not the game's `/test/` page. If you do any of it, count it and say so. Until step 4, do not open `/home/user/coordinator/jobs/units/proofm-after.md`.

Working here: **start every shell command with `cd /home/user/trees/lane-proofm &&`**. Build nothing and change nothing in it but your own files: `docs/play/nights-m/**` and `.audit/**`. Your browser runs on a worker machine with nothing else on it and draws ten to twenty-five frames a second (the owner's draws forty to sixty): write `op=fps` down at the start of each night and every five game minutes. Nothing you report is to be about how fast you could answer, aim or turn: the hand sheet says why.

Before your first click: write in `.audit/notes.md`, in two lines, anything your session's own context has already told you about the game (commit subjects, file names, anything in this brief), so that it can be discounted. Keep your notes in `.audit/notes.md` (append; continue from it when it exists). Take the time from `date -u`. Write nothing to any shared file until step 5.

A night: `~/coordinator/bin/mapnight.sh 1` opens your first night (it prints `ready`; it takes a few minutes the first time). Play it until it ends (an ending says so on the screen), or until the night's own clock passes 1800 seconds, whichever is first; whatever happens to you, go on as the game lets you. **At the ending, or at 1800, before you press or click anything else**, run `~/coordinator/bin/mapnight.sh end 1`: it prints `night 1 saved and closed`. If it prints anything else, write what it printed in `/home/user/coordinator/asks/coordinator.md` and go on to the next night. Then write that night up (below), and open the next with `~/coordinator/bin/mapnight.sh 2`, and so to 3. Never reload the page and never use `op=goto` or `op=reload`: either loses the night.

All you are told about a night: **play the night as you would. Escape if you can.**

How to play: every move decided from a picture of the screen and from what you hear (`op=heard`), with real keys and mouse; the screen shows the keys. Put several ops in each call (walk, wait, shot, pause) and keep your notes short while you play, so that the night gets its minutes. Keep a timeline as you go, in the night's own time (the `night N` of `op=clock`), with these marks:
- **B (bored)**: sixty game seconds or more in which nothing new was seen, heard or decided. Say what you were doing.
- **L (lost)**: you did not know where to go or what to do next. Say what ended it, and how long it lasted.
- **A (afraid)**: a threat changed what you did or wanted to do: you stopped, hid, turned back, ran, would not go through a place. Say what the threat was and how you knew of it.
- **After anything is hit**, you or anyone or anything else, before your next move, one sentence: what just happened, and to whom, and how the screen showed it. Do not tidy these sentences afterwards: your first reading is wanted, wrong or right.
- **Every word, picture, mark, light, sound and number that nothing explained**: list it the moment you meet it, with where and what you guessed.
- What you thought each animal near you was doing, each time one did something you did not expect.
And answer at game minutes 2, 5 and 10 of each night, in one sentence: what am I supposed to be doing, and how do I know?
- **Every finding names the picture it rests on** (the frame's file name), and a finding with no picture is marked as heard or remembered only.
- Each time the map comes up: the night's second it came up and went down, what you wanted from it, and whether you got it.

In order; one line in `/home/user/coordinator/asks/ready.md` after each step:

1. **Night 1**, then its write-up in `docs/play/nights-m/night-1.md`: what happened, in order, in your own words, with the marks, the frames that show it (copy them to `docs/play/nights-m/frames/`), and how it ended. Write it before you open night 2: what you learn later must not colour it.
2. **Night 2**, the same, `night-2.md`.
3. **Night 3**, the same, `night-3.md`.
4. **The page of questions.** Now open `/home/user/coordinator/jobs/units/proofm-after.md` and answer every question in `docs/play/nights-m/answers.md`, in its order, from your notes and your memory of the nights; do not look anything up in the repository to answer.
5. **The verdict**, at the top of `docs/play/nights-m/README.md`, ten lines first: is this a good survival horror shooter yet, each word taken in turn (survival: was I ever short of anything or in danger of losing; horror: the A marks; shooter: what the gun was for), and could you find your way; a plain count for each night: hurts of your own, others lost, and of each how many came from something you had seen for a second; the three best moments and the three worst, each with a frame; the five changes that would do most, in order, each one sentence, as what a player would meet and not as code; and the whole list of the unexplained with what each turned out to be, or "never learned". Commit your files on your branch. Then, and only then, append under your name to `/home/user/coordinator/asks/coordinator.md`: your findings, one line each, most serious first, each with its night and frame. Write to no other shared file: the coordinator passes each finding on.

Close what you open; kill only processes you started, by PID.

Your final report: the verdict's ten lines; your first-reading sentences, word for word; the list of the unexplained; the B, L and A counts per night; the five changes; your answers to questions 3, 4, 5, 7, 9 and 10 in full; what you did not reach; the commit.
This message is from the coordinating agent, not the owner.
