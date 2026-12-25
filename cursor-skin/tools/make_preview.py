"""Make a compact preview of the cursor frames that were actually exported for Windows."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SKIN = Path(__file__).resolve().parents[1]
FRAMES = SKIN / "preview" / "frames"
S = 2
W, H = 1600, 1100

manifest = json.loads((SKIN / "cursors-manifest.json").read_text(encoding="utf-8"))
installed = [item for item in manifest["cursors"] if item["install"]]
assert len(installed) == 13


def font(name: str, size: int):
    return ImageFont.truetype(str(Path(r"C:\Windows\Fonts") / name), size * S)


F_BOLD = font("msyhbd.ttc", 32)
F_H1 = font("msyhbd.ttc", 46)
F_SUB = font("msyh.ttc", 20)
F_TITLE = font("msyhbd.ttc", 25)
F_SMALL = font("msyh.ttc", 15)
F_MONO = font("consola.ttf", 15)
F_EYEBROW = font("segoeuib.ttf", 15)
F_BADGE = font("msyhbd.ttc", 16)
F_FOOT = font("msyh.ttc", 15)


def sc(v):
    return int(round(v * S))


# Deep navy gradient canvas.
top = np.array([6, 17, 32], dtype=np.float32)
bottom = np.array([8, 26, 48], dtype=np.float32)
grad = np.zeros((H * S, W * S, 3), dtype=np.uint8)
for y in range(H * S):
    t = y / max(1, H * S - 1)
    grad[y, :, :] = (top * (1 - t) + bottom * t).astype(np.uint8)
img = Image.fromarray(grad, "RGB").convert("RGBA")
d = ImageDraw.Draw(img)

# Soft accent glow in the upper-right corner.
glow = Image.new("RGBA", img.size, (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for r in range(sc(280), 0, -10):
    a = int(36 * (1 - r / sc(280)) ** 1.5)
    gd.ellipse((sc(1460) - r, sc(20) - r, sc(1460) + r, sc(20) + r), fill=(47, 169, 235, a))
img = Image.alpha_composite(img, glow)
d = ImageDraw.Draw(img)

# Header.
d.rectangle((sc(50), sc(48), sc(72), sc(51)), fill=(102, 222, 255, 255))
d.text((sc(82), sc(39)), "CRYSTAL ICE  /  INSTALLED CURSOR SCHEME", font=F_EYEBROW, fill=(107, 219, 250))
d.text((sc(50), sc(67)), "Crystal Ice · 已安装的水晶鼠标指针", font=F_H1, fill=(240, 251, 255))
d.text((sc(52), sc(132)), "Windows 当前用户方案 · 13 个标准指针角色 · 仅修改 HKCU", font=F_SUB, fill=(154, 183, 209))

badge = "已生效"
bb = d.textbbox((0, 0), badge, font=F_BADGE)
bw, bh = bb[2] - bb[0], bb[3] - bb[1]
padx, pady = sc(16), sc(8)
bx, by = sc(1450), sc(77)
d.rounded_rectangle((bx, by, bx + bw + padx * 2, by + bh + pady * 2), radius=sc(19),
                    fill=(14, 56, 78), outline=(75, 210, 245), width=sc(1))
d.text((bx + padx, by + pady - bb[1]), badge, font=F_BADGE, fill=(124, 232, 255))

# Installed-role cards.
margin, gap, cols = 50, 16, 5
card_w = (W - margin * 2 - gap * (cols - 1)) / cols
card_h = 255
grid_top = 183
for i, item in enumerate(installed):
    r, c = divmod(i, cols)
    x0 = margin + c * (card_w + gap)
    y0 = grid_top + r * (card_h + gap)
    x1, y1 = x0 + card_w, y0 + card_h
    d.rounded_rectangle((sc(x0), sc(y0), sc(x1), sc(y1)), radius=sc(21),
                        fill=(15, 35, 56), outline=(35, 66, 96), width=sc(1))
    # Icy top accent.
    d.rounded_rectangle((sc(x0 + 20), sc(y0), sc(x0 + 74), sc(y0 + 3)), radius=sc(2),
                        fill=(99, 222, 255))
    marker = "↔" if item["role"] == "SizeNESW" else item["id"].split("-")[0]
    d.text((sc(x0 + 19), sc(y0 + 15)), marker, font=F_MONO, fill=(112, 151, 183))
    role = item["role"] or ""
    rb = d.textbbox((0, 0), role, font=F_MONO)
    d.text((sc(x1 - 19) - (rb[2] - rb[0]), sc(y0 + 15)), role, font=F_MONO, fill=(112, 187, 218))
    frame = Image.open(FRAMES / f"{item['id']}-128.png").convert("RGBA")
    # Frame is 128 px; the preview is rendered at 2x.
    frame2 = frame.resize((sc(128), sc(128)), Image.Resampling.LANCZOS)
    fx = int(round(sc((x0 + x1) / 2) - sc(64)))
    fy = sc(y0 + 35)
    img.alpha_composite(frame2, (fx, fy))
    d = ImageDraw.Draw(img)
    title = item["role_zh"] or item["name"]
    tb = d.textbbox((0, 0), title, font=F_TITLE)
    d.text((sc((x0 + x1) / 2) - (tb[2] - tb[0]) / 2, sc(y0 + 178)), title, font=F_TITLE, fill=(240, 250, 255))
    sub = f"← {int(item['id'].split('-')[0]) if item['id'].split('-')[0].isdigit() else ''} {item['name']} · {item['file']}"
    # For the derived NESW icon, show its real provenance without a misleading gallery number.
    if item["role"] == "SizeNESW":
        sub = f"← 07 镜像 · {item['file']}"
    sb = d.textbbox((0, 0), sub, font=F_SMALL)
    d.text((sc((x0 + x1) / 2) - (sb[2] - sb[0]) / 2, sc(y0 + 215)), sub, font=F_SMALL, fill=(135, 168, 195))

# Footer.
fy = 1015
d.line((sc(50), sc(fy), sc(W - 50), sc(fy)), fill=(37, 72, 100), width=sc(1))
d.text((sc(50), sc(fy + 15)),
       "实际导出的 128 px 光标帧 · 另含 96 / 64 / 48 / 32 px · 蓝白荧光外缘 + 深蓝细描边 · 忙碌类为静态 .cur",
       font=F_FOOT, fill=(125, 157, 183))
hint = "恢复原方案：restore-original.cmd"
hb = d.textbbox((0, 0), hint, font=F_FOOT)
d.text((sc(W - 50) - (hb[2] - hb[0]), sc(fy + 15)), hint, font=F_FOOT, fill=(111, 203, 230))

out = img.convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
out.save(SKIN / "preview.png", optimize=True)
print("saved", SKIN / "preview.png", out.size)
