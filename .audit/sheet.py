"""sheet.py OUT COLS WIDTH pic...   pictures on one sheet, each WIDTH wide; a pic may be cut: file@x,y,w,h in shares of it"""
import sys
from PIL import Image

out, cols, wide, pics = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = []
for p in pics:
    f, _, cut = p.partition("@")
    im = Image.open(f).convert("RGB")
    if cut:
        x, y, w, h = (float(v) for v in cut.split(","))
        im = im.crop((int(x * im.width), int(y * im.height), int((x + w) * im.width), int((y + h) * im.height)))
    ims.append(im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS))
rows = [ims[i : i + cols] for i in range(0, len(ims), cols)]
sheet = Image.new("RGB", (cols * (wide + 4), sum(max(i.height for i in r) + 4 for r in rows)), "white")
y = 0
for r in rows:
    for k, im in enumerate(r):
        sheet.paste(im, (k * (wide + 4), y))
    y += max(i.height for i in r) + 4
sheet.save(out, quality=78)
print(sheet.size)
