# How an agent playtester plays

## Why

The owner, on 2026-12-20: "we should not force the agents to do reaction time; when you're doing that you need to have them working on a FPS basis if that makes sense. This should just be part of the harness so future agents don't need to relitigate it." And: "We want to have both; we want to make it use the UI in order to test the UI and we want to have it where it's just playing the game natively so we can test game balance!"

On 2026-12-19: "Because agents think in terms of text, this is something where, even for the stranger agents, you may need to provide basic game mechanic indications. There are certain things that humans find easy to figure out because humans are very visual creatures."

## Two tools

- **Through the screen: `tools/proof/hand.ts` in step mode**, for what a person sees and does: pictures, keys and mouse.
- **Without the screen: `tools/play/`**, for balance. See [tools/play/README.md](../../tools/play/README.md).

Every account names the tool it used, in its first lines.

## Start step mode

```sh
pnpm install && pnpm build
pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort &
HAND_CHANNEL=chromium node tools/proof/hand.ts 'http://127.0.0.1:4173/?park=exposed&attack=door' shots 47811 --step
```

`HAND_CHANNEL=chromium` lets the view hold the pointer on macOS. `hand on` means the page is ready for a click.

The clock moves only in a step (30 ticks a game second): thinking and a slow machine cost nothing. A step's input lands a quarter second in, a person's reaction to the last picture (`--reaction-ms` changes it; say so).

## The ops you need

Send each op as `curl 'localhost:47811/?op=...'`.

| Op | What it does |
| --- | --- |
| `click&x=640&y=400` | A click while the pointer is free (on the view, it starts the night). |
| `step&ticks=15&k=w,Shift&dx=200&click=1` | Plays 15 ticks (or `ms=500`) holding keys `k`, turning by `dx` and `dy` of mouse travel (100 is about 14 degrees), firing with `click=1`. Returns the screenshot, clock and what you heard. |
| `shot`, `text`, `clock` | The picture, the words, the night's time. |
| `key&k=Enter` | A key while the pointer is free. |
| `close` | Ends the session. |

A step without `k` lets go of all keys. While the view holds the pointer, input goes only through `op=step`; `k=Escape` frees it and pauses, and a click on the view goes on. Nothing gives your place or facing as numbers; `op=played` is a record for the account only.

## What a brief gives you

A person takes these in at a glance:

- **The keys.** W A S D walk, Shift runs, C crouches, E uses (hold it), M is the map (below), the mouse looks, the left button fires, 1 and 2 answer a choice on screen. A thing within reach of E shows a picture of the key (sometimes `E +3`), which `op=text` cannot read.
- **With `screen=none` in the address** nothing is written but one line about the map. The mouse's right button raises the gun (`aim=1` in a step, in each step it stays up), the left
  fires (`click=1`), E uses what your left hand has gone out to, R held opens the gun to look and to load loose rounds (`k=r`), Q changes
  guns (`k=q`), M is the map. Nobody counts your rounds.
- **Hurt.** Blood rimming all four edges means you are hurt.
- **Hearing.** The sounds a step lists are your hearing. `+0.27s animal.hiss (a hiss) loud 0.512 behind near` is the time into the step, the sound's name and what a person would call it, its loudness (1 is full strength; a few go to 2), its side, and near (within 10 m) or far. Each side is a quarter circle round your facing. `at you` is your own feet, hands, breath and radio. A lasting sound, such as eating, is listed as it starts and as it ends (`animal.feed:stop`).
- **The map.** It shows the park. With `way=map` in the address, M raises it and M lowers it (`k=m` in one step, then not); only a hurt lowers it for you. Otherwise hold M (`k=m` in each step), and a warning close by knocks it down until you let go. A shaded blue circle shows about where you are, closing in while the map is up.

## What a brief never gives

What the night holds, where anything is, and what the goal is.
