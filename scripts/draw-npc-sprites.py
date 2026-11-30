"""Placeholder pixel art for the guide, Ithra (see src/game/tips.ts).

Uses the same 32x32 grid, shading and outline as scripts/draw-dungeon-sprites.py,
then lays a faint rune ring around the wisp (unoutlined, so it stays thin).
Run from the repo root:  python3 scripts/draw-npc-sprites.py
Replace public/sprites/npc/ithra.png with real art of the same name when it exists.
"""

import importlib.util
import sys
import math
from pathlib import Path

from PIL import Image

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("dungeon_sprites", Path(__file__).with_name("draw-dungeon-sprites.py"))
ds = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ds)
ds.OUT = Path("public/sprites/npc")

RING = (61, 84, 112, 255)  # --ring
RUNE = (92, 120, 150, 255)  # --rune


def ithra():
    s = ds.Sprite()
    bone, mist = (206, 200, 186, 255), (150, 156, 168, 255)
    # a trailing wisp below, curling to one side
    s.poly([(12, 21), (20, 21), (19, 25), (16, 28), (13, 29), (14, 26)], mist)
    s.poly([(14, 27), (11, 28), (9, 27), (12, 26)], mist)
    # the head: a teardrop of pale bone, its flame-tip leaning left
    s.ell((9, 9, 23, 23), bone)
    s.poly([(10, 13), (13, 6), (15, 3), (17, 7), (21, 11)], bone)
    s.poly([(18, 8), (21, 5), (21, 10)], bone)
    # hollows the eyes sit in, and a faint mouth
    s.ell((11, 14, 15, 18), (58, 62, 76, 255))
    s.ell((17, 14, 21, 18), (58, 62, 76, 255))
    s.line((15, 20, 17, 20), (124, 128, 140, 255))
    # glowing eyes: white-hot core in a pale halo (bone and white, never gem or rarity hues)
    glow, core = (226, 222, 204, 255), (255, 252, 240, 255)
    for cx in (12, 18):
        for dx in (0, 1, 2):
            for dy in (0, 1, 2):
                corner = dx != 1 and dy != 1
                c = (168, 166, 158, 255) if corner else core if (dx, dy) in ((1, 1), (1, 0)) else glow
                s.px(cx + dx, 15 + dy, c)
    return s


def rune_ring(path):
    im = Image.open(path).convert("RGBA")
    big = im.load()
    W = im.width  # 64
    c, r = W / 2 - 0.5, W / 2 - 3
    for i in range(720):
        a = i / 720 * 2 * math.pi
        x, y = round(c + r * math.cos(a)), round(c + r * math.sin(a))
        if big[x, y][3] == 0:
            big[x, y] = RING
    # rune ticks: twelve short marks cut inward from the ring
    for k in range(12):
        a = k / 12 * 2 * math.pi + math.pi / 12
        for d in (1, 2, 3):
            x, y = round(c + (r - d) * math.cos(a)), round(c + (r - d) * math.sin(a))
            if big[x, y][3] == 0:
                big[x, y] = RUNE
    im.save(path)


if __name__ == "__main__":
    ds.OUT.mkdir(parents=True, exist_ok=True)
    ithra().finish("ithra")
    rune_ring(ds.OUT / "ithra.png")
    print(f"wrote {ds.OUT / 'ithra.png'}")
