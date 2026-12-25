"""Generate the DSH Client plugin: app cursor overrides + motion trail/stardust effects."""
from __future__ import annotations

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKIN = ROOT / "cursor-skin"
PLUGIN = ROOT / "crystal-app-cursors"
FRAMES = SKIN / "preview" / "frames"
TEMPLATE = Path(__file__).resolve().parent / "client-template.js"

manifest = json.loads((SKIN / "cursors-manifest.json").read_text(encoding="utf-8"))
by_role = {item["cursor"]: item for item in manifest["cursors"] if not item["install"]}


def uri(role: str, size: int = 32) -> str:
    raw = (FRAMES / f"{by_role[role]['id']}-{size}.png").read_bytes()
    return "data:image/png;base64," + base64.b64encode(raw).decode("ascii")


def hot(role: str) -> str:
    hx, hy = by_role[role]["frames"]["32"]["hotspot"]
    return f"{hx} {hy}"


# 64 px copies are only for canvas afterimages; they use the hotspot of that exact frame.
sprite_data = {}
for item in manifest["cursors"]:
    hx, hy = item["frames"]["64"]["hotspot"]
    raw = (FRAMES / f"{item['id']}-64.png").read_bytes()
    sprite_data[item["cursor"]] = {
        "src": "data:image/png;base64," + base64.b64encode(raw).decode("ascii"),
        "hx": hx,
        "hy": hy,
    }

js = TEMPLATE.read_text(encoding="utf-8")
js = (js.replace("__COL_RESIZE__", uri("col-resize")).replace("__COL_RESIZE_HOT__", hot("col-resize"))
        .replace("__GRAB__", uri("grab")).replace("__GRAB_HOT__", hot("grab"))
        .replace("__GRABBING__", uri("grabbing")).replace("__GRABBING_HOT__", hot("grabbing"))
        .replace("__ZOOM_IN__", uri("zoom-in")).replace("__ZOOM_IN_HOT__", hot("zoom-in"))
        .replace("__SPRITE_DATA__", json.dumps(sprite_data, separators=(",", ":"))))

leftovers = [key for key in ("__COL_RESIZE__", "__GRAB__", "__GRABBING__", "__ZOOM_IN__", "__SPRITE_DATA__") if key in js]
if leftovers:
    raise SystemExit(f"unreplaced template markers: {leftovers}")

(PLUGIN / "client.js").write_text(js, encoding="utf-8")
print("wrote", PLUGIN / "client.js", len(js), "chars")
