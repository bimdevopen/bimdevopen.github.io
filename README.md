# Сайт bim/dev

Статический сайт bim/dev с одной актуальной версией Coordinator.

- **Адрес:** https://bimdevopen.github.io/ — GitHub Pages, организация `bimdevopen`.
- **Дизайн:** вёрстка из [VladChok/bimdev-website](https://github.com/VladChok/bimdev-website) с правками владельца.
- **Установщик:** берётся из GitHub Releases в `nikolaikrasilnikov/Coordinator-releases`. Номер версии и ссылку руками менять не нужно.

## Как это устроено

```
site/                     ← исходники страницы
  index.html              ← шаблон; {{…}} заполняет сборка
  styles.css, *.js        ← стили, движение, выделение IFC, тема
  hero.svg                ← маскот в каске
  product.mjs             ← платформа и контакты (Telegram)
  downloads.js            ← в браузере подставляет свежую версию из GitHub
  assets/                 ← шрифты, каска, рендеры здания ifc-*.webp
scripts/update_downloads.py ← пишет site/downloads.json из GitHub Releases
scripts/build.mjs         ← собирает dist/ (версия и ссылка — из downloads.json)
scripts/preview.mjs       ← локальный просмотр: npm run preview → http://127.0.0.1:4177/
tools/render-studio.html  ← сцены для рендеров ifc-*.webp (three.js)
.github/workflows/pages.yml ← сборка и публикация
```

| Событие | Что происходит |
|---|---|
| `git push` в `main` | Сайт пересобирается и публикуется за 1–2 минуты |
| Раз в 6 часов | Сборка подтягивает последнюю версию установщика |
| Посетитель открыл страницу | Браузер сверяет последний релиз через GitHub API, новая версия видна сразу |

Кнопки скачивания размечены `data-dl="coordinator"`, номер версии — `data-dl-text="coordinator.version"`. При правке вёрстки эти атрибуты нужно сохранить.

## Рендеры здания

Картинки в «Как работает» и «Возможностях» — рендеры условного здания в стиле вьюпорта Coordinator. Чтобы перерисовать: положить рядом с `tools/render-studio.html` папку `three/` (файлы `three.module.js`, `three.core.js` и `lines/` из `app/static/vendor/three` Coordinator), открыть через локальный сервер `render-studio.html?s=before&w=1080&h=620` (сцены `before`, `after` 1080×620; `tep`, `check`, `merge`, `agent` 800×600) и сохранить снимок в `site/assets/ifc-<сцена>.webp`.

## Позже

- **Свой домен:** файл `site/CNAME` с доменом, записи GitHub Pages в DNS, HTTPS бесплатно. В `build.mjs` добавить `CNAME` в список копируемых файлов.
- **Неактивный репозиторий:** после 60 дней без коммитов GitHub отключает расписание. Живая проверка в браузере продолжит работать; пересборку можно запустить вручную: **Actions → Публикация сайта → Run workflow**.
