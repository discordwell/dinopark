# Night 3

I opened the night with `packnight.sh B 3` and closed it at night clock 1801.5 with `packnight.sh B end 3`, which printed "night 3 saved and closed". I did not escape. I lit 1 of 3 bolts, at n1732, with 70 seconds left.

Frame rate (op=fps): 26.4 at n12.8, 26.1 at n446, 7.8 at n1000 (taken while paused), 18.0 at n1346, 14.9 at n1606. I missed the checks due near n300, n700 and n1300 while I was stuck at the water.

The frames are in `frames/`, named `n3-NNN.jpg`.

## What changed from night 2

- The HUD showed three bolts, not four, and the first one was boxed in red (n3-002). The map still showed four markers (n3-023, n3-077).
- The map was laid out differently again. I started at the white V (the security booth) with the helicopter close by on my right (n3-002).
- The opening showed a blue raptor with a red splash at a plaza (n3-001).

## Counts

The counts come from the sound record (deduplicated by time) and the frames.

| | count | notes |
|---|---|---|
| Times I was hurt | 8 | `player.hurt` sounds. One of them ended in a death (n1587) |
| Hurts by something I saw for 1 s or more before it hit | 2 | n1608 and n1619. Both raptors were already in view when I woke after the death (n3-104) |
| Others lost | 6 | `member.die` sounds: n62, n260, n272, n1499, n1611 and n1622. I saw one of them on screen, a raptor on a guard at the respawn (n3-104) |
| B (bored, 60 s or more) | 2 | n517-616 bumping along water and a pier; n653-858 penned between red rails and water |
| L (lost) | 3 | n150-239; n313-1000 (both B stretches fall inside it); n1251-1446 at the river |
| A (afraid) | 6 | n46 the raptor under a marker (n3-007), n62 (n3-009), n256 (n3-030), n1495 the red frill (n3-097), n1584 the red frill at the fence (n3-102), n1606 raptors at the respawn (n3-104) |

## Timeline

- n12-40: The opening, then the map (n3-001, n3-002). I ran at the marker ahead-right. Water stopped me, and a red glow showed at the left edge (n3-004).
- n46-62: A raptor stood under a marker by a striped kiosk (n3-007). I wounded it and then killed it (n3-008). A small crested raptor bit me at the kiosk, and a guard came and died (n3-009).
- n127-161 L1: An 'M' key prompt showed by my gun, and a big dark-red ball stood at the right (n3-019). The map showed me in an orange patch (n3-023). The ball then filled the view (n3-025).
- n216-278: Raptors bit me twice (n3-030, n3-032). Two more guards died. I fired four rounds, killed nothing I could see, and ran out (n3-031).
- n313-1000 L2: The ammo was across water and fences. For eleven minutes I bumped along water edges, a pier and red rails (n3-035 to n3-051). At n655 the map showed me outside the park's edge (n3-054). At n851 I got out by turning on each bump, onto a lamp path (n3-057).
- n942: A marker stood in front of a big pale-blue see-through box in the fog (n3-064).
- n983-1000: `rack.take:2` by a plaza and a lit security booth (n3-066). Inside the booth was a poster of an animal (n3-067).
- n1000-1010: The helicopter building (n3-070, n3-071). It has a striped barrier with a red symbol. Holding E did nothing. I read it as "light the bolts first".
- n1155-1290 L3: The map put the nearest bolt on the river just across from me (n3-077, n3-083). Its marker had the dotted line that means close, but it was over the water each time (n3-078 to n3-085). Red ripples showed in the water (n3-079).
- n1290-1446: I chased another marker down a lamp path past a kiosk with a big yellow arrow sign. It vanished by a picnic table (n3-089, n3-093, n3-094).
- n1495-1587: A red-frilled animal came from the dark at my left. The last guard died killing it (n3-097). A tan one hurt me in my face, and I wounded it and then missed (n3-098, n3-099). It limped after me. Another red frill stood over a fence while I had no rounds and killed me (n3-102).
- n1587-1622: I woke with four guards and a full rifle (n3-103). Raptors were already on a guard in front of me. I was hurt twice, and two guards died killing two raptors (n3-104, n3-105).
- n1640-1732: I ran to a close marker and found a machine under an arch with a speaker symbol (n3-106, n3-109). Holding E from a few steps away did nothing. One step closer, `relay.hold` and then `job.done:1`. The first bolt turned yellow and the HUD grew (n3-110).
- n1745-1801: Two more markers were in view (n3-111). I ran at one past a board showing the helicopter's bolts (n3-112) and did not reach it before the end.

