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

// Каждая строка таблицы появляется, когда до неё доходит прокрутка: строка
// проявляется из размытия, полоса «время 0.3.3» сжимается до доли 0.3.4,
// множитель отсчитывается от 1×. Строки, вошедшие в экран вместе, идут лесенкой.
function countUp(node, delay) {
  const places = decimals(node.dataset.count);
  const to = Number(node.dataset.count.replace(',', '.'));
  const fmt = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: places, maximumFractionDigits: places });
  node.textContent = fmt.format(1);
  let start;
  const step = now => {
    start ??= now + delay;
    const share = Math.max(0, Math.min(1, (now - start) / 1300));
    node.textContent = fmt.format(1 + (to - 1) * (1 - Math.pow(1 - share, 4)));
    if (share < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function mountTable(table) {
  const rows = [...table.tBodies[0].rows];
  table.dataset.anim = 'ready';
  for (const row of rows) row.querySelector('[data-count]').textContent = '1';
  const seen = new IntersectionObserver(entries => {
    const entering = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
    entering.sort((a, b) => a.rowIndex - b.rowIndex).forEach((row, k) => {
      seen.unobserve(row);
      const delay = Math.min(k, 5) * 90;
      row.style.setProperty('--d', `${delay}ms`);
      row.setAttribute('data-shown', '');
      countUp(row.querySelector('[data-count]'), delay + 300);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: .35 });
  for (const row of rows) seen.observe(row);
}

function mountMop(figure) {
  const sync = visible => { figure.dataset.mopMotion = visible && !document.hidden ? 'running' : 'paused'; };
  let visible = false;
  new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    sync(visible);
  }, { threshold: .25 }).observe(figure);
  document.addEventListener('visibilitychange', () => sync(visible));
  sync(false);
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
