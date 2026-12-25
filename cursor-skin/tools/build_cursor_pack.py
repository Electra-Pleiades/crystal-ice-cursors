"""Build the Crystal Ice Windows cursor pack from the transparent icon sheet.

The cursors are 32-bit RGBA .cur files with five resolutions (128, 96, 64, 48, 32).
Each crystal gets a narrow dark-navy cutline for contrast plus a blue-white outer
fluorescent halo. For the prohibition mark the halo is driven by the opaque crystal
ring + slash only, never by the 20%-opacity fluorescent-blue fill behind it.
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SKIN = Path(__file__).resolve().parents[1]
SOURCE = Path(__file__).resolve().parent / "icons-source.png"
CURSORS = SKIN / "cursors"
FRAMES = SKIN / "preview" / "frames"
SIZES = (128, 96, 64, 48, 32)

# Hotspots are in the 128 x 130 gallery SVG coordinate system.
ICONS = [
    {"source": 0, "id": "01-arrow", "name": "普通箭头", "cursor": "default",
     "file": "arrow.cur", "role": "Arrow", "role_zh": "正常选择", "install": True, "hotspot": (32.0, 14.0)},
    {"source": 1, "id": "02-pointer", "name": "手形", "cursor": "pointer",
     "file": "hand.cur", "role": "Hand", "role_zh": "链接选择", "install": True, "hotspot": (47.0, 9.0)},
    {"source": 2, "id": "03-text", "name": "文本选择 I 形", "cursor": "text",
     "file": "text.cur", "role": "IBeam", "role_zh": "文本选择", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 3, "id": "04-help", "name": "问号帮助", "cursor": "help",
     "file": "help.cur", "role": "Help", "role_zh": "帮助选择", "install": True, "hotspot": (18.24, 8.48)},
    {"source": 4, "id": "05-col-resize", "name": "左右调整", "cursor": "col-resize",
     "file": "col-resize.cur", "role": None, "role_zh": None, "install": False, "hotspot": (64.0, 64.0)},
    {"source": 5, "id": "06-move", "name": "四向移动", "cursor": "move",
     "file": "move.cur", "role": "SizeAll", "role_zh": "移动", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 6, "id": "07-nwse-resize", "name": "斜向缩放", "cursor": "nwse-resize",
     "file": "diag-nwse.cur", "role": "SizeNWSE", "role_zh": "沿对角线调整大小 1", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 7, "id": "08-zoom-in", "name": "放大", "cursor": "zoom-in",
     "file": "zoom-in.cur", "role": None, "role_zh": None, "install": False, "hotspot": (52.0, 53.0)},
    {"source": 8, "id": "09-grab", "name": "张开的手", "cursor": "grab",
     "file": "grab.cur", "role": None, "role_zh": None, "install": False, "hotspot": (75.0, 80.0)},
    {"source": 9, "id": "10-grabbing", "name": "握紧 · 抓取中", "cursor": "grabbing",
     "file": "grabbing.cur", "role": None, "role_zh": None, "install": False, "hotspot": (66.0, 80.0)},
    {"source": 10, "id": "11-crosshair", "name": "十字准星", "cursor": "crosshair",
     "file": "crosshair.cur", "role": "Crosshair", "role_zh": "精确选择", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 11, "id": "12-not-allowed", "name": "禁止", "cursor": "not-allowed",
     "file": "not-allowed.cur", "role": "No", "role_zh": "不可用", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 12, "id": "13-progress", "name": "后台处理中", "cursor": "progress",
     "file": "working.cur", "role": "AppStarting", "role_zh": "后台运行", "install": True, "hotspot": (25.76, 13.52)},
    {"source": 13, "id": "14-wait", "name": "等待 / 忙", "cursor": "wait",
     "file": "busy.cur", "role": "Wait", "role_zh": "忙", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 14, "id": "15-ew-resize", "name": "列宽调整", "cursor": "ew-resize",
     "file": "resize-we.cur", "role": "SizeWE", "role_zh": "水平调整大小", "install": True, "hotspot": (64.0, 64.0)},
    {"source": 15, "id": "16-ns-resize", "name": "行高调整", "cursor": "ns-resize",
     "file": "resize-ns.cur", "role": "SizeNS", "role_zh": "垂直调整大小", "install": True, "hotspot": (64.0, 64.0)},
    # Windows has a second diagonal-resize role; this is the same crystal arrow mirrored.
    {"source": 16, "id": "14-nesw-resize", "name": "另一斜向缩放（补齐系统槽位）", "cursor": "nesw-resize",
     "file": "diag-nesw.cur", "role": "SizeNESW", "role_zh": "沿对角线调整大小 2", "install": True, "hotspot": (64.0, 64.0)},
]

OUTLINE = (6, 35, 64)          # deep navy cutline for contrast on white backgrounds
GLOW_OUTER = (118, 222, 255)    # pale blue-white outer haze
GLOW_CORE = (255, 255, 255)    # bright white inner rim


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    return image.getchannel("A").getbbox()


def downsample_rgba(image: Image.Image, size: int) -> Image.Image:
    """LANCZOS downsample in premultiplied-alpha space so glow keeps its colour."""
    arr = np.asarray(image.convert("RGBA"), dtype=np.float32)
    premult = arr.copy()
    premult[:, :, :3] *= premult[:, :, 3:4] / 255.0
    channels = []
    for i in range(4):
        ch = Image.fromarray(premult[:, :, i], mode="F")
        channels.append(np.asarray(ch.resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32))
    out = np.stack(channels, axis=-1)
    alpha = np.clip(out[:, :, 3:4], 0, 255)
    rgb = np.divide(out[:, :, :3] * 255.0, alpha, out=np.zeros_like(out[:, :, :3]), where=alpha > 0)
    rgba = np.concatenate([np.clip(rgb, 0, 255), alpha], axis=-1)
    return Image.fromarray(np.rint(rgba).astype(np.uint8), "RGBA")


def make_frame(source: Image.Image, box: tuple[int, int, int, int], hotspot: tuple[float, float], size: int):
    """Scale one icon into a square cursor frame and add its cutline + blue-white glow."""
    x0, y0, x1, y1 = box
    sw, sh = x1 - x0, y1 - y0
    ss = size * 4
    outline_px = max(1.0, size * 0.022)
    outline_r = max(1, round(outline_px * 4))
    glow_sigma = max(1.5, size * 0.05)
    glow_extent = glow_sigma * 2.2
    margin = math.ceil(outline_px + glow_extent + 0.4)
    fit = size - margin * 2
    fit_ss = fit * 4
    scale = min(fit_ss / sw, fit_ss / sh)
    nw, nh = max(1, round(sw * scale)), max(1, round(sh * scale))
    art = source.crop(box).resize((nw, nh), Image.Resampling.LANCZOS)
    ox, oy = (ss - nw) // 2, (ss - nh) // 2
    canvas = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    canvas.alpha_composite(art, (ox, oy))

    # Select the opaque crystal only. This matters for the prohibition glyph:
    # its 20%-opacity fluorescent-blue disc must keep a clean edge without a
    # halo or cutline; the ring and slash carry the glow instead.
    solid = canvas.getchannel("A").point(lambda a: 255 if a >= 128 else 0)

    # The dark cutline is the immediate border of the crystal silhouette.
    dilated = solid.filter(ImageFilter.MaxFilter(outline_r * 2 + 1))
    cutline = Image.new("RGBA", (ss, ss), OUTLINE + (0,))
    cutline.putalpha(dilated)

    # Two Gaussian layers start at the outside of that cutline: a blue outer haze
    # and a much tighter white-blue rim. They read as luminous blue-white fluorescence
    # on dark backgrounds while the dark border preserves contrast on light ones.
    sigma_ss = glow_sigma * 4.0
    outer_alpha = dilated.filter(ImageFilter.GaussianBlur(sigma_ss)).point(
        lambda a: min(255, round(a * 2.0))
    )
    outer = Image.new("RGBA", (ss, ss), GLOW_OUTER + (0,))
    outer.putalpha(outer_alpha)
    core_alpha = dilated.filter(ImageFilter.GaussianBlur(sigma_ss * 0.36)).point(
        lambda a: min(255, round(a * 2.2))
    )
    core = Image.new("RGBA", (ss, ss), GLOW_CORE + (0,))
    core.putalpha(core_alpha)

    layered = Image.alpha_composite(outer, core)
    layered = Image.alpha_composite(layered, cutline)
    layered = Image.alpha_composite(layered, canvas)
    out = downsample_rgba(layered, size)

    hx = ox + (hotspot[0] * 4.0 - x0) * (nw / sw)
    hy = oy + (hotspot[1] * 4.0 - y0) * (nh / sh)
    hx, hy = round(hx / 4.0), round(hy / 4.0)
    hx = min(max(hx, 0), size - 1)
    hy = min(max(hy, 0), size - 1)
    return out, (hx, hy)


def as_cur_frame(image: Image.Image, hotspot: tuple[int, int]) -> bytes:
    """Return a 32-bit BGRA DIB resource for a Windows .cur file."""
    img = image.convert("RGBA")
    w, h = img.size
    px = list(img.getdata())
    bgra = bytearray(w * h * 4)
    for i, (r, g, b, a) in enumerate(px):
        # Cursor DIBs use straight alpha; reserve the AND mask for old renderers.
        bgra[i * 4:i * 4 + 4] = bytes((b, g, r, a))
    xor = bytearray()
    stride = ((w + 31) // 32) * 4
    and_rows = []
    for y in range(h - 1, -1, -1):
        row_start = y * w * 4
        xor.extend(bgra[row_start:row_start + w * 4])
        row = bytearray(stride)
        for x in range(w):
            if bgra[row_start + x * 4 + 3] < 128:
                row[x // 8] |= 0x80 >> (x % 8)
        and_rows.append(row)
    and_mask = b"".join(and_rows)
    bi_size_image = len(xor) + len(and_mask)
    header = struct.pack(
        "<IiiHHIIiiII",
        40, w, h * 2, 1, 32, 0, bi_size_image, 0, 0, 0, 0,
    )
    return header + bytes(xor) + and_mask


def write_cur(path: Path, frames):
    blobs = [(img, hs, as_cur_frame(img, hs)) for img, hs in frames]
    header = struct.pack("<HHH", 0, 2, len(blobs))
    offset = 6 + 16 * len(blobs)
    directory = bytearray()
    data = bytearray()
    for img, (hx, hy), blob in blobs:
        w, h = img.size
        directory.extend(struct.pack(
            "<BBBBHHII",
            w if w < 256 else 0, h if h < 256 else 0, 0, 0, hx, hy, len(blob), offset,
        ))
        data.extend(blob)
        offset += len(blob)
    path.write_bytes(header + directory + data)


def main():
    CURSORS.mkdir(parents=True, exist_ok=True)
    FRAMES.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE).convert("RGBA")
    manifest = []
    for item in ICONS:
        idx = item["source"]
        row, col = divmod(idx, 4)
        cell = source.crop((col * 512, row * 520, (col + 1) * 512, (row + 1) * 520))
        box = alpha_bbox(cell)
        if box is None:
            raise RuntimeError(f"empty icon cell: {item['id']}")
        frames = []
        frame_info = {}
        for size in SIZES:
            frame, hot = make_frame(cell, box, item["hotspot"], size)
            frames.append((frame, hot))
            frame_info[str(size)] = {"hotspot": hot}
            frame.save(FRAMES / f"{item['id']}-{size}.png")
        write_cur(CURSORS / item["file"], frames)
        manifest.append({
            **{k: item[k] for k in ("source", "id", "name", "cursor", "file", "role", "role_zh", "install")},
            "sizes": list(SIZES),
            "hotspot_svg": list(item["hotspot"]),
            "frames": frame_info,
            "bytes": (CURSORS / item["file"]).stat().st_size,
        })
        print(f"{item['file']:<18} {manifest[-1]['bytes']:>7} bytes  hotspots: "
              + "  ".join(f"{s}={frame_info[str(s)]['hotspot']}" for s in SIZES))
    (SKIN / "cursors-manifest.json").write_text(
        json.dumps({"generated": "crystal-cursor-pack", "finish": "blue-white outer glow + navy cutline", "sizes": list(SIZES), "cursors": manifest},
                   ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )
    print(f"Built {len(manifest)} cursor files in {CURSORS}")


if __name__ == "__main__":
    main()
