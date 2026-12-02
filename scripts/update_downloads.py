"""Собирает site/downloads.json из GitHub Releases.

Для каждого продукта из downloads.config.json находит релиз (последний или по тегу)
и установщик по шаблону имени, затем пишет версию, дату, ссылку, размер и SHA-256.
Токен необязателен: в GitHub Actions передаётся GITHUB_TOKEN, локально хватает лимита без него.

    python scripts/update_downloads.py            # пишет site/downloads.json
    python scripts/update_downloads.py --check    # только показывает, без записи
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "downloads.config.json"
OUT = ROOT / "site" / "downloads.json"
API = "https://api.github.com/repos/{repo}/releases/{which}"


def fetch(url: str) -> dict:
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "bimdev-site-builder"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as resp:
        return json.load(resp)


def resolve(product: dict) -> dict:
    repo = product.get("repo")
    if not repo:
        return {"available": False, "reason": "репозиторий с релизами не указан"}
    which = product.get("release", "latest")
    which = "latest" if which == "latest" else "tags/" + which.removeprefix("tag:")
    try:
        rel = fetch(API.format(repo=repo, which=which))
    except urllib.error.HTTPError as exc:
        return {"available": False, "reason": f"GitHub ответил {exc.code}"}
    pattern = re.compile(product["asset"])
    asset = next((a for a in rel.get("assets", []) if pattern.search(a["name"])), None)
    if asset is None:
        return {"available": False, "reason": "в релизе нет файла по шаблону " + product["asset"]}
    digest = asset.get("digest") or ""
    return {
        "available": True,
        "version": rel["tag_name"].lstrip("v"),
        "tag": rel["tag_name"],
        "published_at": rel.get("published_at"),
        "file": asset["name"],
        "url": asset["browser_download_url"],
        "size": asset["size"],
        "sha256": digest.removeprefix("sha256:") if digest.startswith("sha256:") else None,
        "release_url": rel["html_url"],
    }


def main() -> int:
    for stream in (sys.stdout, sys.stderr):  # консоль Windows по умолчанию не печатает кириллицу
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="не записывать файл")
    args = ap.parse_args()
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    result = {"generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "products": {}}
    failed_required = []
    for key, product in config["products"].items():
        info = {"title": product.get("title", key), **resolve(product)}
        # для живого обновления в браузере: откуда брать свежую версию
        if product.get("repo") and product.get("release") == "latest":
            info["live"] = {"repo": product["repo"], "asset": product["asset"]}
        result["products"][key] = info
        state = info.get("version") if info["available"] else "нет — " + info["reason"]
        print(f"{key:20} {state}")
        if not info["available"] and not product.get("optional"):
            failed_required.append(key)
    if not args.check:
        OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("записано:", OUT.relative_to(ROOT))
    if failed_required:
        print("Не найдены обязательные продукты:", ", ".join(failed_required), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
