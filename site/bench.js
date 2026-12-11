// Анимированный замер «0.3.4 против 0.3.3». В HTML уже стоит итог замера
// (на случай без JavaScript и для prefers-reduced-motion); скрипт сбрасывает
// полосы в ноль и проигрывает гонку, когда блок попадает в экран.

const fmt = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Сколько секунд замера прошло через `ms` миллисекунд анимации.
// `slowest` — время самой долгой полосы в замере (26,3 с).
// Обе полосы читают одно и то же время, поэтому соотношение 3,1× сохраняется
// при любом правиле: меняется только ощущение скорости гонки.
function simulatedSeconds(ms, slowest) {
  // TODO(human): правило сжатия времени (длительность и характер гонки)
  return Math.min(slowest, ms / 1000 * 6);
}

export function mountBench(root) {
  const race = root.querySelector('.race');
  const replay = root.querySelector('[data-race-replay]');
  const rows = [...root.querySelectorAll('[data-race]')].map(row => ({
    row,
    total: Number(row.dataset.race),
    bar: row.querySelector('.race-bar'),
    time: row.querySelector('[data-race-time]')
  }));
  const counters = [...root.querySelectorAll('[data-count]')].map(node => ({ node, to: Number(node.dataset.count) }));
  const slowest = Math.max(...rows.map(r => r.total));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let started;

  function draw(seconds) {
    for (const r of rows) {
      const t = Math.min(seconds, r.total);
      r.bar.style.width = `${t / slowest * 100}%`;
      r.time.textContent = fmt.format(Math.round(t * 10) / 10);
      r.row.toggleAttribute('data-done', seconds >= r.total);
    }
    const share = seconds / slowest;
    const eased = 1 - Math.pow(1 - Math.min(1, share * 1.6), 3);
    for (const c of counters) c.node.textContent = String(Math.max(1, Math.round(c.to * eased)));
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

  if (reduced.matches) return; // остаётся итог из HTML
  draw(0);
  const seen = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    seen.disconnect();
    play();
  }, { threshold: .45 });
  seen.observe(race);
  replay.addEventListener('click', play);
}
