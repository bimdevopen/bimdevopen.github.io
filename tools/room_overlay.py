"""Пишет векторные слои помещения 592 поверх рендера «до/после».

Вход: tools/room.json — проекция помещения в пиксели кадра 1080×620
(её печатает tools/render-studio.html в <pre id="room">).
Выход: site/room-before.svg и site/room-after.svg, сборка вставляет их
в разметку. Стиль и анимации — как в исходных схемах VladChok:
пунктир с бегущим штрихом «до», голубой объём со светом «после».
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
room = json.loads((ROOT / "tools" / "room.json").read_text(encoding="utf-8"))
K = 0.5  # кадр 1080×620 → viewBox 540×310, как у исходных схем


def pts(poly):
    return " ".join(f"{x * K:.1f},{y * K:.1f}" for x, y in poly)


floor, top, sides = room["floor"], room["top"], room["sides"]
head = '<svg class="room-layer" viewBox="0 0 540 310" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'

before = f"""{head}
<polygon points="{pts(floor)}" fill="#ffb85c14" stroke="#ffb85c" stroke-width="3" stroke-dasharray="8 5" stroke-linejoin="round"/>
<polygon class="ifc-trace" points="{pts(floor)}" pathLength="100" fill="none" stroke="#ffe3a6" stroke-width="3.5" stroke-linejoin="round"/>
</svg>
"""

shades = ["#528bf5c7", "#5596f6bd", "#4077e7d1", "#5897fec0", "#679ef7c9"]
side_polys = "\n".join(
    f'<polygon points="{pts(s)}" fill="{shades[i % len(shades)]}" stroke="#8fc6ff"/>' for i, s in enumerate(sides))
clip = "\n".join(f'<polygon points="{pts(s)}"/>' for s in sides) + f'\n<polygon points="{pts(top)}"/>'
ys = [y * K for y, in [(p[1],) for p in floor]]
bottom = max(ys)
after = f"""{head}
<defs>
  <linearGradient id="room-top" x2=".88" y2=".72"><stop stop-color="#a8daff"/><stop offset="1" stop-color="#568cf3"/></linearGradient>
  <linearGradient id="room-scan" x2="0" y2="1">
    <stop stop-color="#e2faff" stop-opacity="0"/><stop offset=".48" stop-color="#e2faff" stop-opacity=".8"/><stop offset="1" stop-color="#acdfff" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="room-clip">
{clip}
  </clipPath>
</defs>
<g stroke-linejoin="round">
<polygon points="{pts(floor)}" fill="#5391ff40" stroke="#8fc6ff" stroke-width="1.3"/>
<g class="ifc-volume">
{side_polys}
<polygon points="{pts(top)}" fill="url(#room-top)" stroke="#b0deff" stroke-width="1.8"/>
</g>
<g clip-path="url(#room-clip)"><rect class="ifc-rise" x="0" y="{bottom - 12:.1f}" width="540" height="38" fill="url(#room-scan)"/></g>
</g>
</svg>
"""
(ROOT / "site" / "room-before.svg").write_text(before, encoding="utf-8")
(ROOT / "site" / "room-after.svg").write_text(after, encoding="utf-8")
print("room-before.svg, room-after.svg")
