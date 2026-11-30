"""Placeholder pixel art for the dungeon monsters (see src/game/dungeons.ts).

Draws each creature on a 32x32 grid from simple shapes, shades it with light from
the top left, outlines it and scales it to 64x64 like the RLTiles monster sprites.
Run from the repo root:  python3 scripts/draw-dungeon-sprites.py
Replace any PNG in public/sprites/dungeons/ with real art of the same name.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path("public/sprites/dungeons")
N = 32
OUTLINE = (18, 14, 22, 255)


def shade(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c[:3]) + (255,)


class Sprite:
    def __init__(self):
        self.im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.details = []  # drawn after shading: eyes, glows, cracks

    def ell(self, box, c):
        self.d.ellipse(box, fill=c)

    def rect(self, box, c):
        self.d.rectangle(box, fill=c)

    def poly(self, pts, c):
        self.d.polygon(pts, fill=c)

    def line(self, pts, c, w=1):
        self.d.line(pts, fill=c, width=w)

    def px(self, x, y, c):
        self.details.append((x, y, c))

    def finish(self, name):
        src = self.im.load()
        out = self.im.copy()
        o = out.load()
        solid = lambda x, y: 0 <= x < N and 0 <= y < N and src[x, y][3] > 0
        for y in range(N):
            for x in range(N):
                if not solid(x, y):
                    continue
                c = src[x, y]
                if not solid(x - 1, y) or not solid(x, y - 1):
                    o[x, y] = shade(c, 1.3)
                elif not solid(x + 1, y) or not solid(x, y + 1):
                    o[x, y] = shade(c, 0.62)
                elif not solid(x + 1, y + 1):
                    o[x, y] = shade(c, 0.8)
        for x, y, c in self.details:
            if 0 <= x < N and 0 <= y < N:
                o[x, y] = c
        final = out.copy()
        f = final.load()
        for y in range(N):
            for x in range(N):
                if o[x, y][3] == 0 and any(
                    0 <= x + dx < N and 0 <= y + dy < N and o[x + dx, y + dy][3] > 0
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                ):
                    f[x, y] = OUTLINE
        final.resize((64, 64), Image.NEAREST).save(OUT / f"{name}.png")


def eyes(s, pts, c=(255, 214, 90, 255)):
    for x, y in pts:
        s.px(x, y, c)


# ---------- Iron Mine ----------

def rust_golem():
    s = Sprite()
    rust, dark = (150, 84, 48, 255), (104, 60, 40, 255)
    s.rect((9, 13, 22, 25), rust)  # body
    s.rect((11, 6, 20, 12), rust)  # head
    s.rect((4, 13, 8, 23), dark)  # arms
    s.rect((23, 13, 27, 23), dark)
    s.rect((3, 23, 8, 26), rust)  # fists
    s.rect((23, 23, 28, 26), rust)
    s.rect((10, 26, 14, 30), dark)  # legs
    s.rect((17, 26, 21, 30), dark)
    s.line((12, 17, 19, 17), dark)
    s.line((12, 20, 16, 20), dark)
    eyes(s, [(13, 9), (14, 9), (17, 9), (18, 9)], (255, 140, 60, 255))
    for x, y in ((10, 15), (20, 22), (15, 24)):
        s.px(x, y, (86, 160, 140, 255))  # verdigris
    return s


def tunnel_borer():
    s = Sprite()
    body = (120, 96, 120, 255)
    for i, (x, y, r) in enumerate([(24, 26, 4), (19, 25, 4), (14, 22, 5), (11, 16, 5), (12, 10, 6)]):
        s.ell((x - r, y - r, x + r, y + r), shade(body, 0.85 + i * 0.05))
    s.poly([(7, 6), (12, 1), (17, 6), (12, 11)], (170, 170, 180, 255))  # drill snout
    s.line((9, 5, 15, 5), (110, 110, 124, 255))
    s.line((10, 7, 14, 7), (110, 110, 124, 255))
    eyes(s, [(9, 11), (15, 11)], (255, 90, 70, 255))
    return s


def slag_crawler():
    s = Sprite()
    crust = (70, 66, 72, 255)
    for x in (6, 11, 20, 25):
        s.line((x, 22, x - 3 if x < 16 else x + 3, 28), (52, 48, 54, 255), 2)
    s.ell((4, 12, 28, 26), crust)
    s.ell((9, 9, 23, 18), shade(crust, 1.1))
    for pts in ([(8, 18), (11, 20), (14, 19)], [(17, 14), (20, 17), (24, 18)], [(13, 12), (15, 15)]):
        for x, y in pts:
            s.px(x, y, (255, 138, 40, 255))
    eyes(s, [(6, 19), (8, 21)], (255, 220, 120, 255))
    return s


def forge_colossus():
    s = Sprite()
    iron, dark = (88, 92, 104, 255), (58, 60, 70, 255)
    s.rect((8, 11, 23, 24), iron)  # chest
    s.rect((12, 4, 19, 10), iron)  # helm
    s.rect((2, 10, 8, 14), dark)  # pauldrons
    s.rect((23, 10, 29, 14), dark)
    s.rect((2, 14, 6, 25), iron)  # arms
    s.rect((25, 14, 29, 25), iron)
    s.rect((1, 25, 7, 29), dark)
    s.rect((24, 25, 30, 29), dark)
    s.rect((9, 24, 14, 31), dark)
    s.rect((17, 24, 22, 31), dark)
    s.ell((12, 14, 19, 20), (200, 70, 30, 255))  # ember core
    for x, y in ((14, 16), (15, 16), (16, 17), (15, 18), (17, 16)):
        s.px(x, y, (255, 200, 80, 255))
    s.line((13, 7, 18, 7), (255, 120, 40, 255))
    return s


# ---------- Arcane Vault ----------

def rune_sentinel():
    s = Sprite()
    stone = (110, 118, 132, 255)
    s.rect((11, 8, 20, 28), stone)
    s.poly([(10, 8), (15, 3), (21, 8)], stone)
    s.rect((9, 27, 22, 30), shade(stone, 0.8))
    s.ell((3, 13, 8, 18), stone)  # floating fists
    s.ell((23, 13, 28, 18), stone)
    for x, y in ((15, 12), (16, 13), (15, 14), (14, 15), (15, 16), (16, 17), (15, 19), (15, 20), (16, 22)):
        s.px(x, y, (110, 230, 255, 255))
    eyes(s, [(14, 7), (17, 7)], (110, 230, 255, 255))
    return s


def mana_wisp():
    s = Sprite()
    s.poly([(14, 18), (6, 30), (12, 24), (10, 31), (17, 22)], (90, 70, 170, 255))  # trail
    s.ell((10, 6, 24, 20), (120, 96, 220, 255))
    s.ell((13, 9, 21, 17), (170, 150, 255, 255))
    for x, y in ((16, 12), (17, 12), (16, 13), (17, 13), (15, 12)):
        s.px(x, y, (240, 236, 255, 255))
    for x, y in ((7, 8), (26, 11), (25, 22), (5, 16)):
        s.px(x, y, (190, 170, 255, 255))
    return s


def grimoire_horror():
    s = Sprite()
    cover, page = (110, 40, 60, 255), (226, 214, 184, 255)
    s.poly([(2, 12), (15, 9), (15, 26), (2, 28)], cover)
    s.poly([(29, 12), (16, 9), (16, 26), (29, 28)], cover)
    s.poly([(4, 13), (15, 11), (15, 24), (4, 26)], page)
    s.poly([(27, 13), (16, 11), (16, 24), (27, 26)], page)
    s.ell((11, 14, 20, 21), (40, 16, 24, 255))  # maw
    for x in range(12, 20, 2):
        s.px(x, 15, (250, 250, 240, 255))
        s.px(x + 1, 20, (250, 250, 240, 255))
    s.ell((13, 3, 18, 8), page)  # eye on a stalk
    s.line((15, 8, 15, 11), cover)
    s.px(15, 5, (200, 30, 40, 255))
    s.px(16, 5, (200, 30, 40, 255))
    return s


def vault_warden():
    s = Sprite()
    robe, trim = (70, 52, 120, 255), (196, 170, 90, 255)
    s.poly([(10, 10), (21, 10), (26, 30), (5, 30)], robe)
    s.ell((10, 3, 21, 13), shade(robe, 0.9))  # empty hood
    s.ell((12, 6, 19, 12), (16, 10, 24, 255))
    s.line((5, 30, 26, 30), trim)
    s.line((15, 13, 15, 29), trim)
    s.line((26, 4, 26, 30), (120, 96, 70, 255), 1)  # staff
    s.ell((24, 1, 29, 6), (110, 230, 255, 255))
    eyes(s, [(14, 9), (17, 9)], (110, 230, 255, 255))
    return s


# ---------- Gilded Hoard ----------

def coin_mimic():
    s = Sprite()
    wood, band = (130, 82, 44, 255), (196, 160, 70, 255)
    s.rect((4, 17, 27, 29), wood)
    s.poly([(4, 13), (27, 6), (28, 11), (5, 17)], wood)  # lid, sprung open
    s.rect((4, 17, 27, 18), band)
    s.rect((14, 20, 17, 24), band)
    s.poly([(6, 17), (26, 11), (26, 16), (6, 18)], (60, 14, 20, 255))  # mouth
    for x in range(7, 26, 3):
        s.px(x, 17 - (x - 6) // 3, (250, 250, 240, 255))
    s.poly([(12, 18), (20, 15), (22, 22), (16, 24)], (210, 80, 100, 255))  # tongue
    for x, y in ((3, 29), (28, 28), (25, 30)):
        s.px(x, y, (242, 201, 76, 255))
    return s


def gilded_scarab():
    s = Sprite()
    gold = (212, 168, 60, 255)
    for x, dx in ((9, -4), (16, 0), (22, 4)):
        s.line((x, 18, x + dx - 3, 26), (90, 70, 30, 255))
        s.line((x, 18, x + dx + 3, 26), (90, 70, 30, 255))
    s.ell((6, 10, 26, 27), gold)
    s.ell((11, 5, 21, 12), shade(gold, 0.8))  # head
    s.line((16, 11, 16, 26), shade(gold, 0.65))
    s.line((12, 6, 9, 2), (90, 70, 30, 255))
    s.line((20, 6, 23, 2), (90, 70, 30, 255))
    for x, y in ((11, 15), (21, 15), (12, 21), (20, 21)):
        s.px(x, y, (90, 200, 160, 255))
    eyes(s, [(13, 8), (19, 8)], (255, 60, 60, 255))
    return s


def hoard_drake():
    s = Sprite()
    scale, wing = (150, 140, 60, 255), (120, 96, 44, 255)
    s.poly([(12, 10), (2, 4), (6, 16)], wing)
    s.poly([(18, 10), (30, 3), (26, 16)], wing)
    s.ell((9, 12, 23, 26), scale)
    s.ell((17, 5, 27, 13), scale)  # head
    s.poly([(25, 8), (31, 10), (25, 12)], scale)
    s.line((9, 24, 3, 29), scale, 2)  # tail
    s.rect((11, 25, 13, 29), shade(scale, 0.8))
    s.rect((18, 25, 20, 29), shade(scale, 0.8))
    eyes(s, [(23, 8)], (255, 60, 40, 255))
    for x, y in ((5, 30), (8, 30), (24, 30)):
        s.px(x, y, (242, 201, 76, 255))
    return s


def gold_gorged_wyrm():
    s = Sprite()
    gold, belly = (200, 150, 50, 255), (236, 200, 110, 255)
    s.ell((3, 18, 29, 31), (230, 180, 60, 255))  # coin heap
    s.ell((6, 10, 22, 26), gold)  # coiled body
    s.ell((10, 14, 18, 22), belly)
    s.poly([(18, 14), (22, 4), (26, 6), (22, 16)], gold)  # neck
    s.ell((20, 1, 31, 9), gold)
    s.poly([(4, 10), (1, 2), (10, 9)], (150, 100, 40, 255))  # wing stub
    eyes(s, [(27, 4)], (255, 50, 40, 255))
    for x, y in ((4, 24), (9, 28), (14, 30), (21, 27), (26, 24), (18, 29)):
        s.px(x, y, (255, 236, 150, 255))
    return s


# ---------- Beast Den ----------

def wolf(s, fur, eye=(255, 214, 90, 255), big=False):
    o = 1 if big else 0
    s.ell((7, 12 - o, 25, 23 + o), fur)  # body
    s.poly([(22, 13), (30, 9), (31, 15), (25, 18)], fur)  # snout
    s.ell((19, 6 - o, 28, 15), fur)  # head
    s.poly([(21, 7 - o), (22, 2 - o), (24, 6 - o)], fur)  # ears
    s.poly([(25, 7 - o), (27, 2 - o), (28, 8 - o)], fur)
    s.poly([(8, 14), (1, 10), (3, 13), (7, 18)], fur)  # tail
    for x in (9, 13, 19, 22):
        s.rect((x, 22, x + 2, 29 + o), shade(fur, 0.85))
    eyes(s, [(24, 9), (25, 9)], eye)


def dire_wolf():
    s = Sprite()
    wolf(s, (112, 112, 124, 255))
    s.px(30, 14, (240, 240, 230, 255))
    return s


def cave_bear():
    s = Sprite()
    fur = (110, 74, 46, 255)
    s.ell((4, 10, 26, 27), fur)
    s.ell((18, 5, 29, 16), fur)
    s.ell((19, 4, 22, 7), fur)
    s.ell((25, 4, 28, 7), fur)
    s.ell((24, 10, 30, 15), shade(fur, 1.15))  # muzzle
    for x in (6, 11, 17, 22):
        s.rect((x, 24, x + 3, 30), shade(fur, 0.8))
    eyes(s, [(22, 9), (26, 9)], (20, 14, 10, 255))
    s.px(29, 12, (20, 14, 10, 255))
    return s


def razorback():
    s = Sprite()
    hide = (96, 70, 64, 255)
    for x in range(8, 22, 3):
        s.poly([(x, 12), (x + 1, 5), (x + 3, 12)], (60, 46, 44, 255))  # spines
    s.ell((5, 10, 25, 25), hide)
    s.ell((19, 11, 30, 22), hide)  # head
    s.ell((26, 15, 31, 20), (170, 110, 110, 255))  # snout
    s.poly([(25, 19), (29, 22), (24, 21)], (240, 236, 220, 255))  # tusks
    s.poly([(27, 19), (31, 23), (26, 21)], (240, 236, 220, 255))
    for x in (7, 11, 17, 21):
        s.rect((x, 23, x + 2, 29), shade(hide, 0.8))
    eyes(s, [(24, 14)], (255, 70, 50, 255))
    return s


def den_mother():
    s = Sprite()
    wolf(s, (70, 64, 80, 255), (255, 120, 60, 255), big=True)
    for x in range(10, 24, 3):
        s.px(x, 12, (150, 140, 160, 255))  # silver mane
        s.px(x + 1, 11, (150, 140, 160, 255))
    s.ell((1, 24, 8, 30), (110, 100, 120, 255))  # a cub at her feet
    s.px(6, 26, (255, 214, 90, 255))
    return s


ALL = {
    "rust-golem": rust_golem,
    "tunnel-borer": tunnel_borer,
    "slag-crawler": slag_crawler,
    "forge-colossus": forge_colossus,
    "rune-sentinel": rune_sentinel,
    "mana-wisp": mana_wisp,
    "grimoire-horror": grimoire_horror,
    "vault-warden": vault_warden,
    "coin-mimic": coin_mimic,
    "gilded-scarab": gilded_scarab,
    "hoard-drake": hoard_drake,
    "gold-gorged-wyrm": gold_gorged_wyrm,
    "dire-wolf": dire_wolf,
    "cave-bear": cave_bear,
    "razorback": razorback,
    "den-mother": den_mother,
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in ALL.items():
        fn().finish(name)
    # contact sheet for a quick look (not used by the game)
    sheet = Image.new("RGBA", (64 * 4, 64 * 4), (14, 17, 24, 255))
    for i, name in enumerate(ALL):
        sheet.paste(Image.open(OUT / f"{name}.png"), ((i % 4) * 64, (i // 4) * 64), Image.open(OUT / f"{name}.png"))
    sheet.resize((512, 512), Image.NEAREST).save("/tmp/dungeon-sheet.png")
    print(f"wrote {len(ALL)} sprites to {OUT}")
