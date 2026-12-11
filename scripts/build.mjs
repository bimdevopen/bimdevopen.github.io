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

function renderContacts({ telegram }) {
  const url = new URL(telegram);
  if (url.protocol !== 'https:' || url.hostname !== 't.me' || url.pathname === '/') {
    throw new Error('Укажите ссылку на канал Telegram вида https://t.me/…');
  }
  return `<a class="telegram" href="${escape(url.href)}" target="_blank" rel="noopener">Telegram</a>`;
}

// Счётчик Яндекс Метрики. Цели: «download» — нажали «Скачать», «telegram» — перешли в канал.
function renderMetrika({ metrika }) {
  if (!metrika) return '';
  if (!/^\d{5,12}$/.test(String(metrika))) throw new Error('Номер счётчика Метрики — только цифры');
  const id = String(metrika);
  return `<script>
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();
    for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
    (window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=${id}','ym');
    ym(${id},'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a');if(!a)return;
      if(a.hasAttribute('data-dl'))ym(${id},'reachGoal','download');
      else if(a.classList.contains('telegram'))ym(${id},'reachGoal','telegram');
    });
  </script>`;
}

// Актуальный установщик: из downloads.json, если его уже собрали, иначе ссылка на страницу релизов.
async function installer(key, repo) {
  const fallback = { version: '', url: `https://github.com/${repo}/releases/latest` };
  try {
    const { products } = JSON.parse(await readFile(join(source, 'downloads.json'), 'utf8'));
    const p = products[key];
    return p?.available ? { version: p.version, url: p.url } : fallback;
  } catch {
    return fallback;
  }
}

export async function build() {
  const [template, art, mopArt, dl, mop] = await Promise.all([
    readFile(join(source, 'index.html'), 'utf8'),
    readFile(join(source, 'hero.svg'), 'utf8'),
    readFile(join(source, 'mop-room.svg'), 'utf8'),
    installer('coordinator', 'nikolaikrasilnikov/Coordinator-releases'),
    installer('admop', 'nikolaikrasilnikov/AdMOP-releases')
  ]);
  const values = {
    platform: escape(product.platform),
    contacts: renderContacts(product),
    metrika: renderMetrika(product),
    'hero-art': art.trim(),
    'dl-version': escape(dl.version),
    'dl-url': checkedUrl(dl.url, ['https:']),
    'mop-art': mopArt.trim(),
    'mop-version': escape(mop.version),
    'mop-url': checkedUrl(mop.url, ['https:'])
  };
  const page = template.replace(/{{([\w-]+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Неизвестное поле шаблона: ${key}`);
    return values[key];
  });

  await mkdir(dist, { recursive: true });
  await Promise.all([
    writeFile(join(dist, 'index.html'), page),
    cp(join(source, 'assets'), join(dist, 'assets'), { recursive: true }),
    ...['theme.js', 'main.js', 'ifc-selection.js', 'motion.js', 'bench.js', 'styles.css', 'downloads.js', 'downloads.json', '.nojekyll'].map(file =>
      cp(join(source, file), join(dist, file)).catch(error => { if (file !== 'downloads.json') throw error; }))
  ]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
}
