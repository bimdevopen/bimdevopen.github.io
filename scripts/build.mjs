import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { product } from '../site/product.mjs';

const source = fileURLToPath(new URL('../site/', import.meta.url));
export const dist = fileURLToPath(new URL('../dist/', import.meta.url));

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);

function checkedUrl(value, protocols) {
  const url = new URL(value);
  if (!protocols.includes(url.protocol) || url.username || url.password ||
      (url.protocol === 'mailto:' && !url.pathname.trim())) {
    throw new Error(`Недопустимый адрес для сайта: ${url.protocol}`);
  }
  return escape(url.href);
}

function renderContacts({ contacts, telegram }) {
  const channels = [...contacts];
  if (telegram) {
    const url = new URL(telegram);
    if (url.protocol !== 'https:' || url.hostname !== 't.me' || url.pathname === '/') {
      throw new Error('Укажите подтверждённую ссылку на канал или профиль Telegram');
    }
    channels.unshift({ label: 'Telegram-канал bim/dev', url: url.href });
  }
  if (!channels.length) return '<p>Контакты появятся после подтверждения.</p>';
  const links = channels.map(({ label, url }) => {
    if (typeof label !== 'string' || !label.trim()) throw new Error('Укажите название контакта');
    return `<li><a href="${checkedUrl(url, ['https:', 'mailto:'])}">${escape(label.trim())}</a></li>`;
  });
  return `<ul>${links.join('')}</ul>`;
}

// Актуальный установщик: из downloads.json, если его уже собрали, иначе ссылка на страницу релизов.
async function installer() {
  const fallback = { version: '', url: 'https://github.com/nikolaikrasilnikov/Coordinator-releases/releases/latest' };
  try {
    const { products } = JSON.parse(await readFile(join(source, 'downloads.json'), 'utf8'));
    const p = products.coordinator;
    return p?.available ? { version: p.version, url: p.url } : fallback;
  } catch {
    return fallback;
  }
}

export async function build() {
  const [template, art, dl] = await Promise.all([
    readFile(join(source, 'index.html'), 'utf8'),
    readFile(join(source, 'hero.svg'), 'utf8'),
    installer()
  ]);
  const values = {
    platform: escape(product.platform),
    contacts: renderContacts(product),
    'hero-art': art.trim(),
    'dl-version': escape(dl.version),
    'dl-url': checkedUrl(dl.url, ['https:'])
  };
  const page = template.replace(/{{([\w-]+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Неизвестное поле шаблона: ${key}`);
    return values[key];
  });

  await mkdir(dist, { recursive: true });
  await Promise.all([
    writeFile(join(dist, 'index.html'), page),
    cp(join(source, 'assets'), join(dist, 'assets'), { recursive: true }),
    ...['theme.js', 'main.js', 'ifc-selection.js', 'motion.js', 'styles.css', 'downloads.js', 'downloads.json', '.nojekyll'].map(file =>
      cp(join(source, file), join(dist, file)).catch(error => { if (file !== 'downloads.json') throw error; }))
  ]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
}
