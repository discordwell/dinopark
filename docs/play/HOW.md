# How an agent playtester plays

## Why

The owner, on 2026-12-20: "we should not force the agents to do reaction time; when you're doing that you need to have them working on a FPS basis if that makes sense. This should just be part of the harness so future agents don't need to relitigate it." And: "We want to have both; we want to make it use the UI in order to test the UI and we want to have it where it's just playing the game natively so we can test game balance!"

On 2026-12-19: "Because agents think in terms of text, this is something where, even for the stranger agents, you may need to provide basic game mechanic indications. There are certain things that humans find easy to figure out because humans are very visual creatures."

## Two tools

- **Through the screen: `tools/proof/hand.ts` in step mode.** The real page, played by pictures and real keys and mouse. Use it for what a person sees and can do: whether a picture reads, a sound warns in time, a person finds the way.
- **Without the screen: `tools/play/`.** Use it for balance. See [tools/play/README.md](../../tools/play/README.md).

Every account names the tool it used, in its first lines.

## Start step mode

```sh
pnpm install && pnpm build && pnpm exec vite preview --port 4173 &
HAND_CHANNEL=chromium node tools/proof/hand.ts 'http://127.0.0.1:4173/?park=exposed&attack=door' shots 47811 --step
```

`HAND_CHANNEL=chromium` lets the view hold the pointer on macOS; without it the rifle never fires.

The game's clock moves only when you step. Thinking costs no game time, and a slow machine plays the same night as a fast one. The page draws one frame each tick, 30 a second of game time.

Each step's keys, turn and click reach the game a quarter of a second into the step: a person's reaction to the picture before it. `--reaction-ms` changes this. Keep the default, or say in the account that you changed it.

## The ops you need

Send each op as `curl 'localhost:47811/?op=...'`.

| Op | What it does |
| --- | --- |
| `click&x=640&y=400` | Clicks while the pointer is free: the view to start the night, a button, a card. |
| `step&ticks=15&k=w,Shift&dx=200&click=1` | Plays 15 ticks, half a second (or `ms=500`). `k` lists the keys held, `dx` and `dy` turn the view by that much mouse travel (100 is about 14 degrees), `click=1` fires. Returns the screenshot, the clock and what you heard. |
| `shot`, `text`, `clock` | The picture, the words, the night's time. |
| `key&k=Enter` | A key while the pointer is free: a card, the builder. |
| `close` | Ends the session. |

Name every key you want held in every step: a step without `k` lets go of all keys. While the view holds the pointer, keys, turns and clicks go only through `op=step`. Take short steps when something is happening and long ones to walk.

## What a brief gives you

A person takes these in at a glance:

- **The keys.** W A S D walk, Shift runs, C crouches, E uses (hold it), M holds the map up, the mouse looks, the left button fires. 1 and 2 answer a choice the screen offers.
- **Hurt.** Blood at the edges of the screen means you are hurt.
- **Hearing.** The list of sounds with sides is your hearing. Each line gives the time into the step, the sound, its loudness, its side of the way you face (ahead, left, right, behind) and near or far. Near is within 10 m, where a sound plays at full loudness. `at you` is your own feet, your hands and the radio. A held sound, such as an animal eating, gives only left, right, or `ahead or behind`.
- **The map.** Hold M (`k=m` in each step it stays up). It shows the park. Held a moment, a circle shows about where you are, and it closes in while you hold. A warning close by knocks the map down until you let go.

## What a brief never gives

What the night holds, where anything is, and what the goal is.
