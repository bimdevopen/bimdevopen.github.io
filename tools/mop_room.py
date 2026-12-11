"""Рисует изометрию МОП для раздела «Отделка МОП»: site/mop-room.svg.

Комната в осях x (вправо-вниз), y (влево-вниз), z (вверх). Задние стены — по x=0 и y=0,
передние — низкие срезанные парапеты, потолок висит над комнатой. Классы слоёв
(mop-floor, mop-wall, mop-ceiling, mop-label) анимирует styles.css.

    python tools/mop_room.py
"""
from math import cos, radians
from pathlib import Path

U = 30                      # пикселей на метр
X, Y, H = 10.0, 7.0, 3.6    # комната
T = .45                     # толщина стен
PARAPET = 1.1               # высота срезанных передних стен
LIFT = 1.5                  # на сколько поднят потолок
C30 = cos(radians(30))
OX, OY = 250, 250           # сдвиг начала координат в кадре


def p(x, y, z=0.0):
    return f"{OX + (x - y) * C30 * U:.1f},{OY + ((x + y) * .5 - z) * U:.1f}"


def poly(points, cls, extra=""):
    return f'<path class="{cls}" d="M{" L".join(p(*q) for q in points)}Z"{extra}/>'


def line(a, b, cls):
    return f'<path class="{cls}" d="M{p(*a)} L{p(*b)}"/>'


def box(x0, y0, x1, y1, z0, z1, cls):
    """Видимые грани прямоугольного бруска: верх, перед по y=y1, перед по x=x1."""
    return "".join([
        poly([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], cls + " top"),
        poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], cls + " side-y"),
        poly([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], cls + " side-x"),
    ])


out = []
# основание (плита) под комнатой и стенами
out.append(box(-T, -T, X + T, Y + T, -.35, 0, "mop-slab"))
# чистый пол и плитка
out.append('<g class="mop-floor">')
out.append(poly([(0, 0, 0), (X, 0, 0), (X, Y, 0), (0, Y, 0)], "mop-finish floor"))
for i in range(1, int(X)):
    out.append(line((i, 0, 0), (i, Y, 0), "mop-grid"))
for j in range(1, int(Y)):
    out.append(line((0, j, 0), (X, j, 0), "mop-grid"))
out.append(poly([(0, 0, 0), (X, 0, 0), (X, Y, 0), (0, Y, 0)], "mop-edge"))
out.append('</g>')
# задние стены: торцы сверху и тело
out.append(poly([(-T, -T, 0), (-T, Y, 0), (-T, Y, H), (-T, -T, H)], "mop-wall-out"))
out.append(poly([(-T, -T, H), (X, -T, H), (X, 0, H), (0, 0, H), (0, Y, H), (-T, Y, H)], "mop-cap"))
# отделка стен (внутренние грани)
out.append('<g class="mop-wall">')
out.append(poly([(0, 0, 0), (X, 0, 0), (X, 0, H), (0, 0, H)], "mop-finish wall-x"))
out.append(poly([(0, 0, 0), (0, Y, 0), (0, Y, H), (0, 0, H)], "mop-finish wall-y"))
for i in (3.4, 6.8):
    out.append(line((i, 0, 0), (i, 0, H), "mop-grid"))
out.append(line((0, 3.5, 0), (0, 3.5, H), "mop-grid"))
out.append(poly([(0, 0, 0), (X, 0, 0), (X, 0, H), (0, 0, H)], "mop-edge"))
out.append(poly([(0, 0, 0), (0, Y, 0), (0, Y, H), (0, 0, H)], "mop-edge"))
out.append('</g>')
# двери лифтов на стене y=0 и почтовые ящики на стене x=0
for x0 in (5.0, 7.4):
    out.append(poly([(x0, 0, 0), (x0 + 1.6, 0, 0), (x0 + 1.6, 0, 2.3), (x0, 0, 2.3)], "mop-door"))
    out.append(line((x0 + .8, 0, 0), (x0 + .8, 0, 2.3), "mop-door-line"))
out.append(box(0, 1.2, .35, 3.4, 1.0, 2.3, "mop-item"))
# мебель на полу
out.append(box(2.0, 4.6, 3.4, 5.3, 0, .45, "mop-item"))
out.append(box(5.6, 4.2, 8.6, 4.8, 0, .45, "mop-item"))
# передние срезанные стены
out.append(box(0, Y, X + T, Y + T, 0, PARAPET, "mop-cut"))
out.append(box(X, -T, X + T, Y, 0, PARAPET, "mop-cut"))
# потолок
z = H + LIFT
out.append('<g class="mop-ceiling">')
for c in ((0, 0), (X, 0), (0, Y), (X, Y)):
    out.append(line((*c, H), (*c, z), "mop-drop"))
out.append(poly([(0, 0, z), (X, 0, z), (X, Y, z), (0, Y, z)], "mop-finish ceiling"))
for i in (2.5, 5, 7.5):
    out.append(line((i, 0, z), (i, Y, z), "mop-grid"))
for j in (2.33, 4.66):
    out.append(line((0, j, z), (X, j, z), "mop-grid"))
out.append(poly([(0, 0, z), (X, 0, z), (X, Y, z), (0, Y, z)], "mop-edge"))
out.append('</g>')

# подписи: точка на слое, выноска вправо к общему краю
EDGE_X = 600
labels = [("03", "потолок", (X, Y * .15, z)), ("02", "стены", (X * .93, 0, 1.0)), ("01", "пол", (X * .72, Y * .75, 0))]
for n, (num, name, at) in enumerate(labels, 1):
    sx, sy = map(float, p(*at).split(","))
    k = 4 - n
    out.append(f'<g class="mop-label mop-label-{k}">'
               f'<path class="mop-leader" d="M{sx:.1f},{sy:.1f} H{EDGE_X - 12}"/>'
               f'<circle class="mop-dot" cx="{sx:.1f}" cy="{sy:.1f}" r="5"/>'
               f'<text x="{EDGE_X}" y="{sy + 5:.1f}"><tspan class="mop-num">{num}</tspan> {name}</text></g>')

svg = ('<svg class="mop-art" viewBox="30 80 700 460" role="img" '
       'aria-label="Изометрия МОП: пол, стены и потолок с отделкой, подписи 01 пол, 02 стены, 03 потолок">'
       + "".join(out) + "</svg>\n")
Path(__file__).resolve().parents[1].joinpath("site", "mop-room.svg").write_text(svg, encoding="utf-8")
print("site/mop-room.svg", len(svg))
