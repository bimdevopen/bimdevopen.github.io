import { mountIfcSelection } from './ifc-selection.js';
import { mountMotion } from './motion.js';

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
  proof: document.querySelector('.comparison'),
  control: hero.querySelector('.motion-toggle'),
  selection
});
