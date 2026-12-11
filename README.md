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
  bench.js                ← анимированный замер скорости (блок «Скорость»)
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

Блок сразу под первым экраном. Цифры — из журнала изменений Coordinator 0.3.4: полная проверка комплекта (11 проверок) 26,3 с в 0.3.3 и 8,55 с в 0.3.4; IDS до 67× быстрее ifctester, свойства до 35×, дубликаты до 25×, ТЭП до 16 потоков. В HTML стоит итог замера (без JavaScript и при «уменьшить движение»); `site/bench.js` проигрывает гонку, когда блок попадает в экран. Новые замеры — поменять `data-race` у строк и `data-count` у карточек в `site/index.html`.
