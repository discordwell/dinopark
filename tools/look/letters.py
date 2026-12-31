"""The park's day lettering, cut from the Barlow that lies in the repository: writes src/assets/looks/brochure/barlow.ts, each letter's outlines as corners.
   python3 -m venv /tmp/v && /tmp/v/bin/pip install fonttools brotli && /tmp/v/bin/python tools/look/letters.py"""
from pathlib import Path
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-+/?.,!&…$'"
font = TTFont(ROOT / 'src/game/paper/fonts/BarlowSemiCondensed-SemiBold.woff2')
glyphs, cmap, width = font.getGlyphSet(), font.getBestCmap(), font['hmtx']

def plain(ring, off=26):
    """Without the corners nobody sees: none that lies nearer than so many thousandths to the line between its neighbours that stay."""
    def keep(a, b):
        (ax, ay), (bx, by) = ring[a], ring[b % len(ring)]
        long = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5
        far, at = max(((abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long if long else ((x - ax) ** 2 + (y - ay) ** 2) ** .5), i) for i, (x, y) in enumerate(ring[a + 1:b], a + 1)) if b - a > 1 else (0, 0)
        return keep(a, at) + [at] + keep(at, b) if far > off else []
    half = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
    return [ring[i] for i in [0] + keep(0, half) + [half] + keep(half, len(ring))]

def cut(name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    rings, ring = [], []
    for op, args in pen.value:
        if op == 'moveTo': ring = [args[0]]
        elif op == 'lineTo': ring.append(args[0])
        elif op == 'qCurveTo':
            # On-curve points lie half way between two of the others; each piece is taken for two straight ones.
            off, end = list(args[:-1]), args[-1]
            for i, c in enumerate(off):
                to = end if i == len(off) - 1 else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                a = ring[-1]
                ring += [((a[0] + 2 * c[0] + to[0]) / 4, (a[1] + 2 * c[1] + to[1]) / 4), to]
        elif op in ('closePath', 'endPath'):
            if ring[0] == ring[-1]: ring.pop()
            rings.append(plain(ring))
    return ';'.join(' '.join(f'{round(x)} {round(y)}' for x, y in r) for r in rings)

rows = [f"  {c!r}: [{width[cmap[ord(c)]][0]}, '{cut(cmap[ord(c)])}']," for c in CHARS]
rows = [r.replace('"\'"', '"\'"') for r in rows]
(ROOT / 'src/assets/looks/brochure/barlow.ts').write_text(
    "/** Barlow Semi Condensed, semi-bold, as corners: made by tools/look/letters.py from the typeface beside src/game/paper/fonts/OFL-barlowsemicondensed.txt (SIL Open Font License 1.1). A letter's advance and its rings, in thousandths of the type's size, y up. */\n"
    "export const BARLOW: Readonly<Record<string, readonly [advance: number, rings: string]>> = {\n" + '\n'.join(rows) + "\n}\n/** How high its capitals are. */\nexport const BARLOW_CAP = 700\n")
print(len(rows), 'letters')
