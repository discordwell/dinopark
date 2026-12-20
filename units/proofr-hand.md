# The hand: how you play

You play in a browser on another machine, through one script, from inside your worktree. This file is all you need to know about it. Do not read the script or the tool behind it.

Start once: `~/coordinator/bin/remote-hand.sh start dinopark-w3 proofr '' 47826` (it builds your worktree's HEAD there, serves it and opens the game's first page in one held browser, 1280x800; it prints `ready`).
Then every op is `~/coordinator/bin/remote-hand.sh proofr '<op>'`, and several ops in one call run back to back: `~/coordinator/bin/remote-hand.sh proofr 'op=move&x=300&y=200' 'op=wait&ms=400' 'op=shot'`.

- `op=shot`: a picture of the screen; its local path is printed (`/tmp/rhand-proofr/NNN.jpg`). Read it to see.
- `op=move&x=&y=`: move the pointer. `op=click&x=&y=`, `op=dbl&x=&y=`: click, double click. `op=down`, `op=up`: press and let go the button where the pointer is. `op=drag&x=&y=&x2=&y2=`: drag. `op=wheel&dy=`: the wheel.
- `op=key&k=Enter`: press a key once. `op=keydown&k=w`, `op=keyup&k=w`: hold and let go. `op=hold&k=w&ms=2000`: hold for that long. `op=type&t=...`: type words.
- `op=wait&ms=1000`: wait.
- `op=text`: the words on screen (to quote them exactly in your write-up, never to find what to click).
- `op=heard`: the sounds started since the last call, one a line. Do not filter it.
- `op=fps`: frames drawn a second. Write it down now and then.
- At the end: `~/coordinator/bin/remote-hand.sh stop proofr`.

A fresh browser has no saved game: the first screen is what a new player sees. The machine has no graphics card: the game draws a few frames a second and waits for your clicks, so slow frames cost you only patience.
