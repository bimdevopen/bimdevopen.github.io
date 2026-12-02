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
  room-before.svg, room-after.svg ← слой помещения с анимацией поверх рендера
  assets/                 ← шрифты, каска, скриншоты, рендер здания ifc-building.webp
scripts/update_downloads.py ← пишет site/downloads.json из GitHub Releases
scripts/build.mjs         ← собирает dist/ (версия и ссылка — из downloads.json)
scripts/preview.mjs       ← локальный просмотр: npm run preview → http://127.0.0.1:4177/
tools/render-studio.html  ← сцена рендера здания (three.js)
tools/room_overlay.py     ← слои помещения из tools/room.json
.github/workflows/pages.yml ← сборка и публикация
```

| Событие | Что происходит |
|---|---|
| `git push` в `main` | Сайт пересобирается и публикуется за 1–2 минуты |
| Раз в 6 часов | Сборка подтягивает последнюю версию установщика |
| Посетитель открыл страницу | Браузер сверяет последний релиз через GitHub API, новая версия видна сразу |

Кнопки скачивания размечены `data-dl="coordinator"`, номер версии — `data-dl-text="coordinator.version"`. При правке вёрстки эти атрибуты нужно сохранить.

## Схема «до/после»

Под схемой — один рендер здания в два этажа в стиле вьюпорта Coordinator (`assets/ifc-building.webp`). Помещение поверх — векторный слой (`site/room-*.svg`) с анимацией из исходных схем: бегущий штрих по контуру «до», заливка и подъём света «после».

Перерисовать: положить рядом с `tools/render-studio.html` папку `three/` (`three.module.js`, `three.core.js` и `lines/` из `app/static/vendor/three` Coordinator), открыть через локальный сервер `render-studio.html?w=1080&h=620`, сохранить снимок в `site/assets/ifc-building.webp`, текст из `<pre id="room">` — в `tools/room.json`, затем `python tools/room_overlay.py`.

## Позже

- **Свой домен:** файл `site/CNAME` с доменом, записи GitHub Pages в DNS, HTTPS бесплатно. В `build.mjs` добавить `CNAME` в список копируемых файлов.
- **Неактивный репозиторий:** после 60 дней без коммитов GitHub отключает расписание. Живая проверка в браузере продолжит работать; пересборку можно запустить вручную: **Actions → Публикация сайта → Run workflow**.
