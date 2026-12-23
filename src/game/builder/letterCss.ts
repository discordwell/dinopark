/** A party's letter on its sheet, as the builder, the running zoo's post and the island's post (running/hud.ts) all show it. */
import { cream } from '../../assets/looks/brochure/ui/print.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'

export const LETTER_CSS = `
.fb-letter{left:50%;top:50%;transform:translate(-50%,-58%) scale(1.5);width:352px;height:174px;padding:0;border:0;border-radius:0;background:none;box-shadow:1px 5px 0 #03263355;font:16px Arial,sans-serif}
.fb-letter>svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter>*{position:absolute;white-space:nowrap}
.fb-letter .seal{left:13px;top:9px;width:62px;height:62px}
.fb-letter .seal svg{width:100%;height:100%;display:block}
.fb-letter strong{left:82px;top:22px;font:700 21px Georgia,serif}
.fb-letter .says{left:27px;top:75px;font-size:18px}
/* The landing's line is longer than the card (the seventeenth play: "other." stood off its right edge): it wraps in two. */
.fb-letter .says.wrap{width:300px;white-space:normal;font-size:16px;line-height:1.1;top:70px}
/* The note's paper covers the sheet's two ruled lines from where they start (x 23): from 27 it left their ends
   showing, a stray "=" before "The night took" (stranger U, round twenty-one). */
.fb-letter .note{left:23px;top:98px;font:600 13px Arial,sans-serif;color:#45616a;background:${cream};padding:0 4px}
/* A note longer than the room left of the date (the investors' towers) is printed on the letter itself, under its
   number: the sheet is taller (round twenty: the slip under the card read as a sticker beside its button). Round
   twenty-one: art's tall sheet, the whole card; the note under its rule, as brochure.md places it. */
.fb-letter.tall{height:${FB_VIEW.tallLetterPixels}px}
.fb-letter .note.long{left:27px;top:174px;width:300px;white-space:normal;font:700 13px/16px Arial,sans-serif;color:#123849;background:none;padding:0}
.fb-letter .note.why{display:flex;align-items:center;gap:4px;top:95px;font-size:12px;color:#b3261e}
.fb-letter .note.why svg{width:24px;height:18px;flex:none}
.fb-letter .guests{left:27px;top:114px;display:flex;align-items:center;gap:7px;font-weight:800;font-size:30px;font-variant-numeric:tabular-nums}
.fb-letter .guests em{font:600 15px Arial,sans-serif;color:#45616a;font-style:normal}
.fb-letter .guests span{font-size:60%;color:#45616a;font-weight:600}
.fb-letter .guests svg{width:36px;height:32px}
.fb-letter .date{left:253px;top:95px;width:76px;height:59px;transform:rotate(-6deg)}
.fb-letter .date svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter .date b{position:absolute;left:0;right:0;top:6px;text-align:center;color:#fff5d5;font-size:10px;letter-spacing:.06em}
.fb-letter .date span{position:absolute;left:0;right:0;top:24px;text-align:center;font:800 28px Georgia,serif}
.fb-letter button.go{left:auto;right:-6px;bottom:-34px;font-size:14px;padding:4px 14px}
/* Right of the guests line, not over it (stranger I, 126, 298: A DAY LATE covered the ask's number): on a
   verdict the line is set smaller, so the count and the ask end before the stamp. */
.fb-letter:has(.stamp) .guests{font-size:24px}
.fb-letter .stamp{left:232px;top:96px;padding:2px 10px;border:4px solid currentColor;border-radius:6px;font:900 30px Georgia,serif;letter-spacing:.08em;transform:rotate(-12deg);opacity:.86}
.fb-letter .stamp.met{color:#148363}
.fb-letter .stamp.missed{color:#ed4034}
.fb-letter .stamp.bridge{color:#c86a00;font-size:24px}
.fb-letter .stamp.late{color:#c86a00;font-size:20px}
.fb-letter .stamp small{display:block;font:700 12px Arial,sans-serif;letter-spacing:0;text-align:center}
.fb-letter .rounds{left:auto;right:30px;top:147px;display:flex;gap:2px}
.fb-letter .rounds span{position:relative;width:21px;height:21px}
.fb-letter .rounds span svg{width:100%;height:100%;display:block}
.fb-letter .rounds span.missed{opacity:.35}
.fb-letter .rounds span.missed::after{content:'';position:absolute;left:3px;right:3px;top:9px;height:3px;background:#ed4034;transform:rotate(-35deg)}
.fb-letter .secs{left:14px;right:14px;top:178px;display:flex;flex-direction:column;gap:5px;white-space:normal;background:#fff5d5;border:2px solid #123849;border-radius:4px;padding:7px 9px;box-shadow:1px 3px 0 #03263355}
.fb-letter .sec{display:flex;gap:8px;align-items:center;font-size:12.5px;line-height:1.25;white-space:normal}
.fb-letter .sec svg{width:34px;height:26px;flex:none}
.fb-letter.act{top:24px;transform:translate(-50%,0) scale(1.25);transform-origin:top center}
.fb-letter .secs button.go{position:static;align-self:flex-end;margin-top:2px}
`
