// Анимации замера и раздела «Отделка МОП». В HTML уже стоит итог (на случай без
// JavaScript и для prefers-reduced-motion); скрипт сбрасывает всё в начало и
// проигрывает, когда блок попадает в экран.

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Сколько секунд замера прошло через `ms` миллисекунд анимации.
// `slowest` — время самой долгой полосы в замере (26,3 с).
// Обе полосы читают одно и то же время, поэтому соотношение 5,5× сохраняется
// при любом правиле: меняется только ощущение скорости гонки.
function simulatedSeconds(ms, slowest) {
  // TODO(human): правило сжатия времени (длительность и характер гонки)
  return Math.min(slowest, ms / 1000 * 5);
}

function decimals(text) {
  const part = text.split(',')[1];
  return part ? part.length : 0;
}

function onceVisible(element, threshold, callback) {
  const seen = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    seen.disconnect();
    callback();
  }, { threshold });
  seen.observe(element);
}

function mountRace(race) {
  const replay = race.querySelector('[data-race-replay]');
  const rows = [...race.querySelectorAll('[data-race]')].map(row => {
    const time = row.querySelector('[data-race-time]');
    return { row, time, total: Number(row.dataset.race), fmt: new Intl.NumberFormat('ru-RU', { minimumFractionDigits: decimals(time.textContent), maximumFractionDigits: decimals(time.textContent) }) };
  });
  const bars = rows.map(r => r.row.querySelector('.race-bar'));
  const slowest = Math.max(...rows.map(r => r.total));
  let frame = 0;
  let started;

  function draw(seconds) {
    rows.forEach((r, i) => {
      const t = Math.min(seconds, r.total);
      bars[i].style.width = `${t / slowest * 100}%`;
      r.time.textContent = r.fmt.format(t);
      r.row.toggleAttribute('data-done', seconds >= r.total);
    });
  }

  function tick(now) {
    started ??= now;
    const seconds = simulatedSeconds(now - started, slowest);
    draw(seconds);
    if (seconds < slowest) {
      frame = requestAnimationFrame(tick);
    } else {
      frame = 0;
      race.removeAttribute('data-running');
      replay.hidden = false;
    }
  }

  function play() {
    cancelAnimationFrame(frame);
    started = undefined;
    replay.hidden = true;
    race.setAttribute('data-running', '');
    draw(0);
    frame = requestAnimationFrame(tick);
  }

  draw(0);
  onceVisible(race, .45, play);
  replay.addEventListener('click', play);
}

// Строка таблицы появляется, когда до неё доходит прокрутка, в три шага:
// 1) видно время v0.3.3; 2) в колонке v0.3.4 стоит то же число и уменьшается
// до нового времени; 3) справа проступает зелёный процент экономии.
// Строки, вошедшие в экран вместе, идут лесенкой.
const OLD_PAUSE = 550;   // сколько видно только v0.3.3, мс
const SHRINK = 1300;     // сколько число уменьшается, мс

function formatMs(value, places) {
  const digits = value < 10 ? places : 0;
  return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value) + ' мс';
}

function playRow(row, delay) {
  const cell = row.querySelector('.bt-new');
  const final = cell.textContent;
  const to = Number(final.replace(/[^\d,]/g, '').replace(',', '.'));
  const from = Number(cell.dataset.from);
  const places = decimals(final.replace(/[^\d,]/g, ''));
  cell.textContent = formatMs(from, places);
  row.style.setProperty('--d', `${delay}ms`);
  row.dataset.step = 'old';
  setTimeout(() => {
    row.dataset.step = 'new';
    let start;
    const step = now => {
      start ??= now;
      const share = Math.min(1, (now - start) / SHRINK);
      const eased = 1 - Math.pow(1 - share, 3);
      cell.textContent = share < 1 ? formatMs(from + (to - from) * eased, places) : final;
      if (share < 1) requestAnimationFrame(step);
      else row.dataset.step = 'save';
    };
    requestAnimationFrame(step);
  }, delay + OLD_PAUSE);
}

function mountTable(table) {
  const rows = [...table.tBodies[0].rows];
  table.dataset.anim = 'ready';
  const seen = new IntersectionObserver(entries => {
    const entering = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
    entering.sort((a, b) => a.rowIndex - b.rowIndex).forEach((row, k) => {
      seen.unobserve(row);
      playRow(row, Math.min(k, 5) * 140);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: .4 });
  for (const row of rows) seen.observe(row);
}

// Изометрия МОП собирается один раз, как только раздел показался: пол, стены, потолок.
function mountMop(figure) {
  figure.dataset.mop = 'ready';
  onceVisible(figure, .12, () => { figure.dataset.mop = 'shown'; });
}

export function mountBench(root) {
  if (reduced.matches) return; // остаётся итог из HTML
  const race = root.querySelector('.race');
  const table = root.querySelector('.bench-table');
  if (race) mountRace(race);
  if (table) mountTable(table);
}

export function mountMopMotion(figure) {
  if (!reduced.matches) mountMop(figure);
}
