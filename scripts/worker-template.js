// The build prepends a content hash and the list of game files.
const prefix = 'ppcb:' + self.registration.scope + ':';
const current = prefix + version;
const paths = new Set(files.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(current);
  const queue = [...paths];
  async function download() {
    while (queue.length) {
      const url = queue.pop();
      const response = await fetch(url, {cache: 'no-cache'});
      if (!response.ok || response.redirected) throw new Error(url);
      await cache.put(url, response);
    }
  }
  await Promise.all(Array.from({length: 4}, download));
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== current) await caches.delete(key);
  }
  await self.clients.claim();
})()));

async function serve(request, url) {
  const cached = await (await caches.open(current)).match(url);
  if (!cached) return fetch(request);
  const range = request.headers.get('Range');
  if (!range) return cached;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const blob = await cached.blob();
  const size = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  return new Response(blob.slice(start, end + 1, blob.type), {status: 206, headers: {
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
    'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes'
  }});
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = url.hash = '';
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (paths.has(url.href)) event.respondWith(serve(event.request, url.href));
});
