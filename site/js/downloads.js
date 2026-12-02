/*
 * Подставляет на страницу актуальные установщики.
 *
 * Контракт для любой вёрстки (менять дизайн можно как угодно, атрибуты — оставить):
 *   <a data-dl="coordinator" href="запасная ссылка">…</a>      → href = прямая ссылка на установщик
 *   <span data-dl-text="coordinator.version">0.3.3</span>     → текст поля (version, date, size, sha256, file)
 *   <a data-dl-release="coordinator" href="…">                → href = страница релиза на GitHub
 *   [data-dl-if="mop"]                                        → скрыт, если продукта ещё нет
 *   [data-dl-missing="mop"]                                   → виден, только пока продукта нет
 *
 * Порядок: сначала site/downloads.json (собирается при публикации), затем живой запрос
 * к GitHub API, чтобы новая версия появилась на сайте сразу после выпуска релиза.
 */
(function () {
  "use strict";

  const fmt = {
    version: (p) => p.version,
    date: (p) => p.published_at ? new Date(p.published_at).toLocaleDateString("ru-RU") : "",
    size: (p) => p.size ? Math.round(p.size / 1e6) + " МБ" : "",
    sha256: (p) => p.sha256 || "",
    file: (p) => p.file || "",
  };

  function apply(products) {
    for (const [key, p] of Object.entries(products)) {
      document.querySelectorAll(`[data-dl-if="${key}"]`).forEach((el) => { el.hidden = !p.available; });
      document.querySelectorAll(`[data-dl-missing="${key}"]`).forEach((el) => { el.hidden = !!p.available; });
      if (!p.available) continue;
      document.querySelectorAll(`[data-dl="${key}"]`).forEach((el) => {
        el.href = p.url;
        el.setAttribute("download", p.file || "");
      });
      document.querySelectorAll(`[data-dl-release="${key}"]`).forEach((el) => { el.href = p.release_url; });
      document.querySelectorAll("[data-dl-text]").forEach((el) => {
        const [k, field] = el.dataset.dlText.split(".");
        if (k === key && fmt[field]) el.textContent = fmt[field](p);
      });
    }
  }

  async function live(key, p) {
    const res = await fetch(`https://api.github.com/repos/${p.live.repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return null;
    const rel = await res.json();
    const asset = (rel.assets || []).find((a) => new RegExp(p.live.asset).test(a.name));
    if (!asset) return null;
    const digest = asset.digest || "";
    return {
      ...p,
      available: true,
      version: rel.tag_name.replace(/^v/, ""),
      tag: rel.tag_name,
      published_at: rel.published_at,
      file: asset.name,
      url: asset.browser_download_url,
      size: asset.size,
      sha256: digest.startsWith("sha256:") ? digest.slice(7) : p.sha256,
      release_url: rel.html_url,
    };
  }

  async function run() {
    let data;
    try {
      const res = await fetch("downloads.json", { cache: "no-cache" });
      data = await res.json();
    } catch (_) {
      return; // остаются запасные ссылки из вёрстки
    }
    apply(data.products);
    for (const [key, p] of Object.entries(data.products)) {
      if (!p.live) continue;
      try {
        const fresh = await live(key, p);
        if (fresh && fresh.tag !== p.tag) apply({ [key]: fresh });
      } catch (_) { /* лимит API или нет сети — оставляем данные из downloads.json */ }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
