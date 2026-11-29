"""Pixel art for the Weather screen (Mog Weather Network): the Moogle weathercaster, the weather icons and the TV map.

Usage:  python art/make_pixel_weather.py
Writes  assets/weather/moogle.png  (7 frames of 40x48 in a row)
        assets/weather/icons.png   (20 weathers x 2 frames of 12x12: row = weather id, column = frame)
        assets/weather/map.png     (256x144 Vana'diel map, TV weather style)
        src/weather/art.ts         (sizes, frame names and the map's station spots)
Everything is drawn at 1x with flat colours and hard edges, then blown up 4x with nearest-neighbour. Needs Pillow."""
import math
import os
import random

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, '..'))
OUT = os.path.join(APP, 'assets', 'weather')
os.makedirs(OUT, exist_ok=True)
UP = 4


def hexc(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def outline(img, col, inner_skip=None):
    """Give every opaque shape a 1px outline in col (on transparent pixels next to it)."""
    w, h = img.size
    px = img.load()
    src = img.copy().load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] and src[nx, ny][:3] != col[:3]:
                    px[x, y] = col
                    break


def up(img):
    return img.resize((img.width * UP, img.height * UP), Image.NEAREST)


# ---------------------------------------------------------------- the Moogle
MW, MH = 40, 48
INK = hexc('#3B2740')
FUR = hexc('#F6F1EA')
FUR2 = hexc('#D8CEDD')
NOSE = hexc('#E2405C')
NOSE2 = hexc('#FF8FA0')
POM = hexc('#E8323A')
POM2 = hexc('#FF9A8A')
WING = hexc('#8A55B8')
WING2 = hexc('#5A2F80')
BLUSH = hexc('#F7A6B6')
TIE = hexc('#2F6FD8')
TIE2 = hexc('#8FC0FF')
STICK = hexc('#9A6A3A')
STAR = hexc('#FFD84A')
STAR2 = hexc('#FFF6B8')
MOGFRAMES = ['idle0', 'idle1', 'talk0', 'talk1', 'point0', 'point1', 'cheer']


