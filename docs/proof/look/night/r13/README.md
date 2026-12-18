# Look, round thirteen: the shot's line clear, the cost of a death on the row of faces

Stranger H's verdict, against the screen: "I fired 12 shots ... Targets vanished from the next frame", and "each death cost nothing I could see". This round keeps the shot's line clear and shows on the row of faces what R129 costs. It also adds four smaller things.

## 1. The shot's line is clear

The rifle the night draws is the brochure's (`src/assets/looks/brochure/equipment.ts` `carry`). Its fire pose stood the rifle on the line at x 0 and kicked the muzzle up into it. For the 0.3 s after a shot, the receiver and rear sight covered the animal that was shot. The fire pose in `src/assets/firstperson/pose.ts` is shadowed by the brochure in every look, so it is left as it was. The rifle now fires from low right with the muzzle along the line. Its kick goes back, down and out to the right. The muzzle flash stands at that muzzle (`LOOK.muzzleAhead/Right/Below`).

On the print, the held rifle and hands cover this much of an animal on the line (1.2 m across, 1.1 m tall), at every 1/12 of the kick (`src/assets/looks/brochure/firePose.test.ts`):

| distance | before | after |
|---|---|---|
| 6 m | 0.88-0.99 | 0 |
| 8, 10, 13 m | 0.98-1.00 | 0 |

On the built page, lane/actors' twelve screen-player hits (their `.audit/r5/pick5`) were measured with `DRIVE_NO_BUILD=1 node tools/look/shot-share.ts <out> <states> --fps 4|30 --seconds 0.3`. Both builds are lane/look merged with lane/actors, with only the pose and the flash differing. The tool counts the share of the hit animal's print pixels that shows in the first frame after the shot. Seven of the twelve shots are not steady on this machine: the same moment drawn twice differs by thousands of pixels. The five that are steady:

| shot | 4 fps before | 4 fps after | 30 fps before | 30 fps after |
|---|---|---|---|---|
| exposed 17971 (live) | 0/193 | 193/193 | 0/144 | 147/147 |
| exposed 17981 (kill) | 0/156 | 156/156 | 0/194 | 202/202 |
| exposed 7906 (kill) | 0/37 | 37/37 | 6/37 | 37/37 |
| sprawling 6191 (live) | 5/444 | 1045/1045 | 429/429 | 995/995 |
| sprawling 6201 (kill) | 215/514 | 703/703 | 519/519 | 781/781 |

`01-the-shot-at-4fps-before-and-after-exposed-17981.jpg` shows the aimed frame and the frame 0.25 s after the shot, before and after the change. Before, the frame after the shot is rifle. After, the raptor is in it, red and falling.

## 2. The row of faces starts whole; a death costs a man you see go

- **The row starts whole.** The view's rows (`src/core/view/cuts.ts`, gameplay's `level.detail.cuts`) cross out each member the opening takes, at the moment it takes him. `node tools/look/row.ts cut13-compact.json <out>` (the built page, the opening played a tick at a time) gives these counts:
  - 6/6 at the cut, with nothing shown.
  - 5/6 at 1.57 s, when the claw has Okafor.
  - 4/6 at 1.97 s into the outside beat, with Reyes.

  The row shows at each crossing, with that face outlined and named. See `02-...jpg`.
- **A man a death costs is crossed as the view comes back.** The kept last sight still holds the row as it was. `node tools/look/wake.ts death-compact.json <out> --fps 30` shows 4/6 through the last sight, then 3/6 with Marsh outlined and named from the first live frame, beside R119's line. See `05-...jpg`.
- **A night begun again** is the rules' `reloaded.nightLost`, which the view passes on as `FirstPersonView.again`. The row shows whole, and the eye holds on the bunker door for 1.2 s while the door swings shut behind you, as it did in the opening. Then the view comes back. No words are added beyond R119's line. This is tested in `src/game/fp/death.test.ts` and `src/core/view/way.test.ts`, but not framed on the page: no saved state ends a night.

## 3. A hold a member interrupts

R123's shield lets go of the hold while a member is in front of you. If E is still held at a relay in reach, the bar stays up with its progress, dimmed to `BREACH_HUD.holdWaits`. The words stay those of the hold ("Restoring the relay: n of m s"). The hold goes on by itself when it can. The check runs through the rules: `src/core/view/help.test.ts` "a hold a member stops".

## 4. The banner lamp

At night the walk lamp (`prop.lamp`, and every banner post) is one dark post from foot to head. The teal foot under a gold band and the teal head under the brim are gone. Its banner stays lit by its torch. The change is one file of art's, `src/assets/looks/brochure/assets/prop.lamp.ts`, tested in `lampNight.test.ts`. No frame was taken.

## 5. Waking faces what you woke at

After R80's last sight, the eye looks at what you woke at (`FirstPersonView.wakeAt`) for 0.5 s: the bunker door, a station's lit window or the strongpoint. It then turns the short way to your own aim by 1.0 s (`WAKE_TURN`). Gameplay's ask about the save's yaw stays open. In `05-waking-at-the-door-30fps-...jpg` the eye is on the bunker door under the red beat and R119's line, and has turned back by 2.7 s. At 4 fps (`05-the-same-at-4fps-every-frame.jpg`), the door is in the 2.00 and 2.25 s frames, the turn is in the 2.50 and 2.75 s frames, and your aim is in the 3.00 s frame.

## 6. The first view of a night

Each place the lead can name needs a walk field over the whole nav grid. The first view with the map in hand built all of them at once. During the opening's outside and map beats, each view now builds the next field not yet made, after first building the nav grid and its weights in a view of their own. `node tools/look/hitch.ts` plays a view a tick from the cut, as the screen does:

| park | first view with the map, before | after | worst view in the opening, after |
|---|---|---|---|
| compact | 875 ms | 28 ms, 10 ms | 272 ms, 136 ms |
| exposed | 627 ms | 6 ms, 6 ms | 81 ms, 138 ms |
| sprawling | 792 ms | 12 ms, 1 ms | 250 ms, 154 ms |

The two "after" figures are two runs. A field takes 60-230 ms under this load, about one long view each in the outside beat, where the game owns the view.
The load average was 23-28 while measuring.
