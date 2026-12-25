"""Extract the crystal icons from the gallery into a transparent raster source page."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
HTML_PATH = ROOT / "cursor-gallery.html"
OUT_PATH = Path(__file__).resolve().parent / "cursor-export.html"

html = HTML_PATH.read_text(encoding="utf-8")
defs_match = re.search(r'<svg class="svg-defs".*?</svg>', html, re.S)
if defs_match is None:
    raise SystemExit("shared SVG defs not found")
defs = defs_match.group(0)
svgs = re.findall(r'<svg class="cur".*?</svg>', html, re.S)
if len(svgs) != 16:
    raise SystemExit(f"expected 16 icons, found {len(svgs)}")

# The mirror-image diagonal resize is required for Windows' NESW role.
nesw = (
    '<svg class="cur" viewBox="0 0 128 130" aria-label="水晶双向箭头 NESW">'
    '<g transform="rotate(-45 64 64) translate(64 64) scale(1.1) translate(-64 -64)">'
    '<use href="#biArrowCrystal"/></g></svg>'
)
items = [(f"icon-{i+1:02d}", svg) for i, svg in enumerate(svgs)]
items.append(("icon-14-nesw", nesw))

style = """
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: transparent !important; }
body { display: grid; grid-template-columns: repeat(4, 512px); grid-auto-rows: 520px;
       width: 2048px; }
.svg-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.cell { display: flex; align-items: center; justify-content: center;
        width: 512px; height: 520px; overflow: hidden; background: transparent; }
.cell svg.cur { display: block; width: 512px; height: 520px; overflow: visible;
               filter: none !important; }
"""

parts = [
    "<!doctype html>",
    '<html lang="zh-CN"><head><meta charset="utf-8">',
    f"<style>{style}</style></head><body>",
    defs,
]
for key, svg in items:
    parts.append(f'<div class="cell" data-icon="{key}">{svg}</div>')
parts.append("</body></html>")
OUT_PATH.write_text("\n".join(parts), encoding="utf-8")
print(f"wrote {OUT_PATH} with {len(items)} icons")
