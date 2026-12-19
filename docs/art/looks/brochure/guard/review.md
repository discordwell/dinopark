# Night duty

[Play the clips](../../../../../look-guard.html) · [Beats, placement and ground](../../brochure.md#the-guard-who-saves-you) · [Camera](../../../../../src/lookspage/guard/photo.ts)

Read left to right across each row. Each frame is 1280 × 800 from a stationary 1.65 m eye. A fixed 11.75° downward look keeps the impact and floor in one view. The game’s 52° lens, fog, colour, sight blur, RGB555 print and pressed hands run at 288 × 180 for this aspect. Two ordinary walk lamps light the path. The distance pairs revisit the settled pose at 3 and 20 m. For the apex the distance is to the fallen guard’s depth. The eighth frame shows the rise after the 20 s hold.

| Approach | First strip | Revised strip | First distances | Revised distances |
|---|---|---|---|---|
| Side | [A](first/side.png) | [B](final/side.png) | [A](first/side-rest.png) | [B](final/side-rest.png) |
| Right | [A](first/right.png) | [B](final/right.png) | [A](first/right-rest.png) | [B](final/right-rest.png) |
| Shoulder | [A](first/shoulder.png) | [B](final/shoulder.png) | [A](first/shoulder-rest.png) | [B](final/shoulder-rest.png) |
| Ahead | [A](first/ahead.png) | [B](final/ahead.png) | [A](first/ahead-rest.png) | [B](final/ahead-rest.png) |
| Dilophosaurus, side | [A](first/sails.png) | [B](final/sails.png) | [A](first/sails-rest.png) | [B](final/sails-rest.png) |
| Dilophosaurus, shoulder | [A](first/pass.png) | [B](final/pass.png) | [A](first/pass-rest.png) | [B](final/pass-rest.png) |
| Dilophosaurus, ahead | [A](first/chase.png) | [B](final/chase.png) | [A](first/chase-rest.png) | [B](final/chase-rest.png) |
| Apex | [A](first/apex.png) | [B](final/apex.png) | [A](first/apex-rest.png) | [B](final/apex-rest.png) |

## Reading without captions

My own check, without a player test. In A the eyes turned, but the hands sank on the shot. That could pass for the player taking a blow. The distant man disappeared behind the leap. The long jaws reached him before takeoff and the fallen bodies almost vanished at 20 m. The first apex still looked ready to bite during the hold.

In B the player's sleeves and front sight stay put. Frames 3–6 give me the choice on both sides of the encounter. The animal looks away, the uniform runs into the gap, the feet leave the road and the guard throws up his free arm. The shoulder shield is the clearest sign of whose man it is. On the long approach the extra space before the leap lets me see him stand and shoot. The low, wider turn keeps the six-metre hunter’s sails clear of the guard until contact. I moved the apex’s weight onto its breast so the next open mouth reads as recovery.

I kept the gun independent of the body’s floor contact. The former solution propped the shoulder up on the barrel. A small pool anchors the uniform, and a stronger lamp reflection carries its colour through the far print. **The weakest view is the right entry at rest.** The player's rifle crosses the fallen guard. At 20 m I can separate two low shapes under the lamps. I need the closer view for the dropped rifle and the man's identity. A dark verge has less to work with.

## Reproduce

Run `node src/lookspage/guard/shots.ts final` for sequential captures. Append a view name such as `side` for one strip and distance pair. The first pack pass is preserved at `a9676e70`. The page scrubs the current clips and switches the photographs with **First pass**. It is silent. The game supplies the shot and impact sounds.

The revised packs use −.50, 0, .245 (.32 ahead), .53 (.42 shoulder, 1.02 ahead), 41% of flight, meeting +.07, meeting +.55 and down. Apex uses −.50, 0, .35, .80, 1.38, 2, 2.65 and 24.50 seconds. I used beat samples so a short turn and a long collapse each get a frame.

No added geometry, textures or material draws on the rigs. The night guard uses at most 1,332 triangles in eight calls, raptor 2,201, sails 2,253 and apex 2,348 in seven each. The existing flash costs 48 triangles for one draw, one light slot. The existing ground stain uses 79 triangles in one draw. These effects occur at separate beats.
