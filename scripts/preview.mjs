import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, dist } from './build.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

export async function startPreview(port) {
  await build();
  const base = resolve(dist);
  const server = createServer(async (request, response) => {
    const send = (status, body, headers) => {
      response.writeHead(status, headers);
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    if (!['GET', 'HEAD'].includes(request.method)) {
      return send(405, '', { Allow: 'GET, HEAD' });
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    } catch {
      return send(400, 'Bad request');
    }
    const file = resolve(base, pathname === '/' ? 'index.html' : `.${pathname}`);
    const contentType = types[extname(file)];
    if (!file.startsWith(base + sep) || !contentType) return send(404, 'Not found');

    try {
      const body = await readFile(file);
      send(200, body, {
        'Content-Type': contentType,
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
    } catch (error) {
      if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) return send(404, 'Not found');
      send(500, 'Preview error');
      console.error(error);
    }
  });
  await new Promise((fulfill, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', fulfill);
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await startPreview(process.argv[2] === undefined ? 4177 : Number(process.argv[2]));
  console.log(`BIM/DEV preview: http://127.0.0.1:${server.address().port}/`);
}
