import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const full = join(directory, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(dist).filter((file) => !file.endsWith(`${sep}sw.js`));
const urls = files.map((file) => `/${relative(dist, file).split(sep).join('/')}`);
const hash = createHash('sha256');
for (const file of files) {
  hash.update(relative(dist, file));
  hash.update(readFileSync(file));
}
const version = `redactdock-${hash.digest('hex').slice(0, 12)}`;
const source = `const VERSION = ${JSON.stringify(version)};
const PRECACHE = ${JSON.stringify(urls)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function offlineFallback(request) {
  const direct = await caches.match(request, { ignoreSearch: true });
  if (direct) return direct;
  const url = new URL(request.url);
  if (url.pathname.endsWith('/')) {
    const directoryIndex = await caches.match(url.pathname + 'index.html', { ignoreSearch: true });
    if (directoryIndex) return directoryIndex;
  }
  const shell = await caches.match('/index.html');
  return shell || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => response)
        .catch(() => offlineFallback(request)),
    );
    return;
  }
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return response;
      });
    }),
  );
});
`;
writeFileSync(join(dist, 'sw.js'), source);
console.log(`Generated dist/sw.js (${version}) precaching ${urls.length} files.`);