def moogle(frame):
    img = Image.new('RGBA', (MW, MH), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bob = 1 if frame in ('idle1', 'talk1', 'point1') else 0
    talk = frame in ('talk0', 'point0', 'cheer')
    sway = {'idle0': -1, 'idle1': 1, 'talk0': 0, 'talk1': 1, 'point0': -2, 'point1': -1, 'cheer': 2}[frame]
    flap = frame in ('idle1', 'talk1', 'point1', 'cheer')
    # wings (behind)
    wy = 27 + bob - (2 if flap else 0)
    for sx in (-1, 1):
        cx = 20 + sx * 12
        pts = [(cx, wy + 6), (cx + sx * 6, wy), (cx + sx * 5, wy + 4), (cx + sx * 7, wy + 6), (cx + sx * 4, wy + 8), (cx, wy + 9)]
        d.polygon(pts, fill=WING)
        d.line([(cx + sx * 1, wy + 7), (cx + sx * 5, wy + 2)], fill=WING2)
    # body
    d.ellipse([11, 29 + bob, 29, 45 + bob], fill=FUR)
    d.ellipse([12, 38 + bob, 28, 45 + bob], fill=FUR2)
    d.ellipse([13, 36 + bob, 27, 43 + bob], fill=FUR)
    # feet
    d.ellipse([12, 43 + bob, 18, 47], fill=FUR2)
    d.ellipse([22, 43 + bob, 28, 47], fill=FUR2)
    # arms
    if frame in ('point0', 'point1'):
        # right arm on hip, left arm out holding the pointer towards the map
        d.ellipse([27, 33 + bob, 31, 38 + bob], fill=FUR)
        d.polygon([(13, 33 + bob), (5, 30 + bob), (5, 34 + bob), (13, 37 + bob)], fill=FUR)
        d.ellipse([2, 29 + bob, 7, 34 + bob], fill=FUR)
        d.line([(4, 31 + bob), (0, 13 + bob)], fill=STICK, width=1)
        d.line([(5, 31 + bob), (1, 13 + bob)], fill=STICK, width=1)
    elif frame == 'cheer':
        d.polygon([(13, 33), (7, 24), (10, 22), (15, 31)], fill=FUR)
        d.polygon([(27, 33), (33, 24), (30, 22), (25, 31)], fill=FUR)
        d.ellipse([5, 20, 10, 25], fill=FUR)
        d.ellipse([30, 20, 35, 25], fill=FUR)
    else:
        d.ellipse([9, 33 + bob, 14, 39 + bob], fill=FUR)
        d.ellipse([26, 33 + bob, 31, 39 + bob], fill=FUR)
    # head
    hy = 11 + bob
    d.ellipse([6, hy, 34, hy + 23], fill=FUR)
    d.ellipse([8, hy + 15, 32, hy + 23], fill=FUR2)
    d.ellipse([9, hy + 13, 31, hy + 21], fill=FUR)
    # antenna + pompom
    ax = 20 + sway
    d.line([(20, hy), (20 + sway // 2, hy - 4), (ax, hy - 6)], fill=INK)
    d.ellipse([ax - 3, hy - 12, ax + 3, hy - 6], fill=POM)
    d.point([(ax - 1, hy - 11), (ax - 2, hy - 10)], fill=POM2)
    outline(img, INK)
    d = ImageDraw.Draw(img)
    # face (drawn after the outline so the lines stay single pixels)
    ey = hy + 10
    for ex in (13, 24):  # closed happy eyes  ^ ^
        d.point([(ex, ey + 1), (ex + 1, ey), (ex + 2, ey), (ex + 3, ey + 1)], fill=INK)
    d.point([(12, ey + 4), (13, ey + 4), (27, ey + 4), (28, ey + 4)], fill=BLUSH)
    d.ellipse([18, ey + 3, 22, ey + 6], fill=NOSE)
    d.point([(19, ey + 4)], fill=NOSE2)
    if talk:
        d.rectangle([19, ey + 8, 21, ey + 9], fill=INK)
        d.point([(20, ey + 9)], fill=NOSE)
    else:
        d.point([(19, ey + 8), (20, ey + 9), (21, ey + 8)], fill=INK)
    # bow tie
    ty = 30 + bob
    d.polygon([(16, ty - 2), (20, ty), (16, ty + 2)], fill=TIE)
    d.polygon([(24, ty - 2), (20, ty), (24, ty + 2)], fill=TIE)
    d.point([(17, ty - 1), (23, ty - 1)], fill=TIE2)
    d.point([(20, ty)], fill=INK)
    if frame in ('point0', 'point1'):
        # the star at the tip of the pointer
        sx, sy = 0, 12 + bob
        for p in ((sx, sy - 2), (sx - 1, sy - 1), (sx, sy - 1), (sx + 1, sy - 1), (sx - 2, sy), (sx - 1, sy), (sx, sy), (sx + 1, sy),
                  (sx + 2, sy), (sx - 1, sy + 1), (sx + 1, sy + 1)):
            if 0 <= p[0] < MW and 0 <= p[1] < MH:
                img.putpixel(p, STAR)
        img.putpixel((sx, sy), STAR2)
    if frame == 'cheer':
        for p in ((3, 14), (36, 14), (2, 17), (37, 18)):
            img.putpixel(p, STAR)
    return img


# ---------------------------------------------------------------- weather icons (12x12, 2 frames)
IW = 12
SUN, SUN2 = hexc('#FFD23A'), hexc('#FF9A1E')
CLD, CLD2 = hexc('#F4F7FF'), hexc('#AAB6D0')
DCL, DCL2 = hexc('#7A86A6'), hexc('#4C5674')
DROP = hexc('#5AB0FF')
SNOW = hexc('#FFFFFF')
BOLT = hexc('#FFE84A')
DUST, DUST2 = hexc('#D8A85A'), hexc('#9C6A30')
WINDC, WINDC2 = hexc('#8CF0A0'), hexc('#3FB760')
FOG = hexc('#C8D0DC')
FIRE, FIRE2 = hexc('#FF5A2A'), hexc('#FFB03A')
AUR1, AUR2 = hexc('#6CFFB0'), hexc('#FF8AE0')
GLARE = hexc('#FFFBE0')
GLOOM, GLOOM2 = hexc('#6A4A90'), hexc('#3A2458')
DARK, DARK2 = hexc('#2A1840'), hexc('#B060FF')
EDGE = hexc('#1A1830')


def cloud(d, x, y, c, c2):
    d.ellipse([x + 1, y + 2, x + 6, y + 6], fill=c)
    d.ellipse([x + 4, y, x + 10, y + 6], fill=c)
    d.rectangle([x + 1, y + 4, x + 10, y + 6], fill=c)
    d.line([(x + 2, y + 6), (x + 9, y + 6)], fill=c2)


def sun(d, cx, cy, r, f, c=SUN, c2=SUN2, rays=True):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
    d.point([(cx - r + 1, cy + r - 1)], fill=c2)
    if rays:
        rr = r + 2
        for i in range(8):
            a = i * math.pi / 4 + (math.pi / 8 if f else 0)
            d.point([(round(cx + math.cos(a) * rr), round(cy + math.sin(a) * rr))], fill=c2)


def icon(w, f):
    img = Image.new('RGBA', (IW, IW), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = ['clear', 'sun', 'clouds', 'fog', 'hot', 'heatwave', 'rain', 'squall', 'dust', 'sandstorm', 'wind', 'gales', 'snow', 'blizzard',
         'thunder', 'tstorm', 'aurora', 'glare', 'gloom', 'darkness'][w]
    o = f  # 0 / 1 frame shift
    if k == 'clear':
        d.ellipse([3, 3, 8, 8], fill=hexc('#FFF0B0'))
        d.point([(10, 2 + o), (1, 9 - o), (10, 9)], fill=SNOW)
    elif k == 'sun':
        sun(d, 6, 6, 3, f)
    elif k == 'clouds':
        cloud(d, 0 + o, 3, CLD, CLD2)
    elif k == 'fog':
        for i, y in enumerate((3, 6, 9)):
            x0 = 1 + ((i + o) % 2) * 2
            d.line([(x0, y), (x0 + 7, y)], fill=FOG)
    elif k == 'hot':
        sun(d, 6, 4, 3, f, FIRE2, FIRE)
        for x in (3, 6, 9):
            d.point([(x, 9 + ((x + o) % 2)), (x + 1, 10 - ((x + o) % 2))], fill=FIRE)
    elif k == 'heatwave':
        d.ellipse([2, 3, 9, 10], fill=FIRE)
        d.ellipse([4, 5, 7, 8], fill=FIRE2)
        for x in (2, 5, 8):
            d.line([(x + o, 2), (x + 1, 0 + o)], fill=FIRE2)
    elif k in ('rain', 'squall'):
        c, c2 = (CLD, CLD2) if k == 'rain' else (DCL, DCL2)
        cloud(d, 0, 0, c, c2)
        xs = (2, 5, 8) if k == 'rain' else (1, 3, 5, 7, 9)
        for i, x in enumerate(xs):
            y = 8 + ((i + o) % 2) * 2
            if k == 'rain':
                d.point([(x, y), (x, y + 1)], fill=DROP)
            else:
                d.point([(x + 1, y - 1), (x, y), (x - 1, y + 1)], fill=DROP)
    elif k in ('dust', 'sandstorm'):
        if k == 'sandstorm':
            cloud(d, 0, 0, DUST, DUST2)
        for i in range(7 if k == 'dust' else 9):
            rnd = random.Random(i * 7 + o)
            d.point([(rnd.randrange(0, 12), rnd.randrange(3 if k == 'dust' else 7, 12))], fill=DUST if i % 2 else DUST2)
        if k == 'dust':
            d.arc([2, 2, 9, 8], 200, 520, fill=DUST)
    elif k in ('wind', 'gales'):
        rows = (4, 8) if k == 'wind' else (2, 5, 8)
        for i, y in enumerate(rows):
            x0 = (o + i) % 2
            d.line([(x0, y), (x0 + 7, y)], fill=WINDC)
            d.arc([x0 + 6, y - 3, x0 + 10, y + 1], 270, 450, fill=WINDC2 if k == 'gales' else WINDC)
    elif k in ('snow', 'blizzard'):
        c, c2 = (CLD, CLD2) if k == 'snow' else (DCL, DCL2)
        cloud(d, 0, 0, c, c2)
        pts = ((2, 9), (6, 8), (9, 10)) if k == 'snow' else ((1, 8), (4, 10), (6, 8), (8, 11), (10, 9))
        for x, y in pts:
            x = x + o if k == 'blizzard' else x
            y = y + (o if k == 'snow' else 0)
            d.point([(x, y)], fill=SNOW)
            if k == 'snow':
                d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=hexc('#CFE8FF'))
    elif k in ('thunder', 'tstorm'):
        c, c2 = (CLD2, DCL2) if k == 'thunder' else (DCL, DCL2)
        cloud(d, 0, 0, c, c2)
        bolt = [(6, 6), (4, 9), (6, 9), (4, 12)]
        d.line(bolt, fill=BOLT if f == 0 or k == 'tstorm' else hexc('#FFFFFF'))
        if k == 'tstorm':
            d.line([(10, 6), (8, 8), (9, 8), (8, 11)], fill=BOLT if f else hexc('#FFFFFF'))
            d.point([(2, 8 + o), (1, 10 + o)], fill=DROP)
    elif k == 'aurora':
        for x in range(12):
            y1 = 3 + round(math.sin((x + o * 2) / 2.0) * 1.5)
            y2 = 7 + round(math.sin((x + 3 + o * 2) / 2.0) * 1.5)
            d.point([(x, y1), (x, y1 + 1)], fill=AUR1)
            d.point([(x, y2)], fill=AUR2)
    elif k == 'glare':
        c = GLARE
        d.line([(6, 0 + o), (6, 11 - o)], fill=c)
        d.line([(0 + o, 6), (11 - o, 6)], fill=c)
        d.point([(3, 3), (9, 3), (3, 9), (9, 9)], fill=SUN)
        d.ellipse([4, 4, 8, 8], fill=c)
    elif k == 'gloom':
        cloud(d, 0, 2 + o, GLOOM, GLOOM2)
        d.point([(4, 10), (8, 11)], fill=GLOOM)
    elif k == 'darkness':
        d.ellipse([1, 1, 10, 10], fill=DARK)
        d.point([(4, 5), (7, 5)], fill=DARK2 if f else hexc('#FF4080'))
        d.arc([0, 0, 11, 11], 30 + o * 90, 140 + o * 90, fill=DARK2)
    outline(img, EDGE)
    return img


# ---------------------------------------------------------------- the TV map
MAPW, MAPH = 256, 144
SEA1, SEA2, SEA3 = hexc('#1D4F9E'), hexc('#2462B8'), hexc('#3D7FD0')
GRASS, GRASS2 = hexc('#4CA84A'), hexc('#3B8A3E')
SNOWL, SNOWL2 = hexc('#E6F0FA'), hexc('#B8C8DE')
SAND, SAND2 = hexc('#E3C27A'), hexc('#C49A50')
JUNGLE, JUNGLE2 = hexc('#2E7D3A'), hexc('#215C2B')
ROCK, ROCK2 = hexc('#9C7A55'), hexc('#7A5C3C')
SHORE = hexc('#F2E3A6')
GRID = hexc('#5A8FDA')

# land shapes (polygons on the 256x144 grid), each with a biome
LAND = [
    ('grass', [(22, 44), (40, 30), (60, 26), (84, 24), (104, 30), (118, 40), (122, 52), (118, 64), (124, 76), (120, 92), (124, 104), (116, 112),
               (104, 108), (92, 104), (76, 100), (58, 104), (42, 100), (32, 90), (28, 76), (20, 64)]),  # Quon
    ('snow', [(40, 30), (60, 18), (84, 12), (100, 16), (104, 30), (84, 34), (60, 36), (40, 40), (30, 40)]),  # northern Quon
    ('sand', [(98, 106), (116, 110), (126, 118), (122, 132), (110, 138), (98, 130), (94, 118)]),  # Kuzotz / Vollbow
    ('grass', [(126, 50), (132, 46), (136, 52), (132, 60), (126, 58)]),  # Jeuno
    ('snow', [(118, 20), (132, 16), (142, 22), (138, 32), (124, 32)]),  # Qufim
    ('grass', [(140, 50), (160, 42), (184, 44), (198, 54), (200, 72), (194, 90), (186, 104), (176, 118), (160, 122), (146, 116), (140, 100),
               (144, 84), (138, 70)]),  # Mindartia
    ('rock', [(140, 64), (156, 60), (160, 72), (152, 86), (142, 84)]),  # Meriphataud mountains
    ('jungle', [(168, 126), (184, 122), (198, 128), (196, 140), (176, 142), (166, 136)]),  # Elshimo
    ('grass', [(6, 70), (16, 66), (24, 72), (22, 86), (12, 92), (4, 84)]),  # Tavnazia
    ('snow', [(70, 4), (90, 2), (102, 8), (92, 12), (74, 12)]),  # Uleguerand
]
BIOME = {'grass': (GRASS, GRASS2), 'snow': (SNOWL, SNOWL2), 'sand': (SAND, SAND2), 'jungle': (JUNGLE, JUNGLE2), 'rock': (ROCK, ROCK2)}

# stations: key, zone id, x, y (centre of the icon on the map). The inset box (top right) holds Aht Urhgan.
STATIONS = [
    ('sandoria', 230, 44, 70), ('valkurm', 103, 44, 92), ('jugner', 104, 66, 56), ('beaucedine', 111, 58, 30), ('xarcabard', 112, 84, 18),
    ('bastok', 235, 108, 94), ('pashhow', 109, 104, 72), ('altepa', 114, 110, 122), ('jeuno', 245, 131, 53), ('qufim', 126, 130, 24),
    ('windurst', 238, 162, 112), ('tahrongi', 117, 170, 88), ('meriphataud', 119, 150, 72), ('zitah', 121, 176, 56), ('buburimu', 118, 192, 74),
    ('yuhtunga', 123, 182, 132), ('tavnazia', 24, 14, 78), ('ahturhgan', 51, 226, 24),
]
INSET = (204, 6, 250, 40)


def bayer(x, y):
    m = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    return m[y % 4][x % 4] / 16


def tvmap():
    img = Image.new('RGBA', (MAPW, MAPH), SEA1)
    px = img.load()
    for y in range(MAPH):
        for x in range(MAPW):
            t = 0.35 + 0.4 * (y / MAPH)
            px[x, y] = SEA2 if bayer(x, y) < t else SEA1
    rnd = random.Random(4)
    for _ in range(70):  # little waves
        x, y = rnd.randrange(2, MAPW - 4), rnd.randrange(2, MAPH - 2)
        img.putpixel((x, y), SEA3)
        img.putpixel((x + 1, y - 1), SEA3)
        img.putpixel((x + 2, y), SEA3)
    d = ImageDraw.Draw(img)
    for gx in range(0, MAPW, 32):  # TV map grid
        for y in range(0, MAPH, 3):
            img.putpixel((gx, y), GRID)
    for gy in range(0, MAPH, 32):
        for x in range(0, MAPW, 3):
            img.putpixel((x, gy), GRID)
    land = Image.new('RGBA', (MAPW, MAPH), (0, 0, 0, 0))
    ld = ImageDraw.Draw(land)
    for biome, pts in LAND:
        c, c2 = BIOME[biome]
        ld.polygon(pts, fill=c)
    # texture: dither the second biome colour in, a few trees / dunes / peaks
    lp = land.load()
    for y in range(MAPH):
        for x in range(MAPW):
            if lp[x, y][3]:
                c = lp[x, y]
                for _, (b1, b2) in BIOME.items():
                    if c == b1 and bayer(x * 3, y * 2) > 0.8:
                        lp[x, y] = b2
    for _ in range(140):
        x, y = rnd.randrange(0, MAPW), rnd.randrange(0, MAPH)
        if lp[x, y][3] and lp[x, y] in (GRASS, GRASS2, JUNGLE):
            land.putpixel((x, y), JUNGLE2 if lp[x, y] == JUNGLE else GRASS2)
            if y > 0:
                land.putpixel((x, y - 1), hexc('#6CC46A') if lp[x, y] != JUNGLE else JUNGLE)
    outline(land, SHORE)
    img.alpha_composite(land)
    # inset box for the Near East
    x0, y0, x1, y1 = INSET
    d.rectangle([x0, y0, x1, y1], fill=SEA1, outline=hexc('#F2E3A6'))
    d.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], outline=hexc('#0E2A5C'))
    d.polygon([(x0 + 6, y0 + 22), (x0 + 14, y0 + 12), (x0 + 30, y0 + 10), (x0 + 42, y0 + 16), (x0 + 42, y0 + 30), (x0 + 20, y0 + 31),
               (x0 + 8, y0 + 28)], fill=SAND, outline=SHORE)
    d.polygon([(x0 + 16, y0 + 14), (x0 + 30, y0 + 12), (x0 + 34, y0 + 22), (x0 + 20, y0 + 24)], fill=JUNGLE)
    return img


def main():
    sheet = Image.new('RGBA', (MW * len(MOGFRAMES), MH), (0, 0, 0, 0))
    for i, f in enumerate(MOGFRAMES):
        sheet.paste(moogle(f), (i * MW, 0))
    up(sheet).save(os.path.join(OUT, 'moogle.png'))
    ic = Image.new('RGBA', (IW * 2, IW * 20), (0, 0, 0, 0))
    for w in range(20):
        for f in range(2):
            ic.paste(icon(w, f), (f * IW, w * IW))
    up(ic).save(os.path.join(OUT, 'icons.png'))
    up(tvmap()).save(os.path.join(OUT, 'map.png'))
    ts = os.path.join(APP, 'src', 'weather', 'art.ts')
    with open(ts, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Made by art/make_pixel_weather.py. Every picture is drawn at 4x.\n')
        f.write('export const MOG_W = %d, MOG_H = %d;\n' % (MW, MH))
        f.write('export const MOG_FRAMES = %s as const;\n' % repr(MOGFRAMES).replace("'", '"'))
        f.write('export const ICON = %d;\n' % IW)
        f.write('export const MAP_W = %d, MAP_H = %d;\n' % (MAPW, MAPH))
        f.write('export const INSET = { x0: %d, y0: %d, x1: %d, y1: %d };\n' % INSET)
        f.write('export const STATIONS: { key: string; zone: number; x: number; y: number }[] = [\n')
        for k, z, x, y in STATIONS:
            f.write("  { key: '%s', zone: %d, x: %d, y: %d },\n" % (k, z, x, y))
        f.write('];\n')
        f.write("export const PICS = {\n  moogle: require('../../assets/weather/moogle.png'),\n"
                "  icons: require('../../assets/weather/icons.png'),\n  map: require('../../assets/weather/map.png'),\n};\n")
    print('weather art written')


if __name__ == '__main__':
    main()
