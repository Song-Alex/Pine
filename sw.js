/* Pine © 2026 Song-Alex. All rights reserved. 未经许可不得复制、修改、转载或商用。详见 LICENSE。 */
/* Pine Service Worker：预缓存全部文件，离线可用。更新配方或代码后把 VERSION 改一下即可推送新版本。 */
const VERSION = 'pine-2026-12-14-frbrandy-1';
// vendor/ 下的识别库和模型（共约 40MB）不预缓存：第一次使用识图时才下载，存进单独的 VENDOR 缓存，
// 应用更新（VERSION 变化）时不删，避免每次更新都重新下载。换库或换模型时改 VENDOR 的名字。
const VENDOR = 'pine-vendor-1';
const IMG = 'pine-img-1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/data.js', 'js/wiki.js', 'js/spirits.js', 'js/scotch-geo.js', 'js/cognac-geo.js', 'js/armagnac-geo.js', 'js/calvados-geo.js', 'js/explore-fr.js', 'js/explore.js',
  'js/coffee.js', 'js/coffee-app.js', 'js/vision.js', 'js/paddle-core.js', 'js/ocr-worker.js', 'js/minisearch.js', 'js/assistant.js', 'js/brewdata.js', 'js/brewplan.js', 'js/photos.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== VENDOR && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // 识别库与模型：有缓存就直接用，不在后台重新下载（文件很大且不会变）
  if (url.pathname.includes('/vendor/')) {
    e.respondWith(caches.open(VENDOR).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }));
    return;
  }
  // 酒款与酒厂照片：第一次看到时下载并存进单独的缓存，之后离线可用；应用更新时不删（换照片时改 IMG 的名字）
  if (url.pathname.includes('/img/c/') || url.pathname.includes('/img/d/')) {
    e.respondWith(caches.open(IMG).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }));
    return;
  }
  // 其他文件：缓存优先，后台更新缓存
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) return hit;
    const res = await net;
    return res || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});
