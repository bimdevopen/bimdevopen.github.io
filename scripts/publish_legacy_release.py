"""Публикует Coordinator 0.2.9 (прежние требования ЦИМ АГР) в Coordinator-releases.

ВАЖНО: релиз создаётся с make_latest=false. Автообновление 0.3.x читает
releases/latest/download/latest.json; если 0.2.9 станет «последним», у всех
пользователей сломается проверка обновлений. Скрипт проверяет это до и после.

Токен: Fine-grained PAT с правом Contents: Read and write на Coordinator-releases.
Передаётся через файл, а не аргументом:

    python scripts/publish_legacy_release.py --token-file путь\\к\\файлу [--dry-run]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

REPO = "nikolaikrasilnikov/Coordinator-releases"
TAG = "v0.2.9"
SRC = Path(r"E:\POLY\releases\v0.2.9_old_requirements")
FILE = "Coordinator_0.2.9_x64-setup.exe"
SHA256 = "50ced4569dd2462db4631d36b23683687b01292976248394e370e39669f89087"
NOTES = """Версия для проектов по **прежним требованиям ЦИМ АГР** (до 20.11.2026).
Для новых требований используйте актуальную версию Coordinator.

""" + "{notes}" + """

SHA-256: `""" + SHA256 + "`"


def api(method: str, url: str, token: str, body: bytes | None = None, ctype: str = "application/json") -> dict:
    req = urllib.request.Request(url, data=body, method=method, headers={
        "Accept": "application/vnd.github+json", "Authorization": f"Bearer {token}",
        "User-Agent": "bimdev-site-builder", "Content-Type": ctype,
    })
    with urllib.request.urlopen(req, timeout=600) as resp:
        raw = resp.read()
        return json.loads(raw) if raw else {}


def latest_tag(token: str) -> str:
    return api("GET", f"https://api.github.com/repos/{REPO}/releases/latest", token)["tag_name"]


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--token-file", required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    token = Path(args.token_file).read_text(encoding="utf-8").strip()

    data = (SRC / FILE).read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest != SHA256:
        print("Хеш установщика не совпадает с SHA256SUMS.txt — публикация остановлена.", file=sys.stderr)
        return 1
    notes_md = (SRC / "Обновления-0.2.9.md").read_text(encoding="utf-8").strip()
    notes = NOTES.format(notes="\n".join(notes_md.splitlines()[1:]).strip())

    before = latest_tag(token)
    print("Сейчас последний релиз:", before)
    if args.dry_run:
        print("Проверка пройдена, загрузка не выполнялась (--dry-run).")
        return 0

    rel = api("POST", f"https://api.github.com/repos/{REPO}/releases", token, json.dumps({
        "tag_name": TAG, "name": "Coordinator 0.2.9 — прежние требования ЦИМ АГР",
        "body": notes, "draft": True, "prerelease": False, "make_latest": "false",
    }).encode())
    upload = rel["upload_url"].split("{")[0] + f"?name={FILE}"
    print("Загружаю", FILE, f"({len(data) / 1e6:.1f} МБ)…")
    asset = api("POST", upload, token, data, "application/octet-stream")
    if asset.get("size") != len(data):
        print("Размер загруженного файла не совпал — релиз оставлен черновиком.", file=sys.stderr)
        return 1
    api("PATCH", f"https://api.github.com/repos/{REPO}/releases/{rel['id']}", token,
        json.dumps({"draft": False, "make_latest": "false"}).encode())

    after = latest_tag(token)
    print("Опубликовано:", rel["html_url"].replace("/untagged-", "/"), "| последний релиз:", after)
    if after != before:
        print("ВНИМАНИЕ: «последний» релиз изменился — верните", before, "вручную.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
