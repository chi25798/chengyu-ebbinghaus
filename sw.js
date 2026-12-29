/* 离线缓存：首次打开后自动缓存页面与已浏览的原页，之后秒开且可在断网时使用 */
const CACHE = 'chengyu-static-v1';
const keyOf = req => {
  let p = new URL(req.url).pathname;
  if (p.endsWith('/')) p += 'index.html';
  return p;
};
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(['./index.html', './pages/page-0001.png']))
    .then(() => self.skipWaiting())
    .catch(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  const key = keyOf(r);
  if (key.endsWith('sw.js')) return;
  if (r.mode === 'navigate' || key.endsWith('index.html')) {
    // 页面：先出缓存实现秒开，同时后台拉取最新版本，下次打开即为最新
    e.respondWith(caches.open(CACHE).then(c => c.match(key).then(cached => {
      const net = fetch(r).then(resp => {
        if (resp && resp.ok) c.put(key, resp.clone());
        return resp;
      }).catch(() => cached);
      return cached || net;
    })));
    return;
  }
  // 原页图等静态资源：缓存优先，浏览过的页面自动缓存
  e.respondWith(caches.open(CACHE).then(c => c.match(key).then(cached =>
    cached || fetch(r).then(resp => {
      if (resp && resp.ok) c.put(key, resp.clone());
      return resp;
    })
  )));
});
