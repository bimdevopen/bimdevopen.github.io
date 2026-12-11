# Сайт bim/dev

Статический сайт bim/dev с актуальными установщиками Coordinator и плагина Revit «Отделка МОП».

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
  bench.js                ← анимации замера скорости и раздела «Отделка МОП»
  mop-room.svg            ← изометрия МОП (рисует tools/mop_room.py)
  assets/                 ← шрифты, каска, скриншоты
scripts/update_downloads.py ← пишет site/downloads.json из GitHub Releases
scripts/build.mjs         ← собирает dist/ (версия и ссылка — из downloads.json)
scripts/preview.mjs       ← локальный просмотр: npm run preview → http://127.0.0.1:4177/
.github/workflows/pages.yml ← сборка и публикация
```

| Событие | Что происходит |
|---|---|
| `git push` в `main` | Сайт пересобирается и публикуется за 1–2 минуты |
| Раз в 6 часов | Сборка подтягивает последнюю версию установщика |
| Посетитель открыл страницу | Браузер сверяет последний релиз через GitHub API, новая версия видна сразу |

Кнопки скачивания размечены `data-dl="coordinator"`, номер версии — `data-dl-text="coordinator.version"`. При правке вёрстки эти атрибуты нужно сохранить.

## Замер скорости

Блок сразу под первым экраном: гонка полного прогона (11 проверок, 26,30 с в 0.3.3 → 4,76 с в 0.3.4) и таблица по каждой проверке — те же цифры, что в бенчмарке для Telegram. В HTML стоит итог (без JavaScript и при «уменьшить движение»); `site/bench.js` проигрывает гонку и выводит строки таблицы, когда блок попадает в экран. Новые замеры — поменять `data-race` у строк гонки и значения в таблице `site/index.html`.

## Отделка МОП

Плагин Revit, установщик `AdMOP.exe` из `nikolaikrasilnikov/AdMOP-releases` (продукт `admop` в `downloads.config.json`, кнопки `data-dl="admop"`). Изометрия раздела — `site/mop-room.svg`, её рисует `python tools/mop_room.py`; слои пол/стены/потолок анимирует `styles.css`.
