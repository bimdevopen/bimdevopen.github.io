import { mountIfcSelection } from './ifc-selection.js';
import { mountMotion } from './motion.js';
import { mountBench, mountMopMotion } from './bench.js';

const root = document.documentElement;
const theme = document.querySelector('.theme');
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.hidden = false;
theme.addEventListener('click', () => {
  const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = nextTheme;
  theme.setAttribute('aria-pressed', String(nextTheme === 'dark'));
  try {
    localStorage.setItem('bimdev-theme', nextTheme);
  } catch {
    // The current page keeps its theme when persistence is unavailable.
  }
});

const dialog = document.querySelector('.lightbox');
const dialogImage = dialog.querySelector('img');
const dialogTitle = dialog.querySelector('h2');
const closeButton = dialog.querySelector('button');
if (dialog.showModal) {
  let outsideDown = false;
  const outsideImage = target => target === dialog || !target.closest('img, button, form');
  dialog.addEventListener('pointerdown', event => {
    outsideDown = event.isPrimary && event.button === 0 && outsideImage(event.target);
  });
  dialog.addEventListener('pointercancel', () => { outsideDown = false; });
  dialog.addEventListener('close', () => { outsideDown = false; });
  dialog.addEventListener('click', event => {
    if (outsideDown && outsideImage(event.target) && event.detail > 0) dialog.close();
    outsideDown = false;
  });

  document.querySelectorAll('a[data-capture]').forEach(link => {
    link.tabIndex = 0;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialogTitle.textContent = link.dataset.capture;
      dialogImage.alt = link.querySelector('img').alt;
      dialogImage.src = link.href;
      link.focus({ preventScroll: true });
      dialog.showModal();
    });
  });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      closeButton.focus();
    }
  });
}

const hero = document.querySelector('.hero');
const title = hero.querySelector('.hero-selection');
const selection = mountIfcSelection({
  frame: title.querySelector('.selection-box'),
  title,
  scope: document
});
mountMotion({
  hero,
  art: hero.querySelector('.art'),
  title,
  control: hero.querySelector('.motion-toggle'),
  selection
});

const bench = document.querySelector('[data-bench]');
if (bench) mountBench(bench);
const mop = document.querySelector('[data-mop]');
if (mop) mountMopMotion(mop);
