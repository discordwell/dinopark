# The gate's batch under 05's switches (oracle round two, step 5)

The publish gate's batch (`pnpm -s play:node batch all 1 8 4 skilled`: the follower, the optimiser and the careful
builder, seeds 1 to 8, each night played by the builder's night persona at the skilled profile) replayed by
`node tools/night-gate.ts --jobs 4` with each of 05's four held switches on alone, the owner's two of 2026-12-19 together
(Addendum 14: rifleAtDoor and everyHitKillsTheMan), and all four, at the commit of step 4 (lane/oracle 13f73da1: the night
of lane/gameplay 01b6f199, which reads the band at pull 0.3). This machine, 4 processes, 168 nights in 7 minutes.

- **The batch passes in every setting: 24 of 24 nights end in escape, all seven ways.**
- **Only rifleAtDoor changes a night.** With it on (alone, with the owner's two, or all four) 16 of 24 nights end sooner
  (careful 7: 21.7 -> 13.2 min; follower 1: 9.0 -> 7.1), 4 the same and 4 later (at most 1.7 min: follower 8, 11.3 -> 13.0).
- **everyHitKillsTheMan is never reached by the batch:** no hit lands on a man or on you in any of the 168 nights (h0
  in every cell), so the skilled batch says nothing about the owner's "Both die".
- **noFlares changes nothing because no rule reads it:** the optimiser throws a flare on seed 4 with it off and with it
  on, and `noFlares` appears in src only in the contract and the data table. Told gameplay (asks/gameplay.md).
- **bandOnlyAdds changes nothing on these parks:** the band's pull already serves more than each park owns. It goes by
  Addendum 15 (core nine) in any case.

Each cell: how the skilled night ended, its minutes, and h<hits on a man or you>/f<flares thrown>. The gate passes a batch whose 24 nights all end in escape or contain.

### as the gate plays it (HELD_05): 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 9.0 h0/f0 | escape 11.7 h0/f0 | escape 15.0 h0/f0 | escape 17.1 h0/f0 | escape 16.2 h0/f0 | escape 11.8 h0/f0 | escape 13.2 h0/f0 | escape 11.3 h0/f0 |
| optimiser | escape 17.6 h0/f0 | escape 14.2 h0/f0 | escape 11.8 h0/f0 | escape 19.4 h0/f1 | escape 15.4 h0/f0 | escape 13.0 h0/f0 | escape 14.6 h0/f0 | escape 14.3 h0/f0 |
| careful | escape 14.5 h0/f0 | escape 13.8 h0/f0 | escape 18.2 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 21.7 h0/f0 | escape 11.4 h0/f0 |

### rifleAtDoor on: 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 7.1 h0/f0 | escape 10.6 h0/f0 | escape 14.1 h0/f0 | escape 16.0 h0/f0 | escape 15.7 h0/f0 | escape 12.5 h0/f1 | escape 13.1 h0/f0 | escape 13.0 h0/f0 |
| optimiser | escape 12.2 h0/f0 | escape 12.9 h0/f0 | escape 10.7 h0/f0 | escape 20.6 h0/f0 | escape 14.4 h0/f0 | escape 13.0 h0/f0 | escape 12.6 h0/f1 | escape 13.9 h0/f0 |
| careful | escape 12.9 h0/f0 | escape 14.5 h0/f0 | escape 17.9 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 13.2 h0/f0 | escape 10.1 h0/f0 |

### everyHitKillsTheMan on: 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 9.0 h0/f0 | escape 11.7 h0/f0 | escape 15.0 h0/f0 | escape 17.1 h0/f0 | escape 16.2 h0/f0 | escape 11.8 h0/f0 | escape 13.2 h0/f0 | escape 11.3 h0/f0 |
| optimiser | escape 17.6 h0/f0 | escape 14.2 h0/f0 | escape 11.8 h0/f0 | escape 19.4 h0/f1 | escape 15.4 h0/f0 | escape 13.0 h0/f0 | escape 14.6 h0/f0 | escape 14.3 h0/f0 |
| careful | escape 14.5 h0/f0 | escape 13.8 h0/f0 | escape 18.2 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 21.7 h0/f0 | escape 11.4 h0/f0 |

### bandOnlyAdds on: 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 9.0 h0/f0 | escape 11.7 h0/f0 | escape 15.0 h0/f0 | escape 17.1 h0/f0 | escape 16.2 h0/f0 | escape 11.8 h0/f0 | escape 13.2 h0/f0 | escape 11.3 h0/f0 |
| optimiser | escape 17.6 h0/f0 | escape 14.2 h0/f0 | escape 11.8 h0/f0 | escape 19.4 h0/f1 | escape 15.4 h0/f0 | escape 13.0 h0/f0 | escape 14.6 h0/f0 | escape 14.3 h0/f0 |
| careful | escape 14.5 h0/f0 | escape 13.8 h0/f0 | escape 18.2 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 21.7 h0/f0 | escape 11.4 h0/f0 |

### noFlares on: 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 9.0 h0/f0 | escape 11.7 h0/f0 | escape 15.0 h0/f0 | escape 17.1 h0/f0 | escape 16.2 h0/f0 | escape 11.8 h0/f0 | escape 13.2 h0/f0 | escape 11.3 h0/f0 |
| optimiser | escape 17.6 h0/f0 | escape 14.2 h0/f0 | escape 11.8 h0/f0 | escape 19.4 h0/f1 | escape 15.4 h0/f0 | escape 13.0 h0/f0 | escape 14.6 h0/f0 | escape 14.3 h0/f0 |
| careful | escape 14.5 h0/f0 | escape 13.8 h0/f0 | escape 18.2 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 21.7 h0/f0 | escape 11.4 h0/f0 |

### the owner's ruling (rifleAtDoor and everyHitKillsTheMan on): 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 7.1 h0/f0 | escape 10.6 h0/f0 | escape 14.1 h0/f0 | escape 16.0 h0/f0 | escape 15.7 h0/f0 | escape 12.5 h0/f1 | escape 13.1 h0/f0 | escape 13.0 h0/f0 |
| optimiser | escape 12.2 h0/f0 | escape 12.9 h0/f0 | escape 10.7 h0/f0 | escape 20.6 h0/f0 | escape 14.4 h0/f0 | escape 13.0 h0/f0 | escape 12.6 h0/f1 | escape 13.9 h0/f0 |
| careful | escape 12.9 h0/f0 | escape 14.5 h0/f0 | escape 17.9 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 13.2 h0/f0 | escape 10.1 h0/f0 |

### 05's way (every switch on): 24 of 24 end, the batch passes

| builder | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 |
|---|---|---|---|---|---|---|---|---|
| follower | escape 7.1 h0/f0 | escape 10.6 h0/f0 | escape 14.1 h0/f0 | escape 16.0 h0/f0 | escape 15.7 h0/f0 | escape 12.5 h0/f1 | escape 13.1 h0/f0 | escape 13.0 h0/f0 |
| optimiser | escape 12.2 h0/f0 | escape 12.9 h0/f0 | escape 10.7 h0/f0 | escape 20.6 h0/f0 | escape 14.4 h0/f0 | escape 13.0 h0/f0 | escape 12.6 h0/f1 | escape 13.9 h0/f0 |
| careful | escape 12.9 h0/f0 | escape 14.5 h0/f0 | escape 17.9 h0/f0 | escape 16.6 h0/f0 | escape 22.5 h0/f0 | escape 10.0 h0/f0 | escape 13.2 h0/f0 | escape 10.1 h0/f0 |

