const selectionTime = 3600;
const idleTime = 4800;
const firstCueDelay = 1250;
const enterDelay = 85;
const leaveDelay = 150;
const travelTime = 280;
const cueExitTime = 150;

// Move the server-rendered frame into viewport coordinates. Declared targets
// keep their own semantics and never depend on the frame for focus or input.
export function mountIfcSelection({ frame, title, scope }) {
  const tag = frame.querySelector('.selection-tag');
  const targets = new Set(scope.querySelectorAll('[data-ifc-select]'));
  const owner = frame.ownerDocument;
  const view = owner.defaultView;
  const transforming = new Set();
  let target = null;
  let candidate = null;
  let hover = null;
  let enabled;
  let titleVisible;
  let hoverTimer;
  let cueTimer;
  let cueExitTimer;
  let geometryFrame = 0;
  let rendered;
  let travel;
  let retarget = false;

  frame.dataset.ifcOverlay = '';
  frame.hidden = true;
  owner.body.append(frame);

  function queueRect() {
    if (!geometryFrame) geometryFrame = view.requestAnimationFrame(placeFrame);
  }

  function placeFrame(time) {
    geometryFrame = 0;
    const rect = target?.getBoundingClientRect();
    frame.hidden = !rect || !rect.width || !rect.height || rect.bottom <= 0 || rect.top >= view.innerHeight;
    if (frame.hidden) {
      rendered = travel = undefined;
      return;
    }

    const next = [rect.left, rect.top, rect.width, rect.height];
    if (!enabled) travel = undefined;
    if (enabled && retarget && rendered) {
      travel = { time, offset: rendered.map((value, index) => value - next[index]) };
    }
    retarget = false;

    // Decay the offset from the new target, rather than tween to a stale snapshot.
    // Scrolling and a moving card update the live destination in the same frame.
    if (travel && time - travel.time < travelTime) {
      const progress = (time - travel.time) / travelTime;
      const remaining = 1 - progress * progress * (3 - 2 * progress);
      rendered = next.map((value, index) => value + travel.offset[index] * remaining);
    } else {
      travel = undefined;
      rendered = next;
    }
    const [x, y, width, height] = rendered;
    const below = frame.hasAttribute('data-ifc-tag-below');
    frame.toggleAttribute('data-ifc-tag-below', y < (below ? 27 : 23));
    frame.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    if (enabled && (travel || transforming.has(target) || target.hasAttribute('data-ifc-follow'))) queueRect();
  }

  function select(next, mode) {
    if (frame.dataset.ifcMode !== mode) frame.dataset.ifcMode = mode;
    if (target === next) return;
    target = next;
    retarget = true;
    if (next) tag.textContent = next.dataset.ifcSelect;
    queueRect();
  }

  function playCue() {
    select(title, 'auto');
    frame.dataset.ifcCue = 'running';
    cueTimer = view.setTimeout(() => {
      delete frame.dataset.ifcCue;
      select(title, 'rest');
      cueTimer = view.setTimeout(playCue, idleTime);
    }, selectionTime);
  }

  function stopCue(fade) {
    view.clearTimeout(cueTimer);
    if (!frame.hasAttribute('data-ifc-cue')) return;
    if (!fade) {
      view.clearTimeout(cueExitTimer);
      delete frame.dataset.ifcCue;
    } else if (frame.dataset.ifcCue === 'running') {
      frame.dataset.ifcCue = 'leaving';
      cueExitTimer = view.setTimeout(() => { delete frame.dataset.ifcCue; }, cueExitTime);
    }
  }

  function showRest(delay) {
    select(titleVisible ? title : null, 'rest');
    if (enabled && titleVisible) cueTimer = view.setTimeout(playCue, delay);
  }

  function targetFor(node) {
    const next = node?.closest?.('[data-ifc-select]');
    return targets.has(next) && !next.matches(':disabled, [aria-disabled="true"]') ? next : null;
  }

  function consider(next) {
    if (next === candidate) return;
    candidate = next;
    view.clearTimeout(hoverTimer);
    stopCue(enabled);
    if (frame.dataset.ifcMode === 'auto') select(target, 'rest');
    if (next && next === hover) return;
    hoverTimer = view.setTimeout(() => {
      hover = next;
      if (hover) select(hover, 'hover');
      else showRest(idleTime);
    }, next ? enterDelay : leaveDelay);
  }

  scope.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') consider(targetFor(event.target));
  }, { passive: true });
  scope.addEventListener('pointerout', event => {
    if (event.pointerType !== 'touch') consider(targetFor(event.relatedTarget));
  }, { passive: true });
  for (const type of ['transitionrun', 'transitionend', 'transitioncancel']) {
    scope.addEventListener(type, event => {
      if (event.propertyName !== 'transform' || !targets.has(event.target)) return;
      if (type === 'transitionrun') transforming.add(event.target);
      else transforming.delete(event.target);
      if (event.target === target) queueRect();
    }, { passive: true });
  }
  view.addEventListener('scroll', queueRect, { capture: true, passive: true });
  view.addEventListener('resize', queueRect, { passive: true });
  const boxes = new ResizeObserver(queueRect);
  for (const item of targets) boxes.observe(item);

  return {
    setMotion({ active, visible }) {
      if (enabled === active && titleVisible === visible) return;
      enabled = active;
      titleVisible = visible;
      stopCue(false);
      if (!hover && !candidate) showRest(firstCueDelay);
      else if (frame.dataset.ifcMode === 'auto') select(target, 'rest');
      queueRect();
    }
  };
}
