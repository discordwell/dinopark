# The hand: how you play

You play in a browser on another machine, through two scripts, from inside your worktree. This file is all you need to know about them. Do not read the scripts or the tool behind them.

A night is opened and closed only with `~/coordinator/bin/mapnight.sh <1|2|3>` and `~/coordinator/bin/mapnight.sh end <1|2|3>` (your brief says when). It opens the night in one held browser, 1280x800, and prints `ready`.
Then every op is `~/coordinator/bin/remote-hand.sh proofm '<op>'`, and several ops in one call run back to back on that machine, with no network between them, so you can react inside a second: `~/coordinator/bin/remote-hand.sh proofm 'op=keydown&k=w' 'op=wait&ms=800' 'op=keyup&k=w' 'op=shot' 'op=pause'`.

- `op=shot`: a picture of the screen; its local path is printed (`/tmp/rhand-proofm/NNN.jpg`). Read it to see.
- `op=click&x=640&y=400`: a click. While the view holds the pointer a click acts where the middle of the view points and moves nothing, whatever x and y you give. `op=rclick&x=&y=`: the right button. `op=down`, `op=up`: press and let go the button.
- `op=turn&dx=200&dy=0`: turns your look by that much mouse travel (dx right, dy down).
- `op=key&k=e`: press a key once. `op=keydown&k=w`, `op=keyup&k=w`: hold and let go; to hold a key for the game use `op=keydown&k=e`, an `op=wait&ms=...` and `op=keyup&k=e`. `op=hold&k=Shift,w&ms=8000&stop=<words>`: holds keys together and lets go early when a sound whose name matches `stop` starts (walking on until you hear one).
- `op=wait&ms=1000`: wait. `op=until&re=<words>&ms=20000`: waits, keys held as they are, until words on screen match.
- `op=text`: the words on screen (to quote them exactly in your write-up, never to find what to do).
- `op=heard`: the sounds started since the last call, one a line. Do not filter it.
- `op=fps`: frames drawn a second. Write it down at the start of each night and every five game minutes.
- `op=clock`: prints the page's seconds, a word, then `night N`: N is the night's own seconds and stands still while paused. Count play by N; a night is over for you at an ending or when N passes 1800.
- `op=pause`: stops the night as a person's Escape does (the page says it is paused); a click on the view (`op=click&x=640&y=400`) goes on.

**The game's clock runs while you think, so stop it.** A person reads the screen in a second and you take much longer. End every call with `op=shot` and `op=pause`. Never count as a finding something that happened to you while you were reading. If the pause fails, say so in `/home/user/coordinator/asks/coordinator.md` at once and play on, marking where your reading time cost you.

**Check your hand before anything else**, each night: after your first click on the view the box "Click the view to look around." must leave the screen, and `op=turn` must turn the view. If the box stays, the browser is not holding the mouse: write it at once in `/home/user/coordinator/asks/coordinator.md`, and trust no line of yours about firing or aiming in that night.

Never use `op=goto`, `op=reload` or `op=played`, and never reload the page: each loses the night.

The machine has no graphics card: the game draws ten to twenty-five frames a second, and each of your calls costs game seconds a person would not lose. So nothing you report is about how fast you could answer, aim or turn: do not judge it, and do not count as a finding a hit you took because your hand was slow. Report what the pictures showed, what you heard and from which side, what was named and what was not, where you walked and what you chose.

## What a person takes in at a glance (you are told, because you read pictures slowly)

- **Keys.** W A S D walk; Shift with them runs; the mouse looks (`op=turn`); the main mouse button fires (`op=click` while the view holds the pointer); E uses what you stand at (some things want E held); C crouches; Space; M brings up the map and M puts it away.
- **Blood at the edges of the screen** means you are hurt.
- **`op=heard` is your hearing.** Each line is a sound, with the side it came from and whether it was near or far where the tool prints them. A person hears these without asking: ask after every move.
- **The map** shows about where you are, and gets surer the longer you hold it up. The night does not stop while you look at it.

That is all. Nothing here says what the night holds, where anything is, or what you are to do.