## When I was hit or hit something: my first reading, word for word

- HIT1 n49: "First shot wounded it (pack.wound), the second killed it (die); 4 rounds." (n3-008)
- HURT1 n62: "Bumping into a palm by the kiosk, blood all round; a small crested raptor stands at the kiosk's foot ahead; a guard came and died." (n3-009)
- HURT2 n256: "A raptor with orange eyes stands at my left hand, another's eyes glow at the far left; I was bitten, no blood frame yet." (n3-030)
- HIT2 and HIT3 n260: "I fired twice; a guard in a red cap walks right through my line of fire ahead; a raptor shape at far left; nothing says what my shots hit." (n3-031)
- HURT4 n1495: "Something with a red fan around its head came out of the dark at my left and I was hit before I saw it." (n3-097)
- HURT5 and HIT6 n1507-1509: "I fired at the one in my face and the game said I wounded it, but it was still there." (n3-098)
- HURT6 n1584: "It was standing over the fence roaring and I had nothing left to shoot." (n3-102)

HURT3 (n272), HURT7 (n1608), HURT8 (n1619) and the misses at n278, n1519 and n1609 have notes but no sentence. I knew of most of them only from the sounds.

## What I thought I was doing

- Minute 2 (n120): I wrote nothing at the time. From the notes, I was doing what I did at minute 5: getting rounds before going for the bolts.
- Minute 5 (n300): "Get rounds, then light three bolts by holding E at the machine under each marker, then go to the helicopter. I know it from nights 1 and 2."
- Minute 10 (n600): "Get rounds, then light three bolts at the markers' machines, then the helicopter; I know it from nights 1-2. I have no rounds and no bolt; I am boxed in by water and the ammo arrow points behind me whichever way I face." (n3-046, n3-047)

## The animals

- Raptors, blue ones and red-crested ones, waited at the start and at the respawn. Each guard who came killed one and died (n3-009, n3-104).
- A small crested raptor stood at a kiosk's foot and bit when I bumped near it (n3-009).
- Red-frilled animals came out of the dark fast. One stood behind a fence and roared before it killed me (n3-097, n3-102).
- A tan animal I wounded did not die. It limped after me for a minute (`animal.limp`, `pack.follow`).

## Unexplained this night

1. The orange patch I stood in on the map (n3-023).
2. The huge dark-red ball that filled the view (n3-019, n3-025).
3. The 'M' key prompt by my gun (n3-019). I already knew M shows the map.
4. The big pale-blue see-through box in the fog behind a marker (n3-064).
5. The poster of an animal with lines of text in the security booth (n3-067). Holding E there did nothing.
6. The striped barrier with a red symbol at the helicopter building (n3-071).
7. Red ripples in the water (n3-079).
8. The big yellow arrow sign on a kiosk (n3-093).
9. The red glow at one edge of the screen (n3-004, n3-103). I guess it shows where danger is.
10. Why the first HUD bolt was boxed in red (n3-002), and why the map showed four bolt markers when the HUD showed three (n3-077).
11. The speaker symbol on the bolt machine (n3-110).
12. Explained this night: the grey arms at the bottom corners (n3-096) are my own hands. Bolts light only when I stand right at the machine.

(In `.audit/notes.md` a few frames are cited by the wrong number: "n3-060 map frame 077" is n3-077, "n3 frame 083" is n3-083, and "n3 frame 104" is n3-104.)
