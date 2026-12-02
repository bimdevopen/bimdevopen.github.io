const key = 'bimdev-motion';

function getMotionPreference() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function withinViewport(element) {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < innerHeight;
}

export function mountMotion({ hero, art, title, proof, control, selection }) {
  const root = document.documentElement;
  const controlLabel = control.querySelector('.motion-toggle-label');
  const mirrored = art.querySelector('.mascot-mirror');
  const eyes = mirrored.querySelector('.eyes');
  const bends = art.querySelectorAll('.arm animate');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const precisePointer = matchMedia('(pointer: fine) and (hover: hover)');
  const visible = new Map([art, title, proof].map(element => [element, withinViewport(element)]));
  let preference = getMotionPreference();
  let actorPlaying;
  let started = false;
  let pointer;
  let changed = false;
  let frame = 0;
  let lastTime;
  let current = { x: 0, y: 0 };
  let destination = current;

  function queueGaze() {
    changed = true;
    if (actorPlaying && pointer && !frame) frame = requestAnimationFrame(drawGaze);
  }

  function drawGaze(time) {
    frame = 0;
    if (!actorPlaying) return;
    if (changed) {
      changed = false;
      const matrix = mirrored.getScreenCTM();
      if (!matrix) return;
      // The inverse already includes the existing left-facing reflection.
      const point = new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix.inverse());
      const x = (point.x - 58) / 34;
      const y = (point.y - 50) / 32;
      const radius = Math.max(1, Math.hypot(x, y));
      destination = { x: x / radius * 2.5, y: y / radius * 1.65 };
    }
    const elapsed = Math.min(50, lastTime === undefined ? 16 : time - lastTime);
    lastTime = time;
    const easing = 1 - Math.exp(-elapsed / 87);
    const distance = Math.hypot(destination.x - current.x, destination.y - current.y);
    current = distance < .015 ? destination : {
      x: current.x + (destination.x - current.x) * easing,
      y: current.y + (destination.y - current.y) * easing
    };
    eyes.setAttribute('transform', `translate(${current.x.toFixed(2)} ${current.y.toFixed(2)})`);
    if (current !== destination) frame = requestAnimationFrame(drawGaze);
    else lastTime = undefined;
  }

  function stopGaze() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
  }

  function update() {
    const limited = reducedMotion.matches;
    const wanted = preference === 'play' || (preference !== 'pause' && precisePointer.matches);
    const allowed = wanted && !limited;
    const present = !document.hidden;
    const playActor = allowed && present && visible.get(art);

    control.hidden = limited;
    controlLabel.textContent = wanted ? 'Приостановить движение' : 'Включить движение';
    root.dataset.motion = allowed ? 'enabled' : 'paused';
    hero.dataset.actor = playActor ? 'running' : 'paused';
    proof.dataset.diagramMotion = allowed && present && visible.get(proof) ? 'running' : 'paused';
    selection.setMotion({ active: allowed && present, visible: present && visible.get(title) });

    if (limited) {
      if (started) {
        art.pauseAnimations?.();
        for (const bend of bends) bend.endElement?.();
        // Sample just past the end so a paused SVG displays the base paths.
        art.setCurrentTime?.(art.getCurrentTime() + .001);
      }
      started = false;
      eyes.removeAttribute('transform');
      current = destination = { x: 0, y: 0 };
    }
    if (playActor === actorPlaying) return;
    actorPlaying = playActor;
    if (actorPlaying) {
      art.unpauseAnimations?.();
      if (!started) {
        for (const bend of bends) bend.beginElement?.();
        started = true;
      }
      queueGaze();
    } else {
      art.pauseAnimations?.();
      stopGaze();
    }
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    queueGaze();
  }, { passive: true });
  window.addEventListener('scroll', queueGaze, { passive: true });
  window.addEventListener('resize', queueGaze, { passive: true });
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  precisePointer.addEventListener('change', update);
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
    update();
  });
  for (const element of visible.keys()) visibility.observe(element);

  control.addEventListener('click', () => {
    preference = root.dataset.motion === 'enabled' ? 'pause' : 'play';
    try {
      localStorage.setItem(key, preference);
    } catch {
      // The current session still obeys the choice.
    }
    update();
  });
  update();
}
