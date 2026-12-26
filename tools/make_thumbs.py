"""Makes the small cover copies in thumbs/ from the first picture of every review.

Run after adding pictures to images/:  python3 tools/make_thumbs.py   (needs Pillow)
A cover without a small copy still works: the app then loads the full picture.
"""
import json
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
line = next(l for l in (ROOT / "index.html").read_text(encoding="utf8").splitlines() if l.startswith("Promise.resolve({"))
data, _ = json.JSONDecoder().raw_decode(line[line.index("{"):])
covers = sorted({g["images"][0] for g in data["games"] if g.get("images")})
out = ROOT / "thumbs"
out.mkdir(exist_ok=True)
made = 0
for src in covers:
    target = out / pathlib.Path(src).name
    if target.exists() or not (ROOT / src).exists():
        continue
    im = Image.open(ROOT / src).convert("RGB")
    im.thumbnail((480, 720))
    im.save(target, "webp", quality=72, method=6)
    made += 1
print(f"{len(covers)} covers, {made} small copies made")
